import unittest
from unittest.mock import Mock
from uuid import uuid4

from reconcile import Reconciler, Slot


class TestReconciler(unittest.TestCase):
    def setUp(self):
        self.slot = Slot("atelier.imad-pilot.test", "atelier@example.invalid")
        self.job = dict(
            id=str(uuid4()),
            domain=self.slot.domain,
            email=self.slot.email,
            blocked=False,
            revision=1,
        )
        self.driver = Mock()
        self.driver.job.return_value = self.job
        self.driver.binding.return_value = self.job["id"]
        self.driver.report.side_effect = lambda job, state: state
        self.agent = Reconciler(self.slot, self.driver)

    def test_no_public_domain(self):
        for host in (
            "example.com",
            "atelier.imad-pilot.test/path",
            "*.imad-pilot.test",
        ):
            with self.assertRaises(ValueError):
                Slot(host, self.slot.email)

    def test_suspend_during_creation(self):
        d = self.driver
        d.binding.side_effect = [None, self.job["id"]]
        d.installed.return_value = False
        d.job.side_effect = [self.job, dict(self.job, blocked=True, revision=2)]
        self.assertEqual(self.agent.tick(), "retry")
        d.provision.assert_called_once()
        d.allow.assert_not_called()
        d.block.assert_called()

    def test_no_reassignment(self):
        d = self.driver
        d.binding.return_value = str(uuid4())
        with self.assertRaises(ValueError):
            self.agent.tick()
        d.block.assert_called_once()
        d.provision.assert_not_called()
        d.allow.assert_not_called()

    def test_revoke_during_probe(self):
        d = self.driver
        d.job.side_effect = [
            self.job,
            self.job,
            dict(self.job, blocked=True, revision=2),
        ]
        self.assertEqual(self.agent.tick(), "error")
        d.block.assert_called_once()
        d.report.assert_called_once_with(self.job, "error")

    def test_https_failure(self):
        self.driver.probe.return_value = False
        self.assertEqual(self.agent.tick(), "error")
        self.driver.block.assert_called_once()

    def test_no_job(self):
        self.driver.job.return_value = None
        self.assertEqual(self.agent.tick(), "reserved")
        self.driver.block.assert_called_once()
        self.driver.allow.assert_not_called()

    def test_idempotent(self):
        for _ in range(3):
            self.assertEqual(self.agent.tick(), "online")
        self.driver.provision.assert_not_called()
