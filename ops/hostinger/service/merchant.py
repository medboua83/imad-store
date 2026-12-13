"""Host-only entry point. The sole binary response is an age encrypted backup."""

import datetime
import fcntl
import hashlib
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess
import sys
import tempfile
from urllib.parse import urlsplit
import uuid

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gateway import ROOT, SLOTS, check, probe
from service import read_job, sql, PILOT, slots
from handover import activation_sql


def sha(file):
    h = hashlib.sha256()
    with file.open("rb") as stream:
        for part in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(part)
    return h.hexdigest()


def context(num, domain):
    job = read_job(num)
    d = SLOTS / num
    check(job and job["domain"] == domain and (d / "prepared").is_file(), "shop")
    check(
        json.loads((d / "binding").read_text())
        == [job["id"], domain, job["first_email"]],
        "binding",
    )
    env = dict(
        (k, json.loads(v))
        for k, v in (
            row.split("=", 1) for row in (d / "store.env").read_text().splitlines()
        )
    )
    sid = str(uuid.UUID(env["STORE_INSTANCE_ID"]))
    url = urlsplit(env["DATABASE_URL"])
    check(
        url.hostname == "127.0.0.1"
        and url.port == 15547
        and url.path == "/imb" + num
        and url.username == "imb" + num + "_web",
        "database",
    )
    check(
        env["SITE_URL"] == "https://" + domain
        and env["UPLOAD_DIR"] == f"/var/lib/imad-boutique-{num}/uploads",
        "profile",
    )
    check(
        sql(
            'SELECT "storeId" FROM store_installation WHERE initialized AND NOT EXISTS(SELECT FROM operator_installation);',
            "imb" + num,
        )
        == sid,
        "identity",
    )
    return job, d, sid


def backup(num, job, d, sid):
    # Materialize only in a private temporary directory. Do not follow tenant symlinks.
    with tempfile.TemporaryDirectory(dir=ROOT, prefix=".snapshot-") as tmp:
        path = Path(tmp)

        def save(name, args):
            with (path / name).open("xb") as out:
                subprocess.run(
                    args,
                    stdout=out,
                    stderr=subprocess.DEVNULL,
                    check=True,
                    timeout=1800,
                    cwd=ROOT,
                )

        media = [
            "runuser",
            "-u",
            "imb" + num,
            "--",
            "tar",
            "--sort=name",
            "--format=gnu",
            "--hard-dereference",
            "-cf",
            "-",
            "-C",
            f"/var/lib/imad-boutique-{num}",
            "uploads",
        ]
        save("uploads.tar", media)
        save(
            "store.dump",
            [
                "runuser",
                "-u",
                "imbdb",
                "--",
                "pg_dump",
                "-w",
                "-h",
                "/run/imad-boutiques-db",
                "-p",
                "15547",
                "-d",
                "imb" + num,
                "-Fc",
                "--no-privileges",
                "--no-owner",
            ],
        )
        save("check.tar", media)
        check(sha(path / "uploads.tar") == sha(path / "check.tar"), "uploads changed")
        (path / "check.tar").unlink()
        for name in ["binding", "store.env"]:
            shutil.copyfile(d / name, path / name)
        # Only the shared code and dependency locks. No sibling profiles or build cache.
        save(
            "source.tgz",
            [
                "tar",
                "--exclude=node_modules",
                "--exclude=.git",
                "--exclude=.next",
                "--exclude=.env*",
                "--exclude=uploads",
                "--exclude=.turbo",
                "-czf",
                "-",
                "-C",
                "store",
                ".",
            ],
        )
        check(
            context(num, job["domain"])[2] == sid
            and sha(d / "store.env") == sha(path / "store.env"),
            "profile changed",
        )
        manifest = dict(
            format=1,
            slot=num,
            domain=job["domain"],
            shop=job["id"],
            instance=sid,
            utc=datetime.datetime.now(datetime.timezone.utc).isoformat(),
            build=(ROOT / "store/apps/web/.next/BUILD_ID").read_text().strip(),
            hashes={p.name: sha(p) for p in path.iterdir()},
        )
        (path / "manifest.json").write_text(json.dumps(manifest))
        with subprocess.Popen(
            ["tar", "-cf", "-", "-C", tmp, "manifest.json", *manifest["hashes"]],
            stdout=subprocess.PIPE,
        ) as pack:
            subprocess.run(
                ["age", "-R", str(ROOT / "backup-recipient.txt")],
                stdin=pack.stdout,
                check=True,
            )
            check(pack.wait() == 0, "archive")


def main():
    os.umask(0o077)
    check(os.geteuid() == 0 and socket.gethostname() == "srv2245841", "host")
    req = json.loads(sys.stdin.buffer.readline(2048))
    if req["action"] in ("claim", "beat", "finish"):
        from bridge import dispatch

        return dispatch(req, execute)
    execute(req)


def execute(req):
    if req["action"] == "list":
        print(
            json.dumps({num: job["domain"] for num in slots if (job := read_job(num))})
        )
        return
    num, domain, action = req["slot"], req["domain"], req["action"]
    check(num in slots, "slot")
    with (SLOTS / num / "merchant.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        job, d, sid = context(num, domain)
        if action == "backup":
            return backup(num, job, d, sid)
        if action == "status":
            if domain == PILOT:
                print("readonly")
                return
            print(
                sql(activation_sql(sid, job["first_email"], action), "imb" + num)
                or "unavailable"
            )
            return
        check(domain != PILOT and req["email"] == job["first_email"], "owner")
        if action == "issue":
            check(not job["blocked"] and job["first_email"] == job["email"], "inactive")
            probe(domain)
            check(
                read_job(num) == job
                and sql(
                    f"SELECT state FROM public.operator_hosting WHERE shop='{job['id']}';"
                )
                == "online",
                "offline",
            )
        result = sql(
            activation_sql(sid, job["first_email"], action, req.get("digest", "")),
            "imb" + num,
        )
        check(result == "ok", "operation")
        print(result)


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print("Opération refusée ou incomplète", type(error).__name__, file=sys.stderr)
        sys.exit(1)
