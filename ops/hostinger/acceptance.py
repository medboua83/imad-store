"""Exercise the actual operator API with an ephemeral MFA account. No external access."""

import base64
import hashlib
import hmac
import os
import signal
import struct
import traceback
import time
import sys
import ssl
import socket
import requests
import datetime as dt

from private_pilot import (
    get,
    must,
    portal,
    pws,
    root,
    setup,
    slot,
    sql,
    start_agent,
)

ca = str(root / "gate/ca.crt")
api = "/api/operator/commercial"


def totp(raw):
    secret = base64.b32decode(raw + "=" * (-len(raw) % 8))
    digest = hmac.digest(secret, struct.pack(">Q", int(time.time()) // 30), "sha1")
    i = digest[-1] & 15
    return str((int.from_bytes(digest[i : i + 4], "big") & 0x7FFFFFFF) % 1000000).zfill(
        6
    )


class Client:
    def __init__(self):
        self.conn = requests.Session()
        self.conn.verify = ca
        self.conn.trust_env = False
        self.conn.headers.update(
            {
                "Origin": "https://" + portal,
                "X-Imad-Admin-Session": "cookie",
                "Content-Type": "application/json",
            }
        )

    def call(self, path=api, body=None, status=200):
        r = self.conn.request(
            "GET" if body is None else "POST",
            "https://" + portal + ":18443" + path,
            json=body,
            allow_redirects=False,
            timeout=8,
        )
        must(r.status_code == status, path + " HTTP " + str(r.status_code))
        if status < 400:
            return r.json().get("data")

    def login(self, code=None):
        creds = dict(email="operator@example.invalid", password=pws["ops"])
        if code:
            creds["code"] = code
        who = self.call("/api/auth/login", creds)["identity"]
        self.conn.headers["X-Imad-Admin-Identity"] = (
            who["id"] + ":" + str(who["authVersion"])
        )

    def enroll(self):
        self.call(status=401)
        self.login()
        pwd = dict(currentPassword=pws["ops"])
        s = self.call("/api/auth/mfa/setup", pwd)
        self.call(
            "/api/auth/mfa/confirm",
            dict(
                **pwd, setupId=s["setupId"], code=totp(s["secret"]), recoverySaved=True
            ),
        )
        self.conn.cookies.clear()
        del self.conn.headers["X-Imad-Admin-Identity"]
        self.login(s["recoveryCodes"][0])


def certificate():
    with socket.create_connection((slot.domain, 18443), timeout=4) as sock:
        with ssl.create_default_context(cafile=ca).wrap_socket(
            sock, server_hostname=slot.domain
        ) as tls:
            return hashlib.sha256(tls.getpeercert(binary_form=True)).digest()


def snapshot():
    return sql(
        "shop",
        """SELECT md5(id::text) FROM users WHERE email='atelier@example.invalid';
             SELECT count(*) FROM orders; SELECT count(*) FROM store_installation;""",
    ).splitlines()


def run():
    lock = setup()
    client = Client()
    client.enroll()
    initial = client.call()
    must(
        initial["availableDomains"] == [slot.domain] and not initial["shops"],
        "single empty slot",
    )
    print("PASS portal login, MFA and authorised slot")
    worker = start_agent()

    def expect(state):
        start = time.monotonic()
        while time.monotonic() - start < 85:
            must(not os.waitpid(worker, os.WNOHANG)[0], "worker exited")
            shop = next(s for s in client.call()["shops"] if s["domain"] == slot.domain)
            h = shop["hosting"]
            if h["state"] == state:
                must(h["privateTls"] and h["expires"], "certificate information")
                print(
                    "PASS observed",
                    state,
                    round(time.monotonic() - start, 2),
                    "seconds",
                )
                return shop
            must(h["state"] != "error", "worker status error")
            time.sleep(0.85)
        raise RuntimeError("Timeout waiting for " + state)

    try:
        due = dt.date.fromisoformat(initial["today"]) + dt.timedelta(days=14)
        body = dict(
            name="Atelier Pilote",
            domain=slot.domain,
            owner=dict(name="Marchand Test", email=slot.email, phone=""),
            plan="Pro",
            price=29900,
            trial=True,
            due=due.isoformat(),
        )
        key = api + "/shops/" + client.call(api + "/shops", body, 201)["id"]
        client.call(api + "/shops", body, 409)
        first = expect("online")
        before = snapshot()
        must(len(before) == 3 and before[1:] == ["0", "1"], "clean store")
        cert = certificate()
        print("PASS duplicate rejected, isolated store, owner and zero orders")
        other = "autre.imad-pilot.test"
        client.call(
            api + "/shops", dict(body, owner=first["merchant"], domain=other), 201
        )
        listing = client.call()
        must(
            "hosting" not in next(s for s in listing["shops"] if s["domain"] == other)
            and not listing["availableDomains"],
            "unassigned domain",
        )
        must(
            sql("ops", "SELECT count(*) FROM operator_hosting_jobs;", True) == "1",
            "single allocation",
        )
        must(
            sql(
                "ops",
                """SELECT has_database_privilege('ops_web','shop','CONNECT') OR
               has_database_privilege('shop_web','ops','CONNECT') OR has_database_privilege('agent','shop','CONNECT');""",
            )
            == "f",
            "database separation",
        )
        print("PASS domain allowlist and separate database permissions")
        url = "https://" + slot.domain + ":18443"
        r = requests.get(
            "http://" + slot.domain + ":18080/shop", allow_redirects=False, timeout=4
        )
        must(
            r.status_code == 308 and r.headers["Location"] == url + "/shop", "redirect"
        )
        must(
            requests.get(
                url + "/", headers={"Host": other}, verify=ca, timeout=4
            ).status_code
            == 421,
            "wrong domain",
        )
        try:
            requests.get(url, timeout=4)
        except requests.exceptions.SSLError:
            pass
        else:
            raise RuntimeError("unexpected public trust")
        for route in ["/", "/shop", "/admin", "/api/orders"]:
            r = get(slot.domain, route)
            must(
                r.status_code == (401 if route == "/api/orders" else 200),
                route + " HTTP " + str(r.status_code),
            )
        print(
            "PASS HTTP 308, verified private TLS, wrong host 421, storefront, catalogue, admin, protected orders"
        )
        client.call(key, dict(action="suspend", revision=1, note="Pause du pilote"))
        expect("blocked")
        client.call(
            key, dict(action="resume", revision=1, note="Tentative périmée"), 409
        )
        for route in ["/", "/admin", "/shop", "/health", "/api/orders"]:
            must(get(slot.domain, route).status_code == 503, "fail closed " + route)
        must(get(portal, "/health").status_code == 200, "operator isolation")
        print(
            "PASS suspended HTTP 503 including API, operator 200, stale resume rejected"
        )
        client.call(
            key, dict(action="resume", revision=2, note="Réouverture du pilote")
        )
        expect("online")
        must(
            get(slot.domain).status_code == 200
            and certificate() == cert
            and snapshot() == before,
            "resume",
        )
        must(
            [e["action"] for e in client.call(key + "/history")]
            == ["resume", "suspend", "create"],
            "audit",
        )
        print(
            "PASS HTTPS restored, same certificate, merchant, empty orders and audit trail"
        )
        # Advance the test subscription only. Never adjust the host clock.
        sql(
            "ops",
            "UPDATE operator_businesses SET due=(now() AT TIME ZONE 'Africa/Casablanca')::date WHERE domain='atelier.imad-pilot.test';",
        )
        expired = expect("blocked")
        must(
            expired["status"] == "expired" and get(slot.domain).status_code == 503,
            "expiry enforcement",
        )
        client.call(key, dict(action="resume", revision=3, note="Accès expiré"), 409)
        client.call(
            key,
            dict(
                action="renew", plan="Pro", price=29900, due=due.isoformat(), revision=3
            ),
        )
        expect("online")
        must(
            get(slot.domain).status_code == 200
            and certificate() == cert
            and snapshot() == before,
            "renew",
        )
        must(client.call(key + "/history")[0]["action"] == "renew", "renewal history")
        print(
            "PASS expiry in Casablanca, access denied until renewal, same store retained"
        )
        # Simulate conflicting merchant identity for an already bound domain.
        client.call(
            api + "/merchants/" + first["merchant"],
            dict(body["owner"], revision=1, email="different@example.invalid"),
        )
        expect("error")
        must(
            get(slot.domain).status_code == 503 and snapshot() == before,
            "unapproved merchant",
        )
        print("PASS changed identity denied, no second installation")
    finally:
        (root / "blocked").touch()
        try:
            os.kill(worker, signal.SIGTERM)
            os.waitpid(worker, 0)
        except (ChildProcessError, ProcessLookupError):
            pass
        lock.close()


if __name__ == "__main__":
    try:
        run()
    except Exception as err:
        print(
            "FAIL",
            type(err).__name__,
            str(err) if type(err) is RuntimeError else "",
            [(f.name, f.lineno) for f in traceback.extract_tb(err.__traceback__)],
        )
        sys.exit(1)
