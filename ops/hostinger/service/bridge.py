"""Bounded operator queue. No browser-supplied command, path or SSH credential."""

import io
import json
import re
import uuid
from contextlib import redirect_stdout

from service import sql, read_job, slots, PILOT
from gateway import check


def dispatch(req, execute):
    mode = req["action"]
    if mode in ("claim", "beat"):
        # A dropped connection never replays an ambiguous operation.
        sql("""UPDATE imb_tasks SET state='expired',finished=now(),digest=NULL
            WHERE (state='pending' AND created<now()-interval '1 minute')
            OR (state='working' AND started<now()-interval '40 minutes');""")
        if mode == "claim":
            value = sql("""BEGIN;
            SELECT pg_advisory_xact_lock(228017);
            UPDATE imb_connector SET seen=now(),busy=EXISTS(SELECT FROM imb_tasks WHERE state='working');
            WITH candidate AS (SELECT id,slot,domain,archive,kind FROM imb_authorized
               WHERE state='pending' AND created>now()-interval '1 minute'
               AND NOT EXISTS(SELECT FROM imb_tasks WHERE state='working')
               ORDER BY created LIMIT 1),
            claimed AS (UPDATE imb_tasks t SET state='working',started=now() FROM candidate c
               WHERE t.id=c.id AND t.state='pending' RETURNING c.*)
            SELECT row_to_json(claimed) FROM claimed;
            UPDATE imb_connector SET busy=EXISTS(SELECT FROM imb_tasks WHERE state='working');
            COMMIT;""")
            print(value or "null")
        else:
            sql(
                "UPDATE imb_connector SET seen=now(),busy=EXISTS(SELECT FROM imb_tasks WHERE state='working');"
            )
        return
    check(mode == "finish", "operation")
    key = str(uuid.UUID(req["id"]))
    match = f"id='{key}' AND state='working'"
    try:
        check(req.get("success") is True, "local verification")
        row = json.loads(
            sql(
                f"SELECT row_to_json(j) FROM imb_authorized j WHERE {match} AND started>now()-interval '40 minutes';"
            )
            or "null"
        )
        check(
            row and row["kind"] == req["kind"] and row["domain"] == req["domain"],
            "expired",
        )
        slot = f"{int(row['slot']):02d}"
        check(slot in slots, "slot")
        job = read_job(slot)
        check(
            job and job["domain"] == row["domain"] and job["id"] == row["shop"], "shop"
        )
        kind = row["kind"]
        archive = "NULL"
        size = "NULL"
        if kind in ("backup", "verify", "test", "issue"):
            file = req["file"]
            check(
                re.fullmatch(r"[0-9]{8}T[0-9]{6}Z-[0-9a-f]{8}\.tar\.age", file),
                "archive",
            )
            check(kind != "verify" or file == row["archive"], "wrong archive")
            size = str(int(req["bytes"]))
            check(1024 < int(size) < 2**62, "size")
            archive = "'" + file + "'"
        tenant = {"slot": slot, "domain": job["domain"], "email": job["first_email"]}
        with redirect_stdout(io.StringIO()) as out:
            if kind in ("issue", "revoke"):
                check(
                    job["domain"] != PILOT and job["email"] == job["first_email"],
                    "pilot or changed owner",
                )
                execute(dict(tenant, action=kind, digest=row["digest"] or ""))
                check(out.getvalue().strip() == "ok", "handover")
                state = "issued" if kind == "issue" else "waiting"
            elif kind in ("backup", "verify", "test"):
                state = None
            else:
                execute(dict(tenant, action="status"))
                state = out.getvalue().strip()
                check(
                    state
                    in (
                        "waiting",
                        "issued",
                        "password-set",
                        "mfa-enabled",
                        "unavailable",
                        "readonly",
                    ),
                    "status",
                )
        access = "'" + state + "'" if state else "NULL"
        check(
            sql(f"""UPDATE imb_tasks SET state='done',archive={archive},bytes={size},
         owner_state={access},finished=now(),digest=NULL WHERE {match} RETURNING id;""")
            == key,
            "closed",
        )
    except Exception:
        sql(
            f"UPDATE imb_tasks SET state='failed',finished=now(),digest=NULL WHERE {match};"
        )
        raise
    finally:
        sql(
            "UPDATE imb_connector SET seen=now(),busy=EXISTS(SELECT FROM imb_tasks WHERE state='working');"
        )
    print("ok")
