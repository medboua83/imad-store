"""Local agent, active only during the existing private SSH session."""

import fcntl
import importlib.util
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import threading
import time
import uuid

HERE = Path(__file__).resolve().parent
DATA = Path("/Volumes/DATA")
KIT = DATA / "Backups" / "Boutiques"
spec = importlib.util.spec_from_file_location("client", HERE / "operator-mac.py")
client = importlib.util.module_from_spec(spec)
spec.loader.exec_module(client)
require = client.require
PILOT = "atelier-pilote.boutiques.imadmode.com"


def process(job):
    slot = str(int(job["slot"])).zfill(2)
    domain = job["domain"]
    kind = job["kind"]
    done = dict(
        action="finish",
        id=str(uuid.UUID(job["id"])),
        domain=domain,
        kind=kind,
        success=False,
    )
    try:
        require(
            slot in ("01", "02", "03", "04")
            and re.fullmatch(
                r"[a-z][a-z0-9-]{0,39}[a-z0-9]\.boutiques\.imadmode\.com", domain
            )
        )
        require(kind in ("test", "verify", "backup", "inspect", "issue", "revoke"))
        require(kind != "test" or domain == PILOT)
        require(kind not in ("issue", "revoke") or domain != PILOT)
        require(DATA.is_mount())
        if kind not in ("inspect", "revoke"):
            if kind == "verify":
                name = job["archive"]
                require(re.fullmatch(r"[0-9]{8}T[0-9]{6}Z-[0-9a-f]{8}\.tar\.age", name))
                file = KIT / domain / name
            else:
                file = client.backup(dict(slot=slot, domain=domain))
            require(
                file.resolve() == file
                and file.parent == KIT / domain
                and file.is_file()
            )
            if kind == "test":
                subprocess.run(
                    [
                        sys.executable,
                        "-B",
                        HERE / "verify-merchant.py",
                        file,
                        "--pilot",
                    ],
                    check=True,
                )
            else:
                client.verify(file)
            done.update(file=file.name, bytes=file.stat().st_size)
        require(DATA.is_mount())
        done["success"] = True
    finally:
        require(client.call(done).strip() == b"ok")


def heartbeat(stop):
    while not stop.wait(10):
        try:
            if DATA.is_mount():
                client.call({"action": "beat"})
        except Exception:
            return


def main():
    os.umask(0o077)
    require(DATA.is_mount() and KIT.resolve() == KIT)
    with (KIT / "connecteur.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        while DATA.is_mount():
            job = json.loads(client.call({"action": "claim"}))
            if job:
                stop = threading.Event()
                thread = threading.Thread(target=heartbeat, args=(stop,), daemon=True)
                thread.start()
                try:
                    process(job)
                except Exception:
                    print("Opération à contrôler dans le portail.", flush=True)
                finally:
                    stop.set()
                    thread.join(3)
            else:
                time.sleep(8)


if __name__ == "__main__":
    try:
        main()
    except (KeyboardInterrupt, Exception):
        sys.exit(
            "Connecteur arrêté. Vérifiez DATA, la connexion Hostinger et les autres fenêtres du connecteur."
        )
