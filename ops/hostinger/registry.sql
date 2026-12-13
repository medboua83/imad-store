-- Operator database only. One explicitly approved hostname per worker slot.
\set ON_ERROR_STOP on
BEGIN;
DO $$ BEGIN
 IF NOT EXISTS (SELECT FROM public.operator_installation WHERE id='operator')
 OR EXISTS (SELECT FROM public.store_installation)
 THEN RAISE EXCEPTION 'Dedicated operator database required'; END IF;
END $$;
CREATE TABLE IF NOT EXISTS public.operator_hosting (
 domain text PRIMARY KEY,
 shop uuid UNIQUE REFERENCES public.operator_businesses(id),
 revision integer NOT NULL DEFAULT 0,
 state text NOT NULL DEFAULT 'reserved' CHECK(state IN ('reserved','preparing','online','blocked','error')),
 checked timestamptz,
 expires date,
 private_tls boolean NOT NULL DEFAULT true
);
CREATE OR REPLACE VIEW public.operator_hosting_jobs AS
 SELECT b.id,b.domain,b.name,b.revision,m.email,
 (b.suspended OR b.due<=(now() AT TIME ZONE 'Africa/Casablanca')::date) AS blocked
 FROM public.operator_hosting h JOIN public.operator_businesses b ON b.domain=h.domain AND (h.shop IS NULL OR h.shop=b.id)
 JOIN public.operator_merchants m ON m.id=b.merchant;
REVOKE ALL ON public.operator_hosting,public.operator_hosting_jobs FROM PUBLIC, :"app_role", :"agent_role";
GRANT SELECT ON public.operator_hosting TO :"app_role";
GRANT SELECT ON public.operator_hosting_jobs, public.operator_hosting TO :"agent_role";
GRANT UPDATE(shop,revision,state,checked,expires) ON public.operator_hosting TO :"agent_role";
COMMIT;
