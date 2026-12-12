import base64
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import tempfile
import subprocess
import socket
import sys
import time
import threading
import unittest
import uuid

spec = importlib.util.spec_from_file_location('live_key_broker', Path(__file__).parents[1] / 'ops/mediamtx/key-broker.py')
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)


class KeyBrokerTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.path = Path(self.tmp.name)
        self.key = self.path / 'obs.json'
        self.config = self.path / 'mediamtx.yml'
        self.original = {'bearerToken': 'fixture-store:' + 'a' * 64, 'server': 'https://example.invalid/whip'}
        self.key.write_text(json.dumps(self.original)); self.key.chmod(0o600)
        digest = base64.b64encode(hashlib.sha256(('a' * 64).encode()).digest()).decode()
        self.config.write_text("authInternalUsers:\n  - user: fixture-store\n    pass: 'sha256:" + digest + "'\npaths:\n  fixture-store:\n    source: publisher\n")
        self.config.chmod(0o640)
        self.restarts = 0
        self.encryptions = []
        self.broker = m.Broker(self.key, self.config, 'fixture-store', self.path, self.restart, self.encrypt)
        self.before = m.Broker.metadata(self.original)['revision']

    def tearDown(self):
        self.tmp.cleanup()

    def restart(self):
        self.restarts += 1

    def encrypt(self, data, target):
        self.encryptions.append(json.loads(data))
        target.write_bytes(b'age-encryption.org/v1\nfictitious encrypted artifact')
        target.chmod(0o600)

    def req(self, action, **kwargs):
        value = {'action': action, 'path': 'fixture-store', **kwargs}
        if action != 'status':
            value.update(expectedRevision=self.before, actorId='b' * 24)
        if action == 'rotate':
            value.setdefault('operationId', str(uuid.uuid4()))
        return value

    def test_status_never_discloses_secret_and_reveal_requires_revision(self):
        status = self.broker.handle(self.req('status'))
        self.assertEqual(status, {'revision': self.before, 'rotatedAt': None})
        self.assertNotIn('a' * 64, json.dumps(status))
        self.assertEqual(self.broker.handle(self.req('reveal'))['token'], self.original['bearerToken'])
        bad = self.req('reveal'); bad['expectedRevision'] = 'c' * 64
        with self.assertRaises(m.Conflict): self.broker.handle(bad)

    def test_rotation_is_persisted_recoverable_and_same_request_is_idempotent(self):
        request = self.req('rotate')
        result = self.broker.handle(request)
        self.assertNotEqual(result['revision'], self.before)
        self.assertNotIn('token', result)
        self.assertEqual(self.restarts, 1)
        self.assertEqual(self.broker.handle(request), result)
        self.assertEqual(self.restarts, 1)
        self.assertEqual(len(self.encryptions), 1)
        self.assertEqual(self.encryptions[0]['before'], self.original)
        self.assertEqual(self.key.stat().st_mode & 0o777, 0o600)
        self.assertEqual(self.config.stat().st_mode & 0o777, 0o640)
        with self.assertRaises(m.Conflict): self.broker.handle(self.req('reveal'))
        self.assertFalse((self.path / 'pending.json').exists())

    def test_concurrent_rotations_only_one_changes_the_key(self):
        outcomes = []
        def run():
            try: self.broker.handle(self.req('rotate')); outcomes.append('changed')
            except m.Conflict: outcomes.append('conflict')
        threads = [threading.Thread(target=run) for _ in range(2)]
        for t in threads: t.start()
        for t in threads: t.join()
        self.assertCountEqual(outcomes, ['changed', 'conflict'])
        self.assertEqual(self.restarts, 1)

    def test_backup_failure_keeps_original_key(self):
        self.broker.encrypt = lambda *_: (_ for _ in ()).throw(RuntimeError('encryption unavailable'))
        with self.assertRaises(RuntimeError): self.broker.handle(self.req('rotate'))
        self.assertEqual(self.broker.handle(self.req('reveal'))['token'], self.original['bearerToken'])
        self.assertEqual(self.restarts, 0)

    def test_reload_failure_restores_previous_key_and_configuration(self):
        before = self.config.read_bytes()
        def fail_once():
            self.restarts += 1
            if self.restarts == 1: raise RuntimeError('simulated reload failure')
        self.broker.restart = fail_once
        with self.assertRaises(RuntimeError): self.broker.handle(self.req('rotate'))
        self.assertEqual(self.config.read_bytes(), before)
        self.assertEqual(json.loads(self.key.read_text()), self.original)
        self.assertEqual(self.restarts, 2)

    def test_restart_after_crash_recovers_only_own_transaction(self):
        previous = self.config.read_text()
        state = {'phase': 'PREPARED', 'configBefore': previous, 'configAfter': previous + '# changed\n', 'keyBefore': self.key.read_text(), 'keyAfter': 'changed'}
        self.config.write_text(state['configAfter'])
        pending = self.path / 'pending.json'; pending.write_text(json.dumps(state)); pending.chmod(0o600)
        self.broker.recover()
        self.assertEqual(self.config.read_text(), previous)
        self.assertFalse(pending.exists())
        self.assertEqual(self.restarts, 1)

    def test_foreign_paths_and_command_fields_are_refused(self):
        for request in [dict(self.req('status'), path='other-store'), dict(self.req('status'), command='restart imadmode'), dict(self.req('rotate'), operationId='../../unsafe'), dict(self.req('reveal'), actorId='operator')]:
            with self.assertRaises(ValueError): self.broker.handle(request)
        self.assertEqual(self.restarts, 0)

    @unittest.skipUnless(sys.platform == 'linux', 'Kernel peer credentials are validated on Linux')
    def test_socket_checks_kernel_peer_uid_and_never_serves_another_uid(self):
        module_path = Path(__file__).parents[1] / 'ops/mediamtx/key-broker.py'
        socket_path = self.path / 'broker.sock'
        for allowed in [os.getuid(), os.getuid()+1]:
            code = "import importlib.util; s=importlib.util.spec_from_file_location('b',"+repr(str(module_path))+"); m=importlib.util.module_from_spec(s); s.loader.exec_module(m); B=type('B',(),{'handle':lambda self,req: {'revision':'safe-fixture'}}); m.serve(B(),"+repr(str(socket_path))+","+str(allowed)+","+str(os.getgid())+")"
            process = subprocess.Popen([sys.executable,'-c',code],stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
            try:
                for _ in range(100):
                    if socket_path.exists(): break
                    if process.poll() is not None: self.fail('Fixture broker stopped')
                    time.sleep(.02)
                with socket.socket(socket.AF_UNIX) as client:
                    client.settimeout(3); client.connect(str(socket_path)); client.sendall(b'{"action":"status"}\n')
                    try: data=client.recv(4096)
                    except ConnectionResetError: data=b''
                if allowed == os.getuid(): self.assertEqual(json.loads(data)['data'],{'revision':'safe-fixture'})
                else: self.assertEqual(data,b'')
            finally:
                process.terminate();process.wait(timeout=5);process.stderr.close()
                if socket_path.exists(): socket_path.unlink()

    def test_insecure_or_mismatched_configuration_is_refused(self):
        self.key.chmod(0o644)
        with self.assertRaises(ValueError): self.broker.handle(self.req('status'))
        self.key.chmod(0o600); self.config.write_text('no matching credential')
        with self.assertRaises(ValueError): self.broker.handle(self.req('status'))


if __name__ == '__main__':
    unittest.main()
