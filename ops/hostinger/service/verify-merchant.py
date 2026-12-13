"""Rehearse a single DATA backup on a disposable PostgreSQL 16 socket. Never load its env."""

import sys
import os
import secrets
import json
import hashlib
import subprocess
import tempfile
import tarfile
import shutil
import uuid
from pathlib import Path
from handover import activation_sql

PG = Path("/opt/homebrew/opt/postgresql@16/bin")
DATA = Path("/Volumes/DATA")
ROOT = Path(__file__).resolve().parents[3]


def check(ok, label):
    if not ok:
        raise RuntimeError(label)


def sha(p):
    h = hashlib.sha256()
    with p.open("rb") as f:
        for chunk in iter(lambda: f.read(1048576), b""):
            h.update(chunk)
    return h.hexdigest()


def run(args, stdin=None, stdout=subprocess.PIPE, env=None):
    return subprocess.run(
        args,
        input=stdin,
        stdout=stdout,
        stderr=subprocess.PIPE,
        env=env or {"PATH": "/opt/homebrew/bin:/usr/bin:/bin", "LC_ALL": "C"},
        check=True,
        timeout=480,
    ).stdout


def unpack(file, path):
    path.mkdir(mode=0o700)
    with tarfile.open(file) as t:
        for m in t:
            name = Path(m.name)
            check(not name.is_absolute() and ".." not in name.parts, "path")
            out = path / name
            if m.isdir():
                out.mkdir(parents=True, exist_ok=True)
                continue
            check(m.isfile() and not m.issparse(), "member")
            out.parent.mkdir(parents=True, exist_ok=True)
            with t.extractfile(m) as f, out.open("xb") as dest:
                shutil.copyfileobj(f, dest)
    return [f for f in path.rglob("*") if f.is_file()]


