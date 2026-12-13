"""Local Hostinger worker for approved portal registrations. Never run scripts from a tenant."""

import fcntl
import json
import os
import secrets
import socket
import time
import uuid
from pathlib import Path

from gateway import (
    PUB,
    ROOT,
    SLOTS,
    ZONE,
    apply,
    check,
    dns,
    ensure_cert,
    probe,
    run,
    valid,
    write,
)

PILOT = "atelier-pilote." + ZONE
slots = ("01", "02", "03", "04")


def sql(query, db=None):
    if db is None:
        user, port, db, sock = (
            "imadoperatordb",
            5541,
            "imad_operator",
            "/run/imad-operator-db",
        )
        query = "SET ROLE imb_agent;\n" + query
    else:
        check(db in ["postgres", *["imb" + i for i in slots]], "database")
        user, port, sock = "imbdb", 15547, "/run/imad-boutiques-db"
    return run(
        [
            "psql",
            "-XqAt",
            "-w",
            "-v",
            "ON_ERROR_STOP=1",
            "-h",
            sock,
            "-p",
            str(port),
            "-d",
            db,
        ],
        query,
        user,
    )


def read_job(num):
    check(num in slots, "index")
    value = sql(f"SELECT row_to_json(j) FROM public.imb_jobs j WHERE slot={int(num)};")
    if not value:
        return None
    job = json.loads(value)
    valid(job["domain"])
    check(job["domain"] != ZONE and str(uuid.UUID(job["id"])) == job["id"], "identity")
    return job


def report(job, state, expires=None):
    check(
        state in ("preparing", "blocked", "online", "error", "dns", "certificate"),
        "state",
    )
    exp = "'" + expires.isoformat() + "'" if expires else "NULL"
    sid = str(uuid.UUID(job["id"]))
    sql(
        f"UPDATE public.operator_hosting SET state='{state}',revision={int(job['revision'])},checked=now(),expires={exp} WHERE shop='{sid}';"
    )


def unit(num):
    check(num in slots, "index")
    return "imad-boutique@" + num + ".service"


def prepare(j, num):
    d = SLOTS / num
    fixed = json.dumps([j["id"], j["domain"], j["first_email"]])
    if d.exists():
        check(
            (d / "binding").read_text() == fixed and (d / "prepared").is_file(),
            "incomplete installation",
        )
        return
    d.mkdir(mode=0o700)
    write(d / "binding", fixed)
    db = "imb" + num
    owner = db + "_owner"
    app = db + "_web"
    migration = secrets.token_hex(32)
    password = secrets.token_hex(32)
    sql(
        f"""CREATE ROLE {owner} LOGIN PASSWORD '{migration}';
    CREATE ROLE {app} LOGIN PASSWORD '{password}';
    CREATE DATABASE {db} OWNER {owner};
    REVOKE ALL ON DATABASE {db} FROM PUBLIC;
    GRANT CONNECT ON DATABASE {db} TO {app};""",
        "postgres",
    )
    url = f"@127.0.0.1:15547/{db}"
    run(
        [
            "node",
            "node_modules/prisma/build/index.js",
            "migrate",
            "deploy",
            "--schema",
            "backend/prisma/schema.prisma",
        ],
        user="imbinit",
        extra={"DATABASE_URL": f"postgresql://{owner}:{migration}" + url},
    )
    sql(
        f"ALTER ROLE {owner} NOLOGIN PASSWORD NULL;\nSET ROLE {owner};\n\\set app_role {app}\n"
        + (ROOT / "store/scripts/runtime-permissions.sql").read_text(),
        db,
    )
    origin = "https://" + j["domain"]
    port = 14300 + int(num)
    params = dict(
        NODE_ENV="production",
        IMAD_HOSTING_MODE="combined",
        HOSTNAME="127.0.0.1",
        IMAD_TRUST_LOOPBACK_PROXY="true",
        PORT=str(port),
        STORE_INSTANCE_ID=str(uuid.uuid4()),
        STORE_SETUP_MODE="standalone",
        STORE_DISPLAY_NAME=j["name"],
        SITE_URL=origin,
        CORS_ORIGIN=origin,
        API_UPSTREAM_URL="http://127.0.0.1:" + str(port),
        DATABASE_URL=f"postgresql://{app}:{password}" + url + "?connection_limit=5",
        JWT_SECRET=secrets.token_hex(32),
        JWT_REFRESH_SECRET=secrets.token_hex(32),
        DESKCOMM_ENCRYPTION_KEY=secrets.token_hex(32),
        DESKCOMM_OUTBOX_WORKER_ENABLED="false",
        DESKCOMM_HOSTED_DELIVERY_ENABLED="false",
        DESKCOMM_OUTBOX_MIN_CREATED_AT=time.strftime(
            "%Y-%m-%dT%H:%M:%SZ", time.gmtime()
        ),
        UPLOAD_DIR="/var/lib/imad-boutique-" + num + "/uploads",
        IMAD_AUTH_MAIL_WORKER_DISABLED="true",
        IMAD_DEMO_MODE="true" if j["domain"] == PILOT else "false",
    )
    write(
        d / "store.env",
        "".join(
            k + "=" + json.dumps(v, ensure_ascii=False) + "\n"
            for k, v in params.items()
        ),
    )
    first = secrets.token_urlsafe(36)
    run(
        ["node", "--import", "tsx", "backend/scripts/provision-company-admin.ts"],
        user="imbinit",
        extra={
            **params,
            "BOOTSTRAP_ADMIN_EMAIL": j["first_email"],
            "BOOTSTRAP_ADMIN_PASSWORD": first,
        },
    )
    check(
        sql("SELECT count(*) FROM users;", db) == "1"
        and sql("SELECT count(*) FROM orders;", db) == "0",
        "fresh account",
    )
    # The initial random password never leaves the bootstrap process.
    check(
        sql(
            """UPDATE users SET "mustSetPassword"=true WHERE role='ADMIN' AND "authVersion"=0 RETURNING id;""",
            db,
        ),
        "first login",
    )
    (d / "prepared").touch()


