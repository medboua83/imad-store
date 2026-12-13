"""Bounded Hostinger acceptance run. Requires a separate network namespace and disposable users.
No environment, hostname, command or credential from a hosted shop is used here.
"""

import datetime as dt
import fcntl
import json
import os
import pwd
import re
import secrets
import socket
import ssl
import subprocess as sp
import time
from pathlib import Path

import requests
from reconcile import Reconciler, Slot

base = Path("/srv/imad-lab-228")
code = base / "compile"
root = Path.cwd()
pgbin = "/usr/lib/postgresql/16/bin/"
env = dict(
    PATH="/usr/local/bin:/usr/bin:/bin",
    LANG="C.UTF-8",
    HOME="/tmp",
    IMAD_AUTH_MAIL_WORKER_DISABLED="true",
    NEXT_TELEMETRY_DISABLED="1",
    NODE_ENV="production",
)
portal = "console.imad-pilot.test"
slot = Slot("atelier.imad-pilot.test", "atelier@example.invalid")
dbpass = secrets.token_hex(28)
webpass = {k: secrets.token_hex(28) for k in ("ops", "shop", "agent")}
pws = {k: secrets.token_hex(24) for k in ("ops", "shop")}
processes = []
os.umask(0o077)


def must(condition, label):
    if not condition:
        raise RuntimeError(label)


def uid(user):
    return pwd.getpwnam("im228" + user).pw_uid


def launch(user, args, extra=None, background=False, stdin=None, here=code):
    ident = uid(user)
    params = dict(
        cwd=here,
        env={**env, **(extra or {})},
        user=ident,
        group=ident,
        extra_groups=[],
        umask=0o077,
    )
    with (root / "private.log").open("ab") as log:
        if background:
            proc = sp.Popen(args, stdin=sp.DEVNULL, stdout=log, stderr=log, **params)
            processes.append(proc)
            return proc
        result = sp.run(
            args,
            input=stdin,
            text=True,
            stdout=sp.PIPE,
            stderr=log,
            timeout=100,
            **params,
        )
        if result.returncode:
            log.write(result.stdout.encode())
            raise RuntimeError("Failed " + Path(args[0]).name)
        return result.stdout.strip()


def sql(db, query, agent=False):
    role = "agent" if agent else "cluster"
    pw = webpass["agent"] if agent else dbpass
    return launch(
        "db",
        [
            "psql",
            "-XqAt",
            "-v",
            "ON_ERROR_STOP=1",
            "-h",
            "127.0.0.1",
            "-p",
            "15628",
            "-U",
            role,
            "-d",
            db,
        ],
        dict(PGPASSWORD=pw),
        stdin=query,
    )


def database(k):
    must(k in ("shop", "ops"), "slot")
    sql(
        "postgres",
        f"""
        CREATE ROLE {k}_owner LOGIN PASSWORD '{dbpass}';
        CREATE ROLE {k}_web LOGIN PASSWORD '{webpass[k]}';
        CREATE DATABASE {k} OWNER {k}_owner;
        REVOKE ALL ON DATABASE {k} FROM PUBLIC;
        GRANT CONNECT ON DATABASE {k} TO {k}_web;
    """,
    )
    dsn = f"@127.0.0.1:15628/{k}"
    launch(
        "db",
        [
            "node",
            "node_modules/prisma/build/index.js",
            "migrate",
            "deploy",
            "--schema",
            "backend/prisma/schema.prisma",
        ],
        dict(DATABASE_URL=f"postgresql://{k}_owner:{dbpass}" + dsn),
    )
    script = "operator-runtime-permissions" if k == "ops" else "runtime-permissions"
    sql(
        k,
        "SET ROLE "
        + k
        + "_owner;\n\\set app_role "
        + k
        + "_web\n"
        + (code / "scripts" / (script + ".sql")).read_text(),
    )
    return f"postgresql://{k}_web:{webpass[k]}" + dsn


