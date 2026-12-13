"""One-time activation of a virgin store owner. Only a digest crosses SSH."""

import hashlib
import re
import uuid


def activation_sql(store, email, action, digest=""):
    if action not in ("issue", "revoke", "status"):
        raise ValueError("action")
    sid = str(uuid.UUID(store))
    emailhash = hashlib.sha256(email.strip().lower().encode()).hexdigest()
    # No untrusted string is interpolated in SQL.
    scope = f"""u.role='ADMIN' AND u."isActive"
        AND encode(sha256(convert_to(lower(u.email),'UTF8')),'hex')='{emailhash}'
        AND EXISTS(SELECT FROM store_installation WHERE initialized AND id='installation' AND "storeId"='{sid}')
        AND NOT EXISTS(SELECT FROM operator_installation)"""
    if action == "status":
        return f"""SELECT CASE WHEN u."authVersion">0 AND NOT u."mustSetPassword"
        THEN CASE WHEN m."enabledAt" IS NULL THEN 'password-set' ELSE 'mfa-enabled' END
        WHEN NOT u."mustSetPassword" OR u."authVersion"<>0 THEN 'unavailable'
        WHEN p.kind='HANDOVER' AND p."expiresAt">now() THEN 'issued'
        ELSE 'waiting' END FROM users u LEFT JOIN password_resets p ON p."userId"=u.id
        LEFT JOIN admin_mfa m ON m."userId"=u.id WHERE {scope};"""
    if action == "issue":
        if not re.fullmatch("[0-9a-f]{64}", digest):
            raise ValueError("digest")
        stmt = f"""INSERT INTO password_resets ("userId","authVersion","tokenHash","expiresAt","mailState",kind)
            VALUES (uid,0,'{digest}', timezone('UTC',clock_timestamp())+interval '30 minutes','PRIVATE','HANDOVER');"""
    else:
        stmt = "IF NOT FOUND THEN RAISE EXCEPTION 'not pending'; END IF;"
    return f"""BEGIN;
    SET LOCAL TIME ZONE 'UTC';
    SELECT pg_advisory_xact_lock(1229800001);
    DO $handover$
    DECLARE uid text;
    BEGIN
        SELECT u.id INTO STRICT uid FROM users u WHERE {scope} AND u."authVersion"=0
        AND u."mustSetPassword" AND (SELECT count(*) FROM users WHERE role='ADMIN')=1
        AND NOT EXISTS(SELECT FROM admin_mfa WHERE "userId"=u.id)
        AND NOT EXISTS(SELECT FROM refresh_tokens WHERE "userId"=u.id)
        AND NOT EXISTS(SELECT FROM password_resets WHERE "userId"=u.id AND kind<>'HANDOVER')
        FOR UPDATE;
        DELETE FROM password_resets WHERE "userId"=uid AND kind='HANDOVER';
        {stmt}
        INSERT INTO access_events ("actorId","targetId",action) VALUES ('system:handover',uid,'OWNER_{action.upper()}');
    END $handover$;
    COMMIT;
    SELECT 'ok';"""
