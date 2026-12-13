"""One pre-approved site slot. Never derive filesystem, SQL or upstream names from a web form."""

import re
from dataclasses import dataclass
from uuid import UUID


@dataclass(frozen=True)
class Slot:
    domain: str
    email: str

    def __post_init__(self):
        if not re.fullmatch(r"[a-z][a-z0-9-]{0,47}\.imad-pilot\.test", self.domain):
            raise ValueError("Unapproved test hostname")
        if not re.fullmatch(r"[a-z0-9-]+@example\.invalid", self.email):
            raise ValueError("Synthetic merchant only")


class Reconciler:
    """Only install a matching, unclaimed registration. No destructive operations."""

    def __init__(self, slot, driver):
        self.slot, self.driver = slot, driver

    def tick(self):
        d = self.driver
        job = d.job()
        if not job:
            d.block()
            return "reserved"
        sid = str(UUID(job["id"]))
        if job["domain"] != self.slot.domain or job["email"] != self.slot.email:
            d.block()
            return d.report(job, "error")
        if d.binding() not in (None, sid):
            d.block()
            raise ValueError("Store identity mismatch")
        if job["blocked"]:
            d.block()
            if d.installed() and not d.probe(503):
                return d.report(job, "error")
            return d.report(job, "blocked")
        if not d.installed():
            d.block()
            d.report(job, "preparing")
            d.provision(job)
        if d.binding() != sid or not d.healthy():
            d.block()
            return d.report(job, "error")
        # Avoid a stale resume after a long provisioning step.
        if d.job() != job:
            d.block()
            return "retry"
        d.allow()
        if not d.probe(200) or d.job() != job:
            d.block()
            return d.report(job, "error")
        return d.report(job, "online")
