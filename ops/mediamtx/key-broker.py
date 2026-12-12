#!/usr/bin/env python3
"""Per-store Unix socket. No TCP listener, shell, arbitrary paths or credential logs."""
import base64
import datetime
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import socket
import socketserver
import stat
import struct
import subprocess
import tempfile
import threading
import time
import urllib.request


class Conflict(Exception):
    pass


def atomic(path, content, mode, gid):
    fd, tmp = tempfile.mkstemp(prefix='.video-key-', dir=path.parent)
    try:
        os.fchmod(fd, mode)
        os.fchown(fd, os.geteuid(), gid)
        with os.fdopen(fd, 'wb') as f:
            f.write(content)
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp, path)
        parent = os.open(path.parent, os.O_RDONLY | os.O_DIRECTORY)
        try:
            os.fsync(parent)
        finally:
            os.close(parent)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)


class Broker:
    def __init__(self, credential, config, stream, backup_dir, restart, encrypt):
        if not re.fullmatch(r'[a-z0-9][a-z0-9-]{2,63}', stream):
            raise ValueError('Invalid stream')
        self.credential, self.config = Path(credential), Path(config)
        self.stream, self.backup_dir = stream, Path(backup_dir)
        self.restart, self.encrypt = restart, encrypt
        self.lock = threading.Lock()

    def recover(self):
        pending = self.backup_dir / 'pending.json'
        if not pending.exists():
            return
        info = pending.lstat()
        if not stat.S_ISREG(info.st_mode) or info.st_uid != os.geteuid() or info.st_mode & 0o077:
            raise ValueError('Private recovery journal required')
        state = json.loads(pending.read_text())
        if state['phase'] == 'COMMITTED':
            self.load()
        elif state['phase'] == 'PREPARED':
            # Roll back only this transaction; refuse unrelated administrator edits.
            if self.config.read_text() not in (state['configBefore'], state['configAfter']) or self.credential.read_text() not in (state['keyBefore'], state['keyAfter']):
                raise ValueError('Configuration changed outside this rotation')
            cfg = self.config.stat()
            key = self.credential.stat()
            atomic(self.config, state['configBefore'].encode(), stat.S_IMODE(cfg.st_mode), cfg.st_gid)
            atomic(self.credential, state['keyBefore'].encode(), 0o600, key.st_gid)
            self.restart()
            self.load()
        else:
            raise ValueError('Invalid recovery phase')
        pending.unlink()

    def load(self):
        for path, secret in [(self.credential, True), (self.config, False)]:
            info = path.lstat()
            if not stat.S_ISREG(info.st_mode) or info.st_uid != os.geteuid() or info.st_mode & 0o022 or secret and info.st_mode & 0o077:
                raise ValueError('Private configuration permissions required')
        value = json.loads(self.credential.read_text())
        if not re.fullmatch(re.escape(self.stream) + r':[a-f0-9]{64}', value.get('bearerToken', '')):
            raise ValueError('Invalid credential')
        secret = value['bearerToken'].split(':', 1)[1]
        password_hash = 'sha256:' + base64.b64encode(hashlib.sha256(secret.encode()).digest()).decode()
        text = self.config.read_text()
        # This dedicated deployment has one publisher and one declared path.
        if text.count(password_hash) != 1 or re.search(r'^\s*- user: ' + re.escape(self.stream) + r'\s*$', text, re.M) is None:
            raise ValueError('Configuration and credential differ')
        return value, text, password_hash

    @staticmethod
    def metadata(value):
        return {'revision': hashlib.sha256(value['bearerToken'].encode()).hexdigest(), 'rotatedAt': value.get('rotatedAt')}

    def handle(self, request):
        with self.lock:
            action = request.get('action')
            fields = {'action', 'path'}
            if action in ('reveal', 'rotate'):
                fields |= {'expectedRevision', 'actorId'}
                if not re.fullmatch(r'[a-f0-9]{64}', request.get('expectedRevision', '')) or not re.fullmatch(r'[a-f0-9]{24}', request.get('actorId', '')):
                    raise ValueError('Invalid request')
            if action == 'rotate':
                fields.add('operationId')
                if not re.fullmatch(r'[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}', request.get('operationId', '')):
                    raise ValueError('Invalid operation')
            if action not in ('status', 'reveal', 'rotate') or set(request) != fields or request.get('path') != self.stream:
                raise ValueError('Invalid operation')
            value, text, old_hash = self.load()
            meta = self.metadata(value)
            if action == 'status':
                return meta
            if action == 'rotate' and value.get('lastRotationRequest') == request['operationId'] and value.get('previousRevision') == request['expectedRevision'] and value.get('lastRotationActor') == request['actorId']:
                return meta  # Lost response: same rotation, never a second key.
            if meta['revision'] != request['expectedRevision']:
                raise Conflict()
            if action == 'reveal':
                return {**meta, 'token': value['bearerToken']}
            new_secret = secrets.token_hex(32)
            new_hash = 'sha256:' + base64.b64encode(hashlib.sha256(new_secret.encode()).digest()).decode()
            new = {**value, 'bearerToken': self.stream + ':' + new_secret,
                   'rotatedAt': datetime.datetime.now(datetime.timezone.utc).isoformat().replace('+00:00', 'Z'),
                   'lastRotationRequest': request['operationId'], 'lastRotationActor': request['actorId'],
                   'previousRevision': meta['revision']}
            cfg_stat, key_stat = self.config.stat(), self.credential.stat()
            old_key = self.credential.read_bytes()
            old_cfg = text.encode()
            new_cfg = text.replace(old_hash, new_hash).encode()
            # Recovery artifact must succeed before invalidating the old key.
            backup = self.backup_dir / (request['operationId'] + '.json.age')
            self.encrypt(json.dumps({'before': value, 'after': new, 'configBefore': text}).encode(), backup)
            pending = self.backup_dir / 'pending.json'
            if pending.exists():
                raise ValueError('Recovery required')
            new_key = json.dumps(new, indent=2).encode()
            state = {'phase': 'PREPARED', 'configBefore': text, 'configAfter': new_cfg.decode(), 'keyBefore': old_key.decode(), 'keyAfter': new_key.decode()}
            atomic(pending, json.dumps(state).encode(), 0o600, os.getegid())
            try:
                atomic(self.config, new_cfg, stat.S_IMODE(cfg_stat.st_mode), cfg_stat.st_gid)
                atomic(self.credential, new_key, 0o600, key_stat.st_gid)
                self.restart()  # Disconnects existing publishers/readers and invalidates old key.
                assert self.metadata(self.load()[0])['revision'] != meta['revision']
                state['phase'] = 'COMMITTED'
                atomic(pending, json.dumps(state).encode(), 0o600, os.getegid())
            except Exception:
                atomic(self.config, old_cfg, stat.S_IMODE(cfg_stat.st_mode), cfg_stat.st_gid)
                atomic(self.credential, old_key, 0o600, key_stat.st_gid)
                self.restart()
                pending.unlink()
                raise
            pending.unlink()
            return self.metadata(new)  # Rotation does not disclose the token.


