-- Additive grants for these NEW tables only, after the support migration.
-- Connect as the schema owner to the intended merchant database. Pass -v app_role=ROLE.
-- This script never edits merchant rows or replays the initial runtime permissions script.
\set ON_ERROR_STOP on
\if :{?app_role}
\else
  DO $$ BEGIN RAISE EXCEPTION 'Pass a dedicated existing application role'; END $$;
\endif
BEGIN;
SELECT EXISTS(SELECT 1 FROM pg_roles WHERE rolname=:'app_role' AND rolcanlogin AND NOT rolsuper AND NOT rolcreatedb AND NOT rolcreaterole AND NOT rolbypassrls AND NOT rolreplication AND rolname<>current_user) AS role_safe
\gset
\if :role_safe
\else
  DO $$ BEGIN RAISE EXCEPTION 'Separate unprivileged application role required'; END $$;
\endif
GRANT SELECT ON TABLE public.operator_installation,public.operator_links TO :"app_role";
GRANT INSERT, SELECT ON TABLE public.support_identity,public.support_audit,public.support_grants TO :"app_role";
GRANT UPDATE ("revokedAt","revokedById") ON TABLE public.support_grants TO :"app_role";
COMMIT;
