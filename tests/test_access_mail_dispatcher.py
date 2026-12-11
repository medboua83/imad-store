import importlib.util
import ipaddress
from pathlib import Path
from types import SimpleNamespace
import unittest
from unittest.mock import patch
import json
import stat

spec = importlib.util.spec_from_file_location('mail_dispatch', Path(__file__).parents[1] / 'scripts/dispatch-access-mail.py')
mail = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mail)


class SenderNetworkContract(unittest.TestCase):
    def test_dispatch_configuration_cannot_inherit_jwt_node_options_or_override_pinned_network(self):
        c = {'root':'/srv/demo-mail/releases/test', 'profile':'/etc/demo-mail/worker.env',
             'user':'imaddemomail', 'unit':'imad-demo-mail-send', 'origin':'https://demo.example.invalid', 'port':465}
        keys = ['NODE_ENV','STORE_INSTANCE_ID','STORE_SETUP_MODE','STORE_DISPLAY_NAME','SITE_URL',
                'DATABASE_URL','DESKCOMM_ENCRYPTION_KEY','DESKCOMM_OUTBOX_WORKER_ENABLED',
                'DESKCOMM_HOSTED_DELIVERY_ENABLED','IMAD_AUTH_MAIL_WORKER_DISABLED',
                'IMAD_ACCESS_MAIL_WORKER_ENABLED','IMAD_ACCESS_MAIL_DATABASE_ROLE','IMAD_ACCESS_MAIL_EXPECTED_SENDER']
        profile = '\n'.join(k+'="fixture"' for k in keys)
        file_info = SimpleNamespace(st_mode=stat.S_IFREG | 0o600, st_uid=0, st_size=100)
        directory_info = SimpleNamespace(st_mode=stat.S_IFDIR | 0o700, st_uid=0)
        def check(content, config=c):
            with patch.object(Path, 'resolve', lambda self, **kw:self), \
                 patch.object(Path, 'lstat', return_value=file_info), \
                 patch.object(Path, 'stat', return_value=directory_info), \
                 patch.object(Path, 'read_text', lambda self:content if self.name=='worker.env' else json.dumps(config)):
                return mail.configuration('/etc/demo-mail/dispatch.json')
        self.assertEqual(check(profile)['user'], 'imaddemomail')
        for suffix in ['\nJWT_SECRET="private"','\nNODE_OPTIONS="--require=foreign"',
                       '\nIMAD_ACCESS_MAIL_SMTP_IPV4="127.0.0.1"','\nNODE_ENV="other"']:
            with self.assertRaises(ValueError):check(profile+suffix)
        with self.assertRaises(ValueError):check(profile.replace('DATABASE_URL="fixture"',''))
        with self.assertRaises(ValueError):check(profile,{**c,'user':'root'})

    def test_dns_is_bounded_and_never_accepts_private_mixed_ipv6_or_empty_destinations(self):
        calls = []
        def run(args, **kw):
            calls.append((args, kw))
            return SimpleNamespace(stdout='["8.8.8.8"]')
        self.assertEqual(mail.resolve_gmail(run), '8.8.8.8')
        self.assertEqual(calls[0][1]['timeout'], 5)
        self.assertNotIn('DATABASE_URL', calls[0][1]['env'])
        for body in ['[]', '["127.0.0.1"]', '["8.8.8.8","10.0.0.1"]', '["::1"]', '"8.8.8.8"', '["invalid"]']:
            with self.assertRaises((ValueError, TypeError)):
                mail.resolve_gmail(lambda *a, **kw: SimpleNamespace(stdout=body))

    def test_child_has_no_profile_values_in_arguments_and_only_pinned_smtp_and_loopback_network(self):
        c = {'root':'/srv/demo-mail/releases/test', 'profile':'/etc/demo-mail/worker.env',
             'user':'imaddemomail', 'unit':'imad-demo-mail-send', 'origin':'https://demo.example.invalid', 'port':465}
        command = mail.command(c, '8.8.8.8')
        self.assertIn('--wait', command)
        self.assertIn('--collect', command)
        self.assertIn('--property=IPAddressDeny=any', command)
        self.assertIn('--property=IPAddressAllow=127.0.0.0/8 8.8.8.8/32', command)
        self.assertIn('--property=User=imaddemomail', command)
        self.assertIn('--property=ProtectSystem=strict', command)
        self.assertIn('--property=NoNewPrivileges=yes', command)
        self.assertIn('--property=EnvironmentFile=/etc/demo-mail/worker.env', command)
        self.assertIn('--setenv=IMAD_ACCESS_MAIL_SMTP_IPV4=8.8.8.8', command)
        self.assertNotIn('DATABASE_URL', ' '.join(command))
        self.assertNotIn('DESKCOMM_ENCRYPTION_KEY', ' '.join(command))
        self.assertNotIn('JWT_SECRET', ' '.join(command))
        for ip in ['127.0.0.1', '10.0.0.1', '169.254.169.254', '::1']:
            with self.assertRaises(ValueError):
                mail.command(c, ip)


if __name__ == '__main__':
    unittest.main()
