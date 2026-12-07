CREATE TABLE operator_installation (id TEXT PRIMARY KEY, "instanceId" TEXT NOT NULL UNIQUE, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE operator_links (
 id TEXT PRIMARY KEY DEFAULT substr(replace(gen_random_uuid()::text,'-',''),1,24),
 "actorId" TEXT NOT NULL, origin TEXT NOT NULL, label TEXT NOT NULL, "requestId" TEXT NOT NULL UNIQUE,
 "requestExpiresAt" TIMESTAMP(3) NOT NULL, "storeId" TEXT, "grantId" TEXT, "tokenCiphertext" TEXT,
 "grantExpiresAt" TIMESTAMP(3), scopes TEXT[] NOT NULL DEFAULT '{}', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX operator_links_actor_created ON operator_links ("actorId", "createdAt");
CREATE TABLE support_identity (id TEXT PRIMARY KEY, "storeId" TEXT NOT NULL UNIQUE, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE support_grants (
 id TEXT PRIMARY KEY DEFAULT substr(replace(gen_random_uuid()::text,'-',''),1,24), "storeId" TEXT NOT NULL,
 "portalId" TEXT NOT NULL, "requestId" TEXT NOT NULL, "portalOrigin" TEXT NOT NULL, "keyFingerprint" TEXT NOT NULL,
 "operatorId" TEXT NOT NULL, "operatorName" TEXT NOT NULL, "operatorEmail" TEXT NOT NULL, "tokenHash" TEXT NOT NULL,
 scopes TEXT[] NOT NULL, reason TEXT NOT NULL, "createdById" TEXT NOT NULL, "createdByName" TEXT NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "expiresAt" TIMESTAMP(3) NOT NULL,
 "revokedAt" TIMESTAMP(3), "revokedById" TEXT,
 UNIQUE ("portalId", "requestId"),
 CHECK ("expiresAt">"createdAt" AND "expiresAt"<="createdAt"+INTERVAL '1 hour'),
 CHECK (cardinality(scopes)>0 AND cardinality(scopes)<=3 AND scopes <@ ARRAY['diagnostics','catalogue','orders']::TEXT[]),
 CHECK (("revokedAt" IS NULL)=("revokedById" IS NULL))
);
CREATE INDEX support_grants_created ON support_grants ("createdAt",id);
CREATE TABLE support_audit (
 id TEXT PRIMARY KEY DEFAULT substr(replace(gen_random_uuid()::text,'-',''),1,24), "grantId" TEXT, "storeId" TEXT,
 "actorId" TEXT NOT NULL, "actorName" TEXT NOT NULL, action TEXT NOT NULL, resource TEXT, "requestId" TEXT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE ("grantId", "requestId")
);
CREATE INDEX support_audit_created ON support_audit ("createdAt",id);
CREATE FUNCTION imad_support_append_only() RETURNS TRIGGER LANGUAGE plpgsql AS $$ BEGIN
 RAISE EXCEPTION 'Support history is append-only';
END $$;
CREATE TRIGGER support_audit_immutable BEFORE UPDATE OR DELETE OR TRUNCATE ON support_audit FOR EACH STATEMENT EXECUTE FUNCTION imad_support_append_only();
CREATE FUNCTION imad_support_revoke_only() RETURNS TRIGGER LANGUAGE plpgsql AS $$ BEGIN
 IF OLD."revokedAt" IS NOT NULL OR NEW."revokedAt" IS NULL OR NEW."revokedById" IS NULL
  OR (to_jsonb(NEW)-'revokedAt'-'revokedById') IS DISTINCT FROM (to_jsonb(OLD)-'revokedAt'-'revokedById')
 THEN RAISE EXCEPTION 'Support grants can only be revoked once'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER support_grants_revoke_only BEFORE UPDATE ON support_grants FOR EACH ROW EXECUTE FUNCTION imad_support_revoke_only();
CREATE TRIGGER support_grants_no_delete BEFORE DELETE OR TRUNCATE ON support_grants FOR EACH STATEMENT EXECUTE FUNCTION imad_support_append_only();
CREATE TRIGGER support_identity_immutable BEFORE UPDATE OR DELETE OR TRUNCATE ON support_identity FOR EACH STATEMENT EXECUTE FUNCTION imad_support_append_only();
CREATE TRIGGER operator_identity_immutable BEFORE UPDATE OR DELETE OR TRUNCATE ON operator_installation FOR EACH STATEMENT EXECUTE FUNCTION imad_support_append_only();
