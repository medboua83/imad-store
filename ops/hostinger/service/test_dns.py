import unittest
from unittest.mock import patch
import gateway as g


class CheckDNS(unittest.TestCase):
    def setUp(self):
        self.ns = "dns1.registrar-servers.com.\ndns2.registrar-servers.com."
        self.host = "atelier-pilote." + g.ZONE
        self.header = ";; status: NOERROR, id: 00\n;; flags: qr aa; QUERY: 1\n"
        self.answer = self.header + self.host + ". 1799 IN A " + g.IP

    def check(self, responses):
        with patch.object(g, "run", side_effect=responses):
            return g.dns(self.host)

    def test_direct(self):
        self.assertTrue(self.check([g.IP, ""]))
        self.assertFalse(self.check([g.IP, "::1"]))
        self.assertFalse(self.check(["192.0.2.4"]))

    def test_negative_requires_agreement(self):
        self.assertTrue(
            self.check(
                ["", self.ns, self.answer, self.header, self.answer, self.header]
            )
        )
        for bad in (
            self.header,
            self.answer.replace("aa;", "ra;"),
            self.answer.replace(g.IP, "192.0.2.4"),
            self.answer.replace("NOERROR", "NXDOMAIN"),
            self.answer.replace(self.host, g.ZONE),
        ):
            self.assertFalse(self.check(["", self.ns, self.answer, self.header, bad]))
        self.assertFalse(self.check(["", "ns.example.invalid."]))
        self.assertFalse(
            self.check(
                ["", self.ns, self.answer, self.header + self.host + ". 30 IN AAAA ::1"]
            )
        )
