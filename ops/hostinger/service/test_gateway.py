"""Standalone rehearsal with temporary TLS files. Only works in an isolated network."""

import http.server
import os
import socket
import ssl
import subprocess
import tempfile
import threading
import time
from pathlib import Path

import gateway as g


def verify():
    if [n for _, n in socket.if_nameindex()] != ["lo"]:
        raise RuntimeError("Private network required")
    with tempfile.TemporaryDirectory() as d:
        tmp = Path(d)
        g.PUB = tmp
        g.LE = tmp / "tls"
        base = g.ZONE
        store = "atelier-pilote." + base
        for name in (base, store):
            folder = g.LE / name
            folder.mkdir(parents=True)
            g.run(
                [
                    "openssl",
                    "req",
                    "-new",
                    "-x509",
                    "-newkey",
                    "ec",
                    "-pkeyopt",
                    "ec_paramgen_curve:prime256v1",
                    "-days",
                    "1",
                    "-nodes",
                    "-subj",
                    "/CN=" + name,
                    "-addext",
                    "subjectAltName=DNS:" + name,
                    "-keyout",
                    str(folder / "privkey.pem"),
                    "-out",
                    str(folder / "fullchain.pem"),
                ]
            )
        os.environ["SSL_CERT_FILE"] = str(tmp / "ca.crt")
        (tmp / "ca.crt").write_bytes(
            b"".join(
                (g.LE / name / "fullchain.pem").read_bytes() for name in (store, base)
            )
        )
        conf = tmp / "nginx.conf"
        conf.write_text(
            f"daemon off; master_process off; pid {tmp}/pid; error_log stderr; events{{}} http{{access_log off; client_body_temp_path {tmp}/body; proxy_temp_path {tmp}/proxy; fastcgi_temp_path {tmp}/fast; scgi_temp_path {tmp}/scgi; uwsgi_temp_path {tmp}/uwsgi;"
            + g.nginx({base: "base", store: "01"})
            + "}"
        )

        class Mock(http.server.BaseHTTPRequestHandler):
            def do_GET(self):
                self.send_response(200)
                self.end_headers()

        httpd = http.server.HTTPServer(("127.0.0.1", 14301), Mock)
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
        proc = subprocess.Popen(
            ["/usr/sbin/nginx", "-e", "stderr", "-c", str(conf), "-p", str(tmp)]
        )
        try:
            time.sleep(0.5)
            assert proc.poll() is None
            g.probe(base, 302)
            g.probe(store, 503)
            (tmp / "active-01").touch()
            g.probe(store)
            args = [
                "curl",
                "--noproxy",
                "*",
                "-s",
                "--cacert",
                str(tmp / "ca.crt"),
                "--resolve",
                store + ":443:127.0.0.1",
                "-o",
                "/dev/null",
                "-w",
                "%{http_code}",
                "https://" + store + "/api/orders",
            ]
            assert g.run(args + ["-X", "POST"]) == "405"
            (tmp / "active-01").unlink()
            g.probe(store, 503)
            try:
                g.probe("inconnu." + base)
            except ssl.SSLError:
                pass
            else:
                raise RuntimeError("unregistered host")
            print(
                "PASS private nginx TLS, apex, unknown SNI, active and inactive, blocked writes"
            )
        finally:
            proc.terminate()
            proc.wait(timeout=5)
            httpd.shutdown()


if __name__ == "__main__":
    verify()
