-- Optional extension on an initialized operator database ONLY, using its migration owner.
\set ON_ERROR_STOP on
BEGIN;
SELECT EXISTS(SELECT 1 FROM pg_roles r WHERE r.rolname=:'app_role'
 AND r.rolcanlogin AND NOT r.rolsuper AND NOT r.rolcreatedb AND NOT r.rolcreaterole
 AND NOT r.rolreplication AND NOT r.rolbypassrls AND r.rolname<>current_user
 AND NOT EXISTS(SELECT 1 FROM pg_auth_members WHERE member=r.oid)
 AND NOT EXISTS(SELECT 1 FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relowner=r.oid)
 AND has_table_privilege(r.oid,'public.operator_links','INSERT')
 AND NOT has_table_privilege(r.oid,'public.orders','UPDATE')
 AND EXISTS(SELECT 1 FROM public.operator_installation WHERE id='operator')
 AND NOT EXISTS(SELECT 1 FROM public.store_installation)) AS operator_only
\gset
\if :operator_only
\else
 DO $$ BEGIN RAISE EXCEPTION 'An initialized dedicated operator database and restricted role are required'; END $$;
\endif
CREATE TABLE IF NOT EXISTS public.operator_merchants (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL, email text NOT NULL UNIQUE, phone text NOT NULL,
 revision integer NOT NULL DEFAULT 1 CHECK (revision>0)
);
CREATE TABLE IF NOT EXISTS public.operator_businesses (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 merchant uuid NOT NULL REFERENCES public.operator_merchants(id),
 name text NOT NULL, domain text NOT NULL UNIQUE,
 plan text NOT NULL CHECK(plan IN ('Starter','Pro','Business')),
 price integer NOT NULL CHECK(price BETWEEN 1 AND 99999999),
 trial boolean NOT NULL, suspended boolean NOT NULL DEFAULT false,
 due date NOT NULL, revision integer NOT NULL DEFAULT 1 CHECK(revision>0),
 created timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.operator_business_events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 shop uuid REFERENCES public.operator_businesses(id),
 merchant uuid NOT NULL REFERENCES public.operator_merchants(id),
 actor text NOT NULL, action text NOT NULL, note text NOT NULL, recorded timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.operator_merchants,public.operator_businesses,public.operator_business_events FROM PUBLIC, :"app_role";
GRANT SELECT,INSERT ON public.operator_merchants,public.operator_businesses,public.operator_business_events TO :"app_role";
GRANT UPDATE(name,email,phone,revision) ON public.operator_merchants TO :"app_role";
GRANT UPDATE(plan,price,due,trial,suspended,revision) ON public.operator_businesses TO :"app_role";
COMMIT;
