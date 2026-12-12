#!/usr/bin/env python3
"""Install the pinned official release privately; never expose network ports or touch a store."""
import hashlib
import json
import os
from pathlib import Path
import platform
import pwd
import shutil
import subprocess
import tarfile
import urllib.request

VERSION = 'v1.22.1'
ARCHIVE_SHA256 = '654fefeaefacec7af6b439ab918cddef24189111a50a6df23ee29aa0c0c31d13'
ROOT = Path('/opt/imad-mediamtx')
CONFIG = Path('/etc/imad-mediamtx')


def run(args):
    return subprocess.run(args, check=True, capture_output=True, text=True).stdout.strip()


def install(source):
    assert os.geteuid() == 0 and platform.machine() == 'x86_64'
    assert not ROOT.exists() and not CONFIG.exists(), 'Existing installation: inspect before updating'
    assert not Path('/etc/systemd/system/imad-mediamtx.service').exists()
    assert shutil.disk_usage('/opt').free > 1024**3
    # Fail before writing if another service is using any planned port.
    import socket
    for port in [8889, 8189, 9997, 9998, 18554]:
        with socket.socket() as s:
            s.bind(('127.0.0.1', port))
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        s.bind(('127.0.0.1', 8189))
    baseline = {s: run(['systemctl', 'show', s, '-p', 'MainPID', '-p', 'ActiveState']) for s in ['imadmode', 'imad-demo', 'imad-operator']}
    ROOT.mkdir(mode=0o755)
    archive = ROOT / 'release.tar.gz'
    urllib.request.urlretrieve(f'https://github.com/bluenviron/mediamtx/releases/download/{VERSION}/mediamtx_{VERSION}_linux_amd64.tar.gz', archive)
    assert hashlib.sha256(archive.read_bytes()).hexdigest() == ARCHIVE_SHA256
    with tarfile.open(archive) as t:
        for name in ['mediamtx', 'LICENSE']:
            member = t.getmember(name)
            assert member.isfile()
            with t.extractfile(member) as f:
                (ROOT / name).write_bytes(f.read())
    (ROOT / 'mediamtx').chmod(0o755)
    assert run([str(ROOT / 'mediamtx'), '--version']) == VERSION
    try:
        user = pwd.getpwnam('imadmedia')
        assert user.pw_shell == '/usr/sbin/nologin'
    except KeyError:
        run(['useradd', '--system', '--user-group', '--no-create-home', '--shell', '/usr/sbin/nologin', 'imadmedia'])
        user = pwd.getpwnam('imadmedia')
    CONFIG.mkdir(mode=0o750)
    os.chown(CONFIG, 0, user.pw_gid)
    shutil.copyfile(source / 'mediamtx-local.yml', CONFIG / 'mediamtx.yml')
    os.chown(CONFIG / 'mediamtx.yml', 0, user.pw_gid)
    (CONFIG / 'mediamtx.yml').chmod(0o640)
    shutil.copyfile(source / 'imad-mediamtx.service', '/etc/systemd/system/imad-mediamtx.service')
    Path('/etc/systemd/system/imad-mediamtx.service').chmod(0o644)
    run(['systemctl', 'daemon-reload'])
    run(['systemctl', 'start', 'imad-mediamtx'])
    import time
    for _ in range(20):
        try:
            with urllib.request.urlopen('http://127.0.0.1:9997/v3/paths/list', timeout=2) as r:
                paths = json.load(r)
            break
        except Exception:
            time.sleep(0.5)
    else:
        raise RuntimeError('MediaMTX did not start; inspect private service log')
    assert len(paths['items']) == 1 and paths['items'][0]['name'] == 'imad-demo'
    assert all(run(['systemctl', 'show', s, '-p', 'MainPID', '-p', 'ActiveState']) == v for s, v in baseline.items())
    result = {'installed': True, 'version': VERSION, 'archiveSha256': ARCHIVE_SHA256,
              'network': 'loopback only', 'recording': False, 'transcoding': False,
              'storesUnchanged': True, 'enabledAtBoot': False}
    (CONFIG / 'installation.json').write_text(json.dumps(result, indent=2))
    print(json.dumps(result), flush=True)


if __name__ == '__main__':
    install(Path(__file__).resolve().parent)
