"""Only manages the boutiques vhosts. All names, ports and paths are independently checked."""

import ipaddress
import os
import re
import socket
import ssl
import subprocess
import time
from datetime import datetime, timezone
from pathlib import Path

ZONE = "boutiques.imadmode.com"
IP = "189.105.53.113"
ROOT = Path("/srv/imad-boutiques")
PUB = ROOT / "public"
SLOTS = ROOT / "slots"
SITE = Path("/etc/nginx/conf.d/imad-boutiques.conf")
LE = Path("/etc/letsencrypt/live")


def check(condition, message):
    if not condition:
        raise RuntimeError(message)


def valid(host):
    check(
        host == ZONE
        or (
            re.fullmatch(
                r"[a-z][a-z0-9-]{0,39}[a-z0-9]\.boutiques\.imadmode\.com", host
            )
            and not host.startswith("xn--")
        ),
        "host",
    )
    return host


def run(args, text=None, user=None, extra=None, timeout=90):
    opts = {}
    if user:
        import pwd

        u = pwd.getpwnam(user)
        opts = dict(user=u.pw_uid, group=u.pw_gid, extra_groups=[])
    p = subprocess.run(
        args,
        cwd=ROOT / "store",
        input=text,
        capture_output=True,
        text=True,
        timeout=timeout,
        env={
            "PATH": "/usr/local/bin:/usr/bin:/bin:/usr/sbin",
            "HOME": "/tmp",
            "LANG": "C.UTF-8",
            "NEXT_TELEMETRY_DISABLED": "1",
            **(extra or {}),
        },
        **opts,
    )
    check(p.returncode == 0, Path(args[0]).name + " failed")
    return p.stdout.strip()


def write(path, text, mode=0o600):
    tmp = path.with_name(path.name + ".new")
    with tmp.open("w") as f:
        f.write(text)
        os.fchmod(f.fileno(), mode)
    os.replace(tmp, path)


def dns(host):
    valid(host)

    def query(kind):
        raw = run(["dig", "+short", "+tries=1", "+time=2", host + ".", kind])
        return {str(ipaddress.ip_address(x)) for x in raw.splitlines()}

    addresses = query("A")
    if addresses:
        return addresses == {IP} and not query("AAAA")
    # A newly registered name may still have a cached negative response.
    # Never override a conflicting positive record or trust a former provider.
    servers = {"dns1.registrar-servers.com.", "dns2.registrar-servers.com."}
    args = ["dig", "+tries=1", "+time=2"]
    if set(run(args + ["+short", "imadmode.com.", "NS"]).lower().split()) != servers:
        return False
    for ns in sorted(servers):
        for kind, expected in (("A", [IP]), ("AAAA", [])):
            raw = run(
                args
                + [
                    "+norecurse",
                    "+noall",
                    "+answer",
                    "+comments",
                    "@" + ns,
                    host + ".",
                    kind,
                ]
            )
            if "status: NOERROR," not in raw or not re.search(
                r"^;; flags: [^;]*\baa\b", raw, re.M
            ):
                return False
            records = [
                line.split()
                for line in raw.splitlines()
                if line and not line.startswith(";")
            ]
            if any(
                len(row) != 5
                or row[0].lower() != host + "."
                or row[2:4] != ["IN", kind]
                for row in records
            ):
                return False
            if [row[-1] for row in records] != expected:
                return False
    return True


def ensure_cert(host):
    valid(host)
    lineage = LE / host
    if not (lineage / "fullchain.pem").is_file():
        guard = SLOTS / (host + ".attempt")
        if guard.exists() and time.time() - guard.stat().st_mtime < 3600:
            return False
        guard.touch()
        run(
            [
                "certbot",
                "certonly",
                "--non-interactive",
                "--no-directory-hooks",
                "--keep-until-expiring",
                "--cert-name",
                host,
                "--webroot",
                "-w",
                str(PUB),
                "-d",
                host,
            ],
            timeout=140,
        )
    run(
        [
            "openssl",
            "x509",
            "-in",
            str(lineage / "fullchain.pem"),
            "-checkend",
            "3600",
            "-noout",
        ]
    )
    return True


def probe(host, expected=200):
    valid(host)
    with socket.create_connection(("127.0.0.1", 443), timeout=5) as raw:
        with ssl.create_default_context().wrap_socket(
            raw, server_hostname=host
        ) as sock:
            path = "/" if host == ZONE else "/health"
            sock.sendall(
                f"GET {path} HTTP/1.1\r\nHost: {host}\r\nConnection: close\r\n\r\n".encode()
            )
            status = int(sock.makefile("rb").readline(256).split()[1])
            check(status == expected, "https status")
            return datetime.fromtimestamp(
                ssl.cert_time_to_seconds(sock.getpeercert()["notAfter"]), timezone.utc
            ).date()


def nginx(routes):
    conf = f"""# Managed exclusively by imad-boutiques
server {{
 listen 80;
 listen [::]:80;
 server_name .{ZONE};
 location ^~ /.well-known/acme-challenge/ {{ root {PUB}; try_files $uri =404; }}
 location / {{ return 308 https://$host$request_uri; }}
}}
server {{
 listen 443 ssl;
 listen [::]:443 ssl;
 server_name .{ZONE};
 ssl_reject_handshake on;
 return 421;
}}
"""
    # A wildcard for children only. The apex has its own explicit HTTPS server after validation.
    if ZONE in routes:
        conf = conf.replace(
            "server_name ." + ZONE + ";\n ssl_reject",
            "server_name *." + ZONE + ";\n ssl_reject",
        )
    for host, num in sorted(routes.items()):
        valid(host)
        if host == ZONE:
            target = "location / { return 302 https://operateur.imadmode.com/; }"
        else:
            check(num in ("01", "02", "03", "04"), "slot")
            readonly = (
                "if ($request_method !~ ^(GET|HEAD)$) { return 405; }"
                if host == "atelier-pilote." + ZONE
                else ""
            )
            target = f"""client_max_body_size 20m;
 if (!-f {PUB}/active-{num}) {{ return 503; }}
 {readonly}
 location / {{
  proxy_set_header Host {host};
  proxy_set_header X-Forwarded-Proto https;
  proxy_set_header X-Forwarded-For $remote_addr;
  proxy_set_header X-Real-IP $remote_addr;
  proxy_set_header X-Forwarded-Host {host};
  proxy_pass http://127.0.0.1:{14300 + int(num)};
 }}"""
        conf += f"""server {{
 listen 443 ssl;
 listen [::]:443 ssl;
 server_name {host};
 ssl_certificate {LE}/{host}/fullchain.pem;
 ssl_certificate_key {LE}/{host}/privkey.pem;
 if ($host != {host}) {{ return 421; }}
 if ($ssl_server_name != {host}) {{ return 421; }}
 add_header X-Robots-Tag "noindex, nofollow" always;
 add_header X-Content-Type-Options nosniff always;
 {target}
}}
"""
    return conf


def apply(routes):
    data = nginx(routes)
    previous = SITE.read_text() if SITE.exists() else ""
    if data == previous:
        return
    check(
        not previous
        or previous.startswith("# Managed exclusively by imad-boutiques\n"),
        "foreign configuration",
    )
    write(SITE, data, 0o644)
    try:
        run(["nginx", "-t"])
        run(["systemctl", "reload", "nginx"])
    except Exception:
        if previous:
            write(SITE, previous, 0o644)
        else:
            SITE.unlink()
        raise
    time.sleep(1)