def account(k, domain, name, email, port):
    # No dynamic executable or privileged parent path. Files in the child tree are handled by its own UID.
    d = root / k / "profile"
    op = k == "ops"
    script = "scripts/create-operator.cjs" if op else "scripts/create-company-store.cjs"
    launch(k, ["node", script, name, "https://" + domain, str(d)])
    f = d / ("operator.env" if op else "store.env")
    db_key = "OPERATOR_DATABASE_URL" if op else "DATABASE_URL"
    launch(
        k,
        [
            "node",
            "-e",
            """
      const fs=require('fs'), f=process.argv[1], lines=fs.readFileSync(f,'utf8').split('\\n');
      const vars=JSON.parse(fs.readFileSync(0,'utf8'));
      fs.writeFileSync(f,lines.map(l=>Object.hasOwn(vars,l.split('=')[0])?l.split('=')[0]+'='+JSON.stringify(vars[l.split('=')[0]]):l).join('\\n'));
      """,
            str(f),
        ],
        stdin=json.dumps(
            {
                db_key: database(k),
                "PORT": str(port),
                "API_UPSTREAM_URL": f"http://127.0.0.1:{port}",
            }
        ),
    )
    entry = "scripts/run-operator.cjs" if op else "scripts/run-company-store.cjs"
    stem = "OPERATOR_BOOTSTRAP_" if op else "BOOTSTRAP_ADMIN_"
    launch(
        k,
        ["node", entry, str(f), "admin"],
        {stem + "EMAIL": email, stem + "PASSWORD": pws[k]},
    )
    # Load the generated profile as data in an unprivileged process, disabling outbound workers.
    launch(
        k,
        [
            "node",
            "-e",
            """
      const file=process.argv[1], op=process.argv[2]==='ops';
      const profile=op?require('./scripts/operator-profile.cjs').loadOperatorProfile(file):require('./scripts/run-company-store.cjs').loadProfile(file);
      Object.assign(process.env,profile.env,{IMAD_AUTH_MAIL_WORKER_DISABLED:'true',IMAD_DEMO_MODE:'true'});
      require(op?'./operator.js':'./server.js');
    """,
            str(f),
            k,
        ],
        background=True,
    )
    wait(lambda: health(port), "application " + k)


def health(port):
    try:
        r = requests.get(f"http://127.0.0.1:{port}/health", timeout=3)
        return r.status_code == 200 and r.json().get("status") == "ok"
    except (ValueError, requests.RequestException):
        return False


def wait(fn, name, timeout=50):
    limit = time.monotonic() + timeout
    while time.monotonic() < limit:
        if fn():
            return
        time.sleep(0.35)
    raise RuntimeError("Timeout " + name)


def issue(name):
    # Private short-lived CA, never imported into the operating system trust store.
    path = root / "gate" / name
    launch(
        "gate",
        [
            "openssl",
            "req",
            "-new",
            "-newkey",
            "ec",
            "-pkeyopt",
            "ec_paramgen_curve:prime256v1",
            "-nodes",
            "-subj",
            "/CN=" + name,
            "-keyout",
            str(path) + ".key",
            "-out",
            str(path) + ".csr",
        ],
    )
    launch(
        "gate",
        ["tee", str(path) + ".ext"],
        stdin="subjectAltName=DNS:"
        + name
        + "\nextendedKeyUsage=serverAuth\nbasicConstraints=critical,CA:FALSE\n",
    )
    launch(
        "gate",
        [
            "openssl",
            "x509",
            "-req",
            "-days",
            "2",
            "-sha256",
            "-in",
            str(path) + ".csr",
            "-CA",
            "ca.crt",
            "-CAkey",
            "ca.key",
            "-set_serial",
            "0x" + secrets.token_hex(16),
            "-extfile",
            str(path) + ".ext",
            "-out",
            str(path) + ".crt",
        ],
        here=root / "gate",
    )
    return dt.datetime.fromtimestamp(
        ssl.cert_time_to_seconds(
            ssl._ssl._test_decode_cert(str(path) + ".crt")["notAfter"]
        ),
        dt.timezone.utc,
    ).date()


