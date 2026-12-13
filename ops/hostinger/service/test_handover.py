"""Operator menu tests. The fake destination and clipboard stay in memory."""

import contextlib
import hashlib
import importlib.util
import io
from pathlib import Path
import sys
import unittest
from unittest.mock import patch, Mock
from handover import activation_sql

spec = importlib.util.spec_from_file_location(
    "client", Path(__file__).with_name("operator-mac.py")
)
client = importlib.util.module_from_spec(spec)
spec.loader.exec_module(client)


class TestHandover(unittest.TestCase):
    def simulate(self, fail=False):
        calls = []
        clip = []
        log = io.StringIO()

        def call(req):
            calls.append(req.copy())
            return b"waiting" if req["action"] == "status" else b"ok"

        def prepare(req):
            calls.append(dict(action="backup"))
            return "archive"

        def verify(name):
            self.assertEqual(name, "archive")
            calls.append(dict(action="verify"))
            if fail:
                raise ValueError()

        def fake_run(cmd, input, check):
            self.assertEqual(cmd, ["/usr/bin/pbcopy"])
            clip.append(input)

        host = "exemple.boutiques.imadmode.com"
        with contextlib.ExitStack() as ctx:
            for item in (
                patch.object(
                    sys, "argv", ["operator-mac.py", "issue", "02", "exemple"]
                ),
                patch.object(sys, "stdin", Mock(isatty=lambda: True)),
                patch("builtins.input", side_effect=["a@example.invalid", host]),
                patch.object(client, "backup", prepare),
                patch.object(client, "verify", verify),
                patch.object(client, "call", call),
                patch.object(client.select, "select", return_value=([], [], [])),
                patch.object(client.subprocess, "run", fake_run),
                patch.object(
                    client.subprocess, "check_output", side_effect=lambda args: clip[0]
                ),
                patch.object(client.os, "umask"),
                contextlib.redirect_stdout(log),
            ):
                ctx.enter_context(item)
            if fail:
                with self.assertRaises(ValueError):
                    client.main()
                self.assertEqual(clip, [])
                self.assertEqual(
                    [r["action"] for r in calls], ["status", "backup", "verify"]
                )
                return
            client.main()
        self.assertEqual(
            [r["action"] for r in calls], ["status", "backup", "verify", "issue"]
        )
        self.assertEqual(clip[1], b"")
        start, token = clip[0].split(b"#token=")
        self.assertEqual(start.decode(), "https://" + host + "/admin/password")
        self.assertTrue(
            len(token) == 43
            and token.decode() not in log.getvalue()
            and token.decode() not in str(calls)
        )
        self.assertTrue(calls[-1]["digest"] == hashlib.sha256(token).hexdigest())

    def test_handoff(self):
        self.simulate()

    def test_no_link_on_failed_restore(self):
        self.simulate(True)

    def test_bad_digest(self):
        with self.assertRaises(ValueError):
            activation_sql(
                "00000000-0000-4000-8000-000000000000",
                "a@example.invalid",
                "issue",
                "bad",
            )

    def test_no_pilot_link(self):
        with (
            patch.object(
                sys, "argv", ["operator-mac.py", "issue", "01", "atelier-pilote"]
            ),
            patch.object(client, "call") as remote,
            patch.object(client.os, "umask"),
        ):
            with self.assertRaises(ValueError):
                client.main()
            remote.assert_not_called()