def verify(file, work, socket, exercise):
    check(
        file.parent.parent == DATA / "Backups" / "Boutiques"
        and file.is_file()
        and file.resolve() == file,
        "folder",
    )
    check(
        file.with_suffix(".sha256").read_text().strip() == sha(file) + "  " + file.name,
        "digest",
    )
    # The user-approved native Keychain helper is kept outside the repository.
    sys.path.insert(0, os.environ["IMB_KEYCHAIN_HELPER"])
    from mac_keychain import get

    with (work / "clear").open("xb") as stream:
        run(
            ["/opt/homebrew/bin/age", "-d", "-i", "-", file],
            get("imadmode.offsite.age.20261125"),
            stream,
        )
    d = work / "package"
    files = unpack(work / "clear", d)
    names = {"binding", "store.env", "store.dump", "uploads.tar", "source.tgz"}
    check(set(files) == {d / f for f in names | {"manifest.json"}}, "files")
    m = json.loads((d / "manifest.json").read_text())
    check(
        m["format"] == 1 and m["hashes"] == {f: sha(d / f) for f in names}, "manifest"
    )
    shop, host, email = json.loads((d / "binding").read_text())
    env = dict(
        (k, json.loads(v))
        for k, v in (
            row.split("=", 1) for row in (d / "store.env").read_text().splitlines()
        )
    )
    sid = str(uuid.UUID(m["instance"]))
    check(
        host == m["domain"] == file.parent.name
        and shop == m["shop"]
        and env["STORE_INSTANCE_ID"] == sid
        and env["SITE_URL"] == "https://" + host,
        "binding",
    )
    media = unpack(d / "uploads.tar", work / "media")
    code = unpack(d / "source.tgz", work / "src")
    check(all(p.is_relative_to(work / "media/uploads") for p in media), "media")
    print(
        "Archive déchiffrée et intégrité vérifiée",
        len(media),
        "fichiers médias,",
        len(code),
        "fichiers applicatifs",
        flush=True,
    )
    base = ["-h", str(socket), "-p", "15487", "-U", "restoreowner", "-d", "postgres"]

    def sql(text):
        return (
            run([PG / "psql", "-qXAt", "-v", "ON_ERROR_STOP=1", *base], text.encode())
            .decode()
            .strip()
        )

    def restore(*opts):
        run(
            [
                PG / "pg_restore",
                "--no-owner",
                "--no-privileges",
                "--exit-on-error",
                *base,
                *opts,
                d / "store.dump",
            ]
        )

    restore("--schema-only")
    grants = work / "src/scripts/runtime-permissions.sql"
    check(
        sha(grants) == sha(ROOT / "scripts/runtime-permissions.sql"),
        "review grants before restore",
    )
    sql(
        "CREATE ROLE restoreweb LOGIN;\n\\set app_role restoreweb\n"
        + grants.read_text()
    )
    restore("--data-only", "--disable-triggers", "--single-transaction")
    check(
        sql('select "storeId" from store_installation where initialized') == sid,
        "store",
    )
    check(sql("select count(*) from operator_installation") == "0", "isolation")
    print(
        "Base restaurée sous PostgreSQL 16, rôle applicatif distinct. Comptes",
        sql("select count(*) from users"),
        "commandes",
        sql("select count(*) from orders"),
        flush=True,
    )
    if not exercise:
        return
    check(
        host == "atelier-pilote.boutiques.imadmode.com"
        and email == "atelier-pilote@example.invalid"
        and env["IMAD_DEMO_MODE"] == "true",
        "pilot only",
    )
    check(
        sql("select count(*) from users") == "1"
        and sql("select count(*) from orders") == "0",
        "pilot data",
    )
    # Legacy pilot predates the first-login flag. Apply it only to the disposable copy.
    sql('UPDATE users SET "mustSetPassword"=true WHERE "authVersion"=0;')

    def action(op, token="", owner=email, instance=sid):
        return sql(
            activation_sql(
                instance, owner, op, hashlib.sha256(token.encode()).hexdigest()
            )
        )

    check(action("status") == "waiting", "not waiting")
    for change in (
        dict(owner="other@example.invalid"),
        dict(instance=str(uuid.uuid4())),
    ):
        try:
            action("issue", secrets.token_urlsafe(32), **change)
        except subprocess.CalledProcessError:
            pass
        else:
            raise RuntimeError("identity guard")
    print("Autre boutique et mauvais destinataire refusés", flush=True)
    tokens = [secrets.token_urlsafe(32) for _ in range(4)]
    check(
        action("issue", tokens[0]) == "ok"
        and action("revoke") == "ok"
        and action("status") == "waiting",
        "revoke",
    )
    check(action("issue", tokens[1]) == "ok", "expiry")
    sql("UPDATE password_resets SET \"expiresAt\"=now()-interval '1 minute';")
    check(action("status") == "waiting", "expiration")

    def http(stage):
        variables = dict(
            PATH="/opt/homebrew/bin:/usr/bin:/bin",
            NODE_ENV="test",
            SITE_URL="http://127.0.0.1",
            STORE_SETUP_MODE="standalone",
            STORE_INSTANCE_ID=sid,
            UPLOAD_DIR=str(work / "media/uploads"),
            DESKCOMM_ENCRYPTION_KEY=secrets.token_hex(32),
            JWT_SECRET=secrets.token_hex(32),
            JWT_REFRESH_SECRET=secrets.token_hex(32),
            DATABASE_URL=f"postgresql://restoreweb@localhost:15487/postgres?host={socket}&connection_limit=2",
        )
        result = subprocess.run(
            ["/opt/homebrew/bin/node", Path(__file__).with_name("verify-access.cjs")],
            env=variables,
            input=json.dumps([stage, email, tokens]).encode(),
            cwd=ROOT,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            timeout=40,
        )
        for row in result.stdout.decode().splitlines():
            if row.startswith("CHECK "):
                print(row, flush=True)
        check(result.returncode == 0, "API rehearsal")

    http("revoked")
    check(
        action("issue", tokens[2]) == "ok"
        and action("issue", tokens[3]) == "ok"
        and action("status") == "issued",
        "replace",
    )
    check(
        sql(
            'select count(*) from password_resets where "mailState"=\'PRIVATE\' AND "mailCiphertext" IS NULL'
        )
        == "1",
        "mail",
    )
    http("activate")
    check(action("status") == "mfa-enabled", "mfa")
    try:
        action("issue", secrets.token_urlsafe(32))
    except subprocess.CalledProcessError:
        pass
    else:
        raise RuntimeError("second handover")
    check(
        sql("select count(*) from password_resets") == "0"
        and sql("select count(*) from orders") == "0",
        "no leftover",
    )
    print("Remise après activation refusée. Zéro envoi, zéro commande.")


def main():
    os.umask(0o077)
    check(DATA.is_mount(), "DATA")
    with (
        tempfile.TemporaryDirectory(
            dir=DATA / "RecoveryWork", prefix="test-"
        ) as private,
        tempfile.TemporaryDirectory(dir="/tmp", prefix="pg-") as short,
    ):
        d = Path(private)
        run(
            [
                PG / "initdb",
                "-E",
                "UTF8",
                "--locale=C",
                "-U",
                "restoreowner",
                "--auth-local=trust",
                "--auth-host=reject",
                "-D",
                d / "pg",
            ]
        )
        ctl = [PG / "pg_ctl", "-D", d / "pg", "-w"]
        run(
            [
                *ctl,
                "-l",
                d / "pg.log",
                "-o",
                f"-k {short} -p 15487 -c fsync=off -c listen_addresses=''",
                "start",
            ]
        )
        try:
            verify(Path(sys.argv[1]), d, Path(short), sys.argv[2:] == ["--pilot"])
        finally:
            run([*ctl, "-m", "fast", "stop"])
    print("Cluster isolé arrêté, copie temporaire retirée.")


if __name__ == "__main__":
    main()