def ingress(k, domain, addr, port):
    # An independent nginx process per slot. No includes or signals to the public nginx.
    must(
        (k, domain, addr, port)
        in [
            ("ops", portal, "127.0.0.2", 13100),
            ("shop", slot.domain, "127.0.0.3", 13101),
        ],
        "ingress",
    )
    expiry = issue(domain)
    gate = root / "gate"
    prefix = gate / k
    launch("gate", ["mkdir", str(prefix)])
    guard = (
        "if (-f " + str(root / "blocked") + ") { return 503; }" if k == "shop" else ""
    )
    config = f"""daemon off;
worker_processes 1;
pid {prefix}/pid;
error_log stderr warn;
events {{ worker_connections 128; }}
http {{
 access_log off;
 client_body_temp_path {prefix}/body;
 proxy_temp_path {prefix}/proxy;
 fastcgi_temp_path {prefix}/fastcgi;
 scgi_temp_path {prefix}/scgi;
 uwsgi_temp_path {prefix}/uwsgi;
 server {{ listen {addr}:18080; server_name {domain};
   if ($host != {domain}) {{ return 421; }}
   return 308 https://{domain}:18443$request_uri;
 }}
 server {{ listen {addr}:18443 ssl; server_name {domain};
  ssl_certificate {gate}/{domain}.crt;
  ssl_certificate_key {gate}/{domain}.key;
  ssl_protocols TLSv1.2 TLSv1.3;
  if ($host != {domain}) {{ return 421; }}
  if ($ssl_server_name != {domain}) {{ return 421; }}
  add_header X-Robots-Tag "noindex, nofollow" always;
  add_header Cache-Control "private, no-store" always;
  {guard}
  location / {{
   proxy_set_header Host {domain};
   proxy_set_header X-Forwarded-Proto https;
   proxy_set_header X-Forwarded-For $remote_addr;
   proxy_pass http://127.0.0.1:{port};
  }}
 }}
}}"""
    conf = root / (k + ".conf")
    conf.write_text(config)
    conf.chmod(0o644)
    args = ["/usr/sbin/nginx", "-e", "stderr", "-p", str(prefix) + "/", "-c", str(conf)]
    launch("gate", args + ["-t"])
    launch("gate", args, background=True)
    return expiry


def get(host, path="/"):
    return requests.get(
        "https://" + host + ":18443" + path,
        verify=str(root / "gate/ca.crt"),
        allow_redirects=False,
        timeout=6,
    )


def probe(host, status):
    try:
        code = get(host, "/health").status_code
        if code != status:
            print("Probe", host, code, flush=True)
        return code == status
    except requests.RequestException:
        return False


class Driver:
    expires = None

    def job(self):
        result = sql(
            "ops",
            "SELECT row_to_json(j) FROM operator_hosting_jobs j WHERE domain='atelier.imad-pilot.test'",
            True,
        )
        return json.loads(result) if result else None

    def binding(self):
        p = root / "binding"
        return p.read_text() if p.exists() else None

    def installed(self):
        return (root / "installed").exists()

    def provision(self, job):
        must(not self.binding(), "manual recovery needed after incomplete setup")
        (root / "binding").write_text(job["id"])
        print("Preparing isolated assigned domain", flush=True)
        account("shop", slot.domain, job["name"], slot.email, 13101)
        self.expires = ingress("shop", slot.domain, "127.0.0.3", 13101)
        wait(lambda: self.probe(503), "default deny")
        (root / "installed").touch()

    def block(self):
        (root / "blocked").touch()

    def allow(self):
        (root / "blocked").unlink(missing_ok=True)

    def healthy(self):
        return health(13101)

    def probe(self, expected):
        return probe(slot.domain, expected)

    def report(self, job, state):
        import uuid

        sid = str(uuid.UUID(job["id"]))
        must(state in ("preparing", "blocked", "online", "error"), "state")
        expires = "'" + self.expires.isoformat() + "'" if self.expires else "NULL"
        sql(
            "ops",
            f"""UPDATE operator_hosting SET shop='{sid}',revision={int(job["revision"])},state='{state}',checked=now(),expires={expires}
        WHERE domain='atelier.imad-pilot.test' AND (shop IS NULL OR shop='{sid}');""",
            True,
        )
        return state


