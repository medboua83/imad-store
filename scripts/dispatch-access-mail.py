#!/usr/bin/env python3
"""Root-only dispatcher: resolve an approved Gmail IPv4, start a bounded unprivileged sender."""
import ipaddress
import json
import os
from pathlib import Path
import re
import stat
import subprocess
import sys


def configuration(file):
    p = Path(file)
    info = p.lstat()
    if not stat.S_ISREG(info.st_mode) or info.st_uid != 0 or info.st_mode & 0o077 or info.st_size > 8192:
        raise ValueError('Private root configuration required')
    c = json.loads(p.read_text())
    if set(c) != {'root', 'profile', 'user', 'unit', 'origin', 'port'}:
        raise ValueError('Unexpected configuration')
    if not re.fullmatch(r'[a-z][a-z0-9-]{0,30}', c['user']) or c['user'] in {'root', 'imaddemo', 'imadmode', 'imadoperator'}:
        raise ValueError('Dedicated unprivileged sender user required')
    if not re.fullmatch(r'imad-[a-z0-9-]+-mail-send', c['unit']) or c['port'] not in [465, 587]:
        raise ValueError('Mail unit required')
    from urllib.parse import urlsplit
    u = urlsplit(c['origin'])
    if u.scheme != 'https' or not u.hostname or u.username or u.password or c['origin'] != 'https://' + u.netloc or u.port:
        raise ValueError('Exact HTTPS origin required')
    root, profile = Path(c['root']).resolve(strict=True), Path(c['profile']).resolve(strict=True)
    if not str(root).startswith('/srv/') or not str(profile).startswith('/etc/') or root == profile.parent:
        raise ValueError('Separate code and secret paths required')
    for f in [root / 'scripts/access-mail-once.cjs', root / 'scripts/check-store-domain.cjs', profile]:
        s = f.lstat()
        if not stat.S_ISREG(s.st_mode) or s.st_uid != 0 or s.st_mode & 0o022:
            raise ValueError('Files must be protected from service writes')
    if profile.stat().st_mode & 0o007:
        raise ValueError('Mail profile must not be public')
    # Neither the configuration nor its parent may be writable by a service account.
    for d in [p.parent, root, root / 'scripts', profile.parent]:
        s = d.stat()
        if s.st_uid != 0 or s.st_mode & 0o022:
            raise ValueError('Protected installation directories required')
    allowed = {'NODE_ENV', 'STORE_INSTANCE_ID', 'STORE_SETUP_MODE', 'STORE_DISPLAY_NAME', 'SITE_URL',
               'DATABASE_URL', 'DESKCOMM_ENCRYPTION_KEY', 'DESKCOMM_OUTBOX_WORKER_ENABLED',
               'DESKCOMM_HOSTED_DELIVERY_ENABLED', 'IMAD_AUTH_MAIL_WORKER_DISABLED',
               'IMAD_ACCESS_MAIL_WORKER_ENABLED', 'IMAD_ACCESS_MAIL_DATABASE_ROLE',
               'IMAD_ACCESS_MAIL_EXPECTED_SENDER'}
    keys = []
    for line in profile.read_text().splitlines():
        if not line.strip() or line.lstrip().startswith('#'):
            continue
        match = re.fullmatch(r'([A-Z_]+)=.*', line)
        if not match or match[1] not in allowed or match[1] in keys:
            raise ValueError('Minimal mail profile required')
        keys.append(match[1])
    if set(keys) != allowed:
        raise ValueError('Complete minimal mail profile required')
    return {**c, 'root': str(root), 'profile': str(profile)}


def resolve_gmail(run=subprocess.run):
    # A subprocess bounds libc DNS resolution itself, not only its awaiting caller.
    r = run([sys.executable, '-c',
             "import socket,json;print(json.dumps(sorted({x[4][0] for x in socket.getaddrinfo('smtp.gmail.com',465,socket.AF_INET,socket.SOCK_STREAM)})))"],
            capture_output=True, text=True, timeout=5, check=True,
            env={'PATH': '/usr/bin:/bin', 'LANG': 'C'})
    addresses = json.loads(r.stdout)
    if not isinstance(addresses, list) or not 1 <= len(addresses) <= 16:
        raise ValueError('DNS not verified')
    for value in addresses:
        ip = ipaddress.ip_address(value)
        if ip.version != 4 or not ip.is_global:
            raise ValueError('Public Gmail IPv4 required')
    return addresses[0]


def command(c, ip):
    if not ipaddress.IPv4Address(ip).is_global:
        raise ValueError('Public IPv4 required')
    properties = {
        'Type': 'exec', 'User': c['user'], 'Group': c['user'], 'WorkingDirectory': c['root'],
        'EnvironmentFile': c['profile'], 'UMask': '0077', 'NoNewPrivileges': 'yes',
        'PrivateTmp': 'yes', 'PrivateDevices': 'yes', 'ProtectSystem': 'strict', 'ProtectHome': 'yes',
        'ProtectKernelTunables': 'yes', 'ProtectKernelModules': 'yes', 'ProtectControlGroups': 'yes',
        'RestrictSUIDSGID': 'yes', 'LockPersonality': 'yes', 'CapabilityBoundingSet': '',
        'RestrictAddressFamilies': 'AF_UNIX AF_INET', 'IPAddressDeny': 'any',
        'IPAddressAllow': '127.0.0.0/8 ' + ip + '/32',
        'InaccessiblePaths': '-/etc/imadmode -/srv/imadmode -/etc/imad-demo -/srv/imad-demo -/etc/imad-operator -/srv/imad-operator -/srv/mailu',
        'MemoryMax': '512M', 'CPUQuota': '50%', 'TasksMax': '128', 'RuntimeMaxSec': '90',
        'TimeoutStopSec': '15', 'KillMode': 'control-group', 'StandardOutput': 'journal', 'StandardError': 'journal',
    }
    return ['/usr/bin/systemd-run', '--quiet', '--wait', '--collect', '--expand-environment=no',
            '--unit=' + c['unit'],
            *['--property=' + k + '=' + v for k, v in properties.items()],
            '--setenv=IMAD_ACCESS_MAIL_SMTP_IPV4=' + ip,
            '--setenv=IMAD_ACCESS_MAIL_EXPECTED_ORIGIN=' + c['origin'],
            '--setenv=IMAD_ACCESS_MAIL_SMTP_PORT=' + str(c['port']),
            '/usr/local/bin/node', c['root'] + '/scripts/access-mail-once.cjs']


def main():
    try:
        if os.geteuid() != 0 or len(sys.argv) != 2:
            raise ValueError('Root dispatcher required')
        c = configuration(sys.argv[1])
        ip = resolve_gmail()
        # No secret is passed in command arguments. The environment file is loaded by systemd.
        r = subprocess.run(command(c, ip), timeout=110, check=False)
        return r.returncode
    except Exception:
        print('Service SMTP non validé : vérifier DNS, configuration privée et unité isolée.', file=sys.stderr)
        return 1


if __name__ == '__main__':
    sys.exit(main())
