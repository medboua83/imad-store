#!/usr/bin/env python3
"""Explicit, demo-only installation. No key is generated or changed by installation."""
import hashlib
import json
import os
from pathlib import Path
import pwd
import re
import shutil
import socket
import stat
import subprocess
import sys


def command(args):
    return subprocess.run(args, check=True, capture_output=True, text=True, timeout=90).stdout.strip()


def profile_value(text, name):
    lines = [line.split('=', 1)[1].strip().strip('\"\'') for line in text.splitlines() if line.startswith(name + '=')]
    if len(lines) != 1:
        raise ValueError('One explicit deployment value required')
    return lines[0]


def install(apply=False):
    assert os.geteuid() == 0
    source = Path(__file__).resolve().parent
    profile = Path('/etc/imad-demo/store.env')
    credential = Path('/etc/imad-mediamtx/obs-imad-demo.json')
    configuration = Path('/etc/imad-mediamtx/mediamtx.yml')
    recipient = Path('/root/imad-demo-recovery-20261210/recipient.txt')
    user = command(['systemctl', 'show', 'imad-demo', '-p', 'User', '--value'])
    account = pwd.getpwnam(user)
    assert account.pw_uid > 0 and account.pw_gid > 0 and re.fullmatch(r'[a-z_][a-z0-9_-]*', user)
    for file in [profile, credential, configuration, recipient]:
        info = file.lstat()
        # Existing per-store profiles may belong to the isolated store account.
        # Root credentials, configuration and recovery recipient must remain root-owned.
        allowed_owners = (0, account.pw_uid) if file == profile else (0,)
        assert stat.S_ISREG(info.st_mode) and info.st_uid in allowed_owners and not info.st_mode & 0o022
    assert not credential.stat().st_mode & 0o077 and not profile.stat().st_mode & 0o077
    original = profile.read_bytes()
    assert profile_value(original.decode(), 'SITE_URL') == 'https://demo.imadmode.com'
    assert profile_value(original.decode(), 'IMAD_LIVE_MEDIAMTX_PATH') == 'imad-demo'
    assert profile_value(original.decode(), 'IMAD_LIVE_MEDIAMTX_ENABLED') == 'true'
    assert 'IMAD_LIVE_KEY_SOCKET=' not in original.decode()
    group = command(['systemctl', 'show', 'imad-demo', '-p', 'Group', '--value']) or user
    import grp
    gid = grp.getgrnam(group).gr_gid
    assert gid > 0
    for other in ['imadmode', 'imad-operator']:
        other_user = command(['systemctl', 'show', other, '-p', 'User', '--value']) or 'root'
        assert pwd.getpwnam(other_user).pw_uid != account.pw_uid, 'A separate store UID is required'
    recipients = [s.strip() for s in recipient.read_text().splitlines() if s.strip() and not s.lstrip().startswith('#')]
    assert recipients and all(re.fullmatch(r'age1[a-z0-9]{50,80}', s) for s in recipients)
    private = Path('/etc/imad-video-keys-demo')
    unit = Path('/etc/systemd/system/imad-video-keys-demo.service')
    installed = Path('/opt/imad-mediamtx/key-broker.py')
    assert not private.exists() and not unit.exists() and not installed.exists()
    key_before = hashlib.sha256(credential.read_bytes()).hexdigest()
    config_before = hashlib.sha256(configuration.read_bytes()).hexdigest()
    def untouched():
        return {name: command(['systemctl', 'show', name, '-p', 'MainPID', '-p', 'ActiveState']) for name in ['imadmode', 'imad-operator', 'imad-mediamtx']}
    before = untouched()
    if not apply:
        print(json.dumps({'phase':'PREPARED_ONLY','store':'https://demo.imadmode.com','storeUser':user,'socketMode':'0660; peer UID checked','rootCredentialUnchanged':True,'productionUntouched':True}))
        return
    journal = Path('/root/imad-live-console-20261212'); journal.mkdir(mode=0o700,exist_ok=True)
    shutil.copy2(profile, journal/'store.env.before-key-management')
    try:
        private.mkdir(mode=0o700)
        shutil.copyfile(source/'key-broker.py',installed); installed.chmod(0o644)
        (private/'recipient.txt').write_text('\n'.join(recipients)+'\n');(private/'recipient.txt').chmod(0o600)
        env = {
            'IMAD_VIDEO_STREAM':'imad-demo', 'IMAD_VIDEO_CREDENTIAL':str(credential), 'IMAD_VIDEO_CONFIG':str(configuration),
            'IMAD_VIDEO_RECIPIENT':str(private/'recipient.txt'), 'IMAD_VIDEO_STATE':'/var/lib/imad-video-keys-demo',
            'IMAD_VIDEO_UNIT':'imad-mediamtx', 'IMAD_VIDEO_SOCKET':'/run/imad-video-keys-demo/broker.sock',
            'IMAD_VIDEO_UID':str(account.pw_uid), 'IMAD_VIDEO_GID':str(gid),
        }
        (private/'service.env').write_text(''.join(k+'='+v+'\n' for k,v in env.items()));(private/'service.env').chmod(0o600)
        unit.write_text((source/'key-broker.service.template').read_text().replace('__STORE_GROUP__',group));unit.chmod(0o644)
        command(['systemctl','daemon-reload']);command(['systemctl','start','imad-video-keys-demo'])
        check = """import socket,json,time
for attempt in range(40):
    s=socket.socket(socket.AF_UNIX); s.settimeout(2)
    try:
        s.connect('/run/imad-video-keys-demo/broker.sock'); s.sendall(b'{"action":"status","path":"imad-demo"}\\n'); d=json.loads(s.recv(4096)); assert d['ok'] and set(d['data'])=={'revision','rotatedAt'}; print('private key metadata verified'); break
    except (FileNotFoundError,ConnectionRefusedError):
        time.sleep(.2)
    finally:
        s.close()
else:
    raise RuntimeError('Key metadata unavailable')
"""
        command(['runuser','-u',user,'--','python3','-c',check])
        profile.write_bytes(original.rstrip()+b'\nIMAD_LIVE_KEY_SOCKET=/run/imad-video-keys-demo/broker.sock\n');profile.chmod(0o600)
        command(['systemctl','restart','imad-demo'])
        assert hashlib.sha256(credential.read_bytes()).hexdigest()==key_before
        assert hashlib.sha256(configuration.read_bytes()).hexdigest()==config_before
        assert untouched()==before
        command(['systemctl','enable','imad-video-keys-demo'])
        result={'phase':'ACTIVE','store':'https://demo.imadmode.com','keyUnchanged':True,'videoServiceUnchanged':True,'productionAndOperatorUnchanged':True}
        (journal/'key-management-active.json').write_text(json.dumps(result,indent=2));print(json.dumps(result))
    except Exception:
        profile.write_bytes(original);profile.chmod(0o600)
        subprocess.run(['systemctl','stop','imad-video-keys-demo'],capture_output=True)
        subprocess.run(['systemctl','restart','imad-demo'],capture_output=True)
        raise


if __name__ == '__main__':
    if sys.argv[1:] not in ([], ['--apply']):
        raise ValueError('Only --apply is accepted')
    install(sys.argv[1:]==['--apply'])