def active(num):
    return (
        Path("/sys/fs/cgroup/system.slice").exists()
        and run(["systemctl", "show", "-p", "ActiveState", "--value", unit(num)])
        == "active"
    )


def service(num):
    if not active(num):
        run(["systemctl", "start", unit(num)])
    import http.client

    for i in range(24):
        c = http.client.HTTPConnection("127.0.0.1", 14300 + int(num), timeout=2)
        try:
            c.request("GET", "/health")
            r = c.getresponse()
            if r.status == 200 and json.loads(r.read()).get("status") == "ok":
                return
        except (OSError, ValueError):
            pass
        finally:
            c.close()
        time.sleep(0.5)
    raise RuntimeError("local health")


def process(num, routes):
    flag = PUB / ("active-" + num)
    j = None
    try:
        j = read_job(num)
        if not j:
            flag.unlink(missing_ok=True)
            return
        host = j["domain"]
        check(j["email"] == j["first_email"], "merchant identity")
        if j["blocked"]:
            flag.unlink(missing_ok=True)
            if active(num):
                run(["systemctl", "stop", unit(num)])
            exp = probe(host, 503) if host in routes else None
            report(j, "blocked", exp)
            return
        if not (SLOTS / num / "prepared").exists():
            flag.unlink(missing_ok=True)
            report(j, "preparing")
        prepare(j, num)
        if read_job(num) != j:
            flag.unlink(missing_ok=True)
            return
        service(num)
        if not dns(host):
            flag.unlink(missing_ok=True)
            report(j, "dns")
            return
        if host not in routes:
            report(j, "certificate")
        if not ensure_cert(host):
            flag.unlink(missing_ok=True)
            return
        if host not in routes:
            add(routes, host, num)
            probe(host, 503)
        check(read_job(num) == j, "registration changed")
        flag.touch()
        expires = probe(host)
        check(read_job(num) == j, "registration changed")
        report(j, "online", expires)
    except Exception as err:
        flag.unlink(missing_ok=True)
        print(
            "slot",
            num,
            "failed",
            type(err).__name__,
            str(err) if type(err) is RuntimeError else "",
            flush=True,
        )
        if j:
            report(j, "error")


def add(routes, host, num):
    updated = {**routes, host: num}
    apply(updated)
    write(SLOTS / "routes", json.dumps(updated))
    routes.update(updated)


def main():
    check(os.geteuid() == 0 and socket.gethostname() == "srv2245841", "host")
    os.umask(0o077)
    lock = (SLOTS / "sync.lock").open("a")
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    routes = (
        json.loads((SLOTS / "routes").read_text())
        if (SLOTS / "routes").exists()
        else {}
    )
    # An unrelated certificate or DNS outage must not delay a suspension.
    jobs = {}
    for num in slots:
        job = read_job(num)
        if job is None or job["blocked"] or job["first_email"] != job["email"]:
            process(num, routes)
        else:
            jobs[num] = job
    for num in sorted(jobs, key=lambda n: jobs[n]["domain"] not in routes):
        process(num, routes)
    if ZONE not in routes and dns(ZONE) and ensure_cert(ZONE):
        add(routes, ZONE, "base")
    if ZONE in routes:
        probe(ZONE, 302)


if __name__ == "__main__":
    main()