def serve(broker, location, allowed_uid, socket_gid):
    class Handler(socketserver.StreamRequestHandler):
        def handle(self):
            self.request.settimeout(4)
            peer = self.request.getsockopt(socket.SOL_SOCKET, socket.SO_PEERCRED, struct.calcsize('3i'))
            if struct.unpack('3i', peer)[1] != allowed_uid:
                return
            try:
                raw = self.rfile.readline(4097)
                if len(raw) > 4096 or not raw.endswith(b'\n'):
                    raise ValueError('Invalid frame')
                data = broker.handle(json.loads(raw))
                result = {'ok': True, 'data': data}
            except Conflict:
                result = {'ok': False, 'error': 'CONFLICT'}
            except Exception:
                result = {'ok': False, 'error': 'UNAVAILABLE'}
            try:
                self.wfile.write(json.dumps(result).encode() + b'\n')
            except (BrokenPipeError, ConnectionResetError):
                pass  # A lost response never repeats a rotation.
    path = Path(location)
    if path.exists():
        if not stat.S_ISSOCK(path.lstat().st_mode) or path.lstat().st_uid != os.geteuid():
            raise ValueError('Unsafe socket path')
        path.unlink()
    with socketserver.UnixStreamServer(str(path), Handler) as server:
        os.chown(path, os.geteuid(), socket_gid)
        path.chmod(0o660)
        server.serve_forever()


def main():
    if os.geteuid() != 0:
        raise RuntimeError('Service must run as root')
    stream = os.environ['IMAD_VIDEO_STREAM']
    credential = Path(os.environ['IMAD_VIDEO_CREDENTIAL'])
    config = Path(os.environ['IMAD_VIDEO_CONFIG'])
    recipient = Path(os.environ['IMAD_VIDEO_RECIPIENT'])
    backup = Path(os.environ['IMAD_VIDEO_STATE'])
    unit = os.environ['IMAD_VIDEO_UNIT']
    if not re.fullmatch(r'imad-[a-z0-9-]+', unit):
        raise ValueError('Invalid unit')
    backup.mkdir(mode=0o700, exist_ok=True)
    if backup.stat().st_mode & 0o077 or backup.stat().st_uid != 0:
        raise ValueError('Private state directory required')
    def encrypt(content, target):
        if target.exists():
            raise ValueError('Recovery artifact exists')
        result = subprocess.run(['/usr/bin/age', '-R', str(recipient)], input=content, capture_output=True, timeout=10)
        if result.returncode or not result.stdout.startswith(b'age-encryption.org/v1'):
            raise RuntimeError('Recovery encryption failed')
        atomic(target, result.stdout, 0o600, 0)
    def restart():
        result = subprocess.run(['/usr/bin/systemctl', 'restart', unit], capture_output=True, timeout=20)
        if result.returncode:
            raise RuntimeError('Video restart failed')
        for _ in range(30):
            try:
                with urllib.request.urlopen('http://127.0.0.1:9997/v3/paths/list', timeout=1) as response:
                    paths = json.load(response)['items']
                if len(paths) == 1 and paths[0]['name'] == stream:
                    return
            except Exception:
                pass
            time.sleep(0.2)
        raise RuntimeError('Video health check failed')
    uid, gid = int(os.environ['IMAD_VIDEO_UID']), int(os.environ['IMAD_VIDEO_GID'])
    if uid <= 0 or gid <= 0:
        raise ValueError('An unprivileged store identity is required')
    broker = Broker(credential, config, stream, backup, restart, encrypt)
    broker.recover()
    broker.load()
    serve(broker, os.environ['IMAD_VIDEO_SOCKET'], uid, gid)


if __name__ == '__main__':
    main()
