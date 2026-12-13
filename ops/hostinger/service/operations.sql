\set ON_ERROR_STOP on
BEGIN;
DO $$ BEGIN
 IF NOT EXISTS(SELECT FROM public.operator_installation WHERE id='operator')
 OR EXISTS(SELECT FROM public.store_installation)
 OR NOT EXISTS(SELECT FROM public.operator_hosting_policy WHERE zone='boutiques.imadmode.com')
 THEN RAISE EXCEPTION 'Expected dedicated operator and hosting registry'; END IF;
END $$;
CREATE TABLE IF NOT EXISTS public.imb_connector (
 id boolean PRIMARY KEY DEFAULT true CHECK(id), seen timestamptz, busy boolean NOT NULL DEFAULT false
);
INSERT INTO public.imb_connector DEFAULT VALUES ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS public.imb_tasks (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 shop uuid NOT NULL REFERENCES public.operator_businesses(id),
 revision integer NOT NULL, merchant_rev integer NOT NULL,
 actor text NOT NULL, sid text NOT NULL,
 kind text NOT NULL CHECK(kind IN ('backup','verify','test','inspect','issue','revoke')),
 digest text, archive text, bytes bigint,
 state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','working','done','failed','expired')),
 owner_state text CHECK(owner_state IN ('waiting','issued','password-set','mfa-enabled','unavailable','readonly')),
 created timestamptz NOT NULL DEFAULT now(), started timestamptz, finished timestamptz,
 CHECK(digest IS NULL OR (kind='issue' AND digest ~ '^[a-f0-9]{64}$')),
 CHECK(archive IS NULL OR archive ~ '^[0-9]{8}T[0-9]{6}Z-[0-9a-f]{8}\.tar\.age$')
);
CREATE UNIQUE INDEX IF NOT EXISTS imb_one_task ON public.imb_tasks(shop) WHERE state IN ('pending','working');
CREATE INDEX IF NOT EXISTS imb_recent ON public.imb_tasks(shop,created DESC);
-- The service sees live, session-bound requests only. No direct access to users or sessions.
CREATE OR REPLACE VIEW public.imb_authorized WITH (security_barrier=true) AS
 SELECT t.id,t.shop,t.kind,t.digest,t.archive,t.created,t.state,t.started,j.slot,j.domain
 FROM public.imb_tasks t JOIN public.imb_jobs j ON j.id=t.shop
 JOIN public.operator_businesses b ON b.id=t.shop
 JOIN public.operator_merchants m ON m.id=b.merchant
 JOIN public.users u ON u.id=t.actor JOIN public.refresh_tokens r ON r.id=t.sid AND r."userId"=u.id
 JOIN public.admin_mfa a ON a."userId"=u.id
 WHERE t.state IN ('pending','working') AND u."isActive" AND u.role='ADMIN'
 AND a."enabledAt" IS NOT NULL AND r."expiresAt">now() AT TIME ZONE 'UTC'
 AND b.revision=t.revision AND m.revision=t.merchant_rev
 AND (t.kind<>'issue' OR (NOT j.blocked AND j.first_email=j.email))
 AND (t.kind NOT IN ('issue','revoke') OR j.domain<>'atelier-pilote.boutiques.imadmode.com')
 AND (t.kind<>'test' OR j.domain='atelier-pilote.boutiques.imadmode.com');
REVOKE ALL ON public.imb_tasks,public.imb_connector,public.imb_authorized FROM PUBLIC, :"app_role", :"agent_role";
GRANT SELECT ON public.imb_connector TO :"app_role";
GRANT SELECT(id,shop,kind,state,archive,bytes,created,started,finished,owner_state),
 INSERT(shop,actor,sid,kind,revision,merchant_rev,digest,archive) ON public.imb_tasks TO :"app_role";
GRANT SELECT ON public.imb_authorized,public.imb_connector TO :"agent_role";
GRANT SELECT(id,shop,kind,state,started,created), UPDATE(state,started,finished,digest,archive,bytes,owner_state)
 ON public.imb_tasks TO :"agent_role";
GRANT UPDATE(seen,busy) ON public.imb_connector TO :"agent_role";
COMMIT;