def setup():
    must(root.parent == base and re.fullmatch(r"run[0-9]+", root.name), "path")
    must(not root.is_symlink() and not list(root.iterdir()), "fresh run required")
    must(os.geteuid() == 0 and socket.gethostname() == "srv2245841", "lab host")
    must([i[1] for i in socket.if_nameindex()] == ["lo"], "separate network required")
    must(
        socket.gethostbyname(portal) == "127.0.0.2"
        and socket.gethostbyname(slot.domain) == "127.0.0.3",
        "private names only",
    )
    lock = (root / "init").open("x")
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    for user in ("db", "ops", "shop", "gate"):
        d = root / user
        d.mkdir(mode=0o700)
        os.chown(d, uid(user), uid(user))
    launch("db", ["tee", str(root / "db/password")], stdin=dbpass + "\n")
    launch(
        "db",
        [
            pgbin + "initdb",
            "-U",
            "cluster",
            "-D",
            str(root / "db/data"),
            "--auth-host=scram-sha-256",
            "--auth-local=scram-sha-256",
            "--pwfile=" + str(root / "db/password"),
            "--locale=C.UTF-8",
        ],
    )
    launch("db", ["unlink", str(root / "db/password")])
    launch(
        "db",
        [
            pgbin + "postgres",
            "-D",
            str(root / "db/data"),
            "-k",
            str(root / "db"),
            "-p",
            "15628",
            "-h",
            "127.0.0.1",
            "-c",
            "shared_buffers=32MB",
            "-c",
            "log_statement=none",
        ],
        background=True,
    )
    wait(
        lambda: sp.run(
            [
                pgbin + "pg_isready",
                "-q",
                "-h",
                "127.0.0.1",
                "-p",
                "15628",
                "-U",
                "cluster",
                "-d",
                "postgres",
            ]
        ).returncode
        == 0,
        "private postgres",
    )
    account("ops", portal, "Console pilote", "operator@example.invalid", 13100)
    sql(
        "ops",
        f"CREATE ROLE agent LOGIN PASSWORD '{webpass['agent']}';GRANT CONNECT ON DATABASE ops TO agent;",
    )
    sql(
        "ops",
        "SET ROLE ops_owner;\n\\set app_role ops_web\n\\set agent_role agent\n"
        + (code / "scripts/operator-commercial.sql").read_text()
        + "\n"
        + (base / "registry.sql").read_text()
        + "\nINSERT INTO operator_hosting(domain) VALUES ('atelier.imad-pilot.test');",
    )
    launch(
        "gate",
        [
            "openssl",
            "req",
            "-x509",
            "-days",
            "3",
            "-nodes",
            "-newkey",
            "ec",
            "-pkeyopt",
            "ec_paramgen_curve:prime256v1",
            "-subj",
            "/CN=IMAD isolated test only",
            "-addext",
            "basicConstraints=critical,CA:TRUE",
            "-addext",
            "keyUsage=critical,keyCertSign,cRLSign",
            "-keyout",
            "ca.key",
            "-out",
            "ca.crt",
        ],
        here=root / "gate",
    )
    ingress("ops", portal, "127.0.0.2", 13100)
    wait(lambda: probe(portal, 200), "portal tls")
    print("Isolated operator ready", flush=True)
    return lock


def start_agent():
    # A separate process handles installations. The portal never obtains its credentials.
    pid = os.fork()
    if pid:
        return pid
    driver = Driver()
    try:
        agent = Reconciler(slot, driver)
        while True:
            agent.tick()
            time.sleep(0.7)
    except BaseException as err:
        driver.block()
        print(
            "Agent halted",
            type(err).__name__,
            str(err) if type(err) is RuntimeError else "",
            flush=True,
        )
        os._exit(1)
