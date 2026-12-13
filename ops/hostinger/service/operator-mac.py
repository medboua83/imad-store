#!/usr/bin/env python3
"""Owner handover over the existing authenticated Hostinger control socket."""

import datetime
import hashlib
import json
import os
import re
import secrets
import select
import subprocess
import sys
from pathlib import Path


def require(ok):
    if not ok:
        raise ValueError("operation refused")


def call(request, dest=None):
    root = Path.home() / ".config/imad-hostinger-migration"
    require((root / "control.sock").is_socket())
    args = [
        "/usr/bin/ssh",
        "-F",
        "/dev/null",
        "-S",
        str(root / "control.sock"),
        "-o",
        "BatchMode=yes",
        "-o",
        "StrictHostKeyChecking=yes",
        "-o",
        "UserKnownHostsFile=" + str(root / "known_hosts"),
        "-o",
        "ProxyCommand=/usr/bin/false",
        "root@189.105.53.113",
        "python3 -IB /srv/imad-boutiques/tools/ops/hostinger/service/merchant.py",
    ]
    return subprocess.run(
        args,
        input=json.dumps(request).encode() + b"\n",
        stdout=dest or subprocess.PIPE,
        check=True,
    ).stdout


def backup(req):
    root = Path("/Volumes/DATA")
    require(root.is_mount())
    dest = root / "Backups" / "Boutiques" / req["domain"]
    dest.mkdir(mode=0o700, parents=True, exist_ok=True)
    require(
        dest.resolve() == dest
        and dest.stat().st_uid == os.getuid()
        and not dest.stat().st_mode & 0o077
    )
    name = (
        datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        + "-"
        + secrets.token_hex(4)
    )
    archive = dest / (name + ".tar.age")
    part = dest / (name + ".part")
    try:
        with part.open("xb") as stream:
            call(dict(req, action="backup"), stream)
            stream.flush()
            os.fsync(stream.fileno())
        sha = hashlib.sha256()
        with part.open("rb") as stream:
            require(stream.readline(64) == b"age-encryption.org/v1\n")
            stream.seek(0)
            for chunk in iter(lambda: stream.read(1048576), b""):
                sha.update(chunk)
        require(part.stat().st_size > 1024)
        part.rename(archive)
        archive.with_suffix(".sha256").write_text(
            sha.hexdigest() + "  " + archive.name + "\n"
        )
        print(archive)
        return archive
    finally:
        part.unlink(missing_ok=True)


def verify(archive):
    print("Contrôle de restauration isolé en cours…", flush=True)
    subprocess.run(
        [sys.executable, "-B", Path(__file__).with_name("verify-merchant.py"), archive],
        check=True,
    )
    print("Restauration vérifiée.")


def main():
    os.umask(0o077)
    if len(sys.argv) == 1:
        mode = input(
            "1   Gérer une boutique Hostinger\n2   Vérifier une sauvegarde locale sans connexion au VPS\nChoix > "
        ).strip()
        if mode not in ("1", "2"):
            return
    if len(sys.argv) == 1 and mode == "2":
        root = Path("/Volumes/DATA/Backups/Boutiques")
        require(root.parents[1].is_mount())
        folders = sorted(
            p
            for p in root.glob("*.boutiques.imadmode.com")
            if p.is_dir()
            and p.resolve() == p
            and re.fullmatch(r"[a-z0-9-]+\.boutiques\.imadmode\.com", p.name)
        )

        def pick(paths):
            for i, path in enumerate(paths, 1):
                print(i, path.name)
            index = int(input("Numéro > "))
            require(1 <= index <= len(paths))
            return paths[index - 1]

        folder = pick(folders)
        print("Archives en heure UTC, de la plus récente à la plus ancienne")
        file = pick(
            sorted(
                (
                    f
                    for f in folder.glob("*.tar.age")
                    if re.fullmatch(r"[0-9]{8}T[0-9]{6}Z-[0-9a-f]{8}\.tar\.age", f.name)
                ),
                reverse=True,
            )
        )
        return verify(file)
    if len(sys.argv) == 1:
        print("BOUTIQUES   /   Sauvegardes et premier accès")
        choices = json.loads(call({"action": "list"}))
        for slot, domain in choices.items():
            require(re.fullmatch(r"[a-z0-9-]+\.boutiques\.imadmode\.com", domain))
            print(slot, domain)
        slot = input("Numéro de boutique ou Entrée pour quitter > ").strip().zfill(2)
        if slot == "00":
            return
        require(slot in choices)
        slug = choices[slot].split(".")[0]
        print("1   Sauvegarder sur DATA    2   Vérifier l’état du premier accès")
        options = {"1": "backup", "2": "status"}
        if slug != "atelier-pilote":
            print("3   Créer ou remplacer le lien privé    4   Révoquer le lien")
            options.update({"3": "issue", "4": "revoke"})
        action = options[input("Choix > ").strip()]
    else:
        action, slot, slug = sys.argv[1:]
    require(
        slot in ["01", "02", "03", "04"]
        and re.fullmatch("[a-z][a-z0-9-]{0,39}[a-z0-9]", slug)
    )
    req = dict(domain=slug + ".boutiques.imadmode.com", slot=slot, action=action)
    if action == "backup":
        return backup(req)
    if action == "status":
        states = {
            "readonly": "Pilote en lecture seule, aucune remise réelle.",
            "unavailable": "Premier accès indisponible. Vérifier le propriétaire.",
            "waiting": "En attente de remise.",
            "issued": "Lien en cours de validité.",
            "password-set": "Mot de passe défini. Double authentification à activer.",
            "mfa-enabled": "Compte activé et double authentification active.",
        }
        print(states[call(req).decode().strip()])
        return
    require(
        action in ("issue", "revoke")
        and slug != "atelier-pilote"
        and sys.stdin.isatty()
    )
    print(req["domain"])
    req["email"] = input("Adresse du propriétaire vérifié > ").strip().lower()
    if action == "issue":
        require(call(dict(req, action="status")).strip() in (b"waiting", b"issued"))
        require(
            input(
                "Le précédent lien sera invalidé. Confirmer le domaine complet > "
            ).strip()
            == req["domain"]
        )
        verify(backup(req))
        secret = secrets.token_urlsafe(32)
        req["digest"] = hashlib.sha256(secret.encode()).hexdigest()
    require(call(req).strip() == b"ok")
    if action == "revoke":
        print("Lien révoqué.")
        return
    url = ("https://" + req["domain"] + "/admin/password#token=" + secret).encode()
    try:
        subprocess.run(["/usr/bin/pbcopy"], input=url, check=True)
        print(
            "Lien privé valable 30 minutes copié. Transmettez-le uniquement au propriétaire vérifié."
        )
        print(
            "Entrée pour effacer la copie après remise. Effacement automatique dans 60 secondes."
        )
        if select.select([sys.stdin], [], [], 60)[0]:
            sys.stdin.readline()
    finally:
        if subprocess.check_output(["/usr/bin/pbpaste"]) == url:
            subprocess.run(["/usr/bin/pbcopy"], input=b"", check=True)


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        sys.exit(
            "Opération non confirmée. Vérifiez DATA, la connexion privée et la boutique. "
            + type(e).__name__
        )
