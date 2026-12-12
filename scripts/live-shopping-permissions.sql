-- Upgrade ONLY: migration owner, explicit existing runtime login. Never run as the web account.
\set ON_ERROR_STOP on
\if :{?app_role}
\else
  DO $$ BEGIN RAISE EXCEPTION 'Pass -v app_role=dedicated_runtime_role'; END $$;
\endif
BEGIN;
SELECT EXISTS(SELECT 1 FROM pg_roles r WHERE r.rolname=:'app_role'
 AND r.rolcanlogin AND NOT r.rolsuper AND NOT r.rolcreatedb AND NOT r.rolcreaterole
 AND NOT r.rolreplication AND NOT r.rolbypassrls AND r.rolname<>current_user
 AND NOT EXISTS(SELECT 1 FROM pg_auth_members WHERE member=r.oid)
 AND NOT EXISTS(SELECT 1 FROM pg_class WHERE relowner=r.oid AND relnamespace='public'::regnamespace)) AS role_safe
\gset
\if :role_safe
\else
  DO $$ BEGIN RAISE EXCEPTION 'Unsafe runtime role'; END $$;
\endif
GRANT SELECT, INSERT, UPDATE ON TABLE public.live_sessions TO :"app_role";
GRANT SELECT, INSERT ON TABLE public.live_presentations TO :"app_role";
REVOKE DELETE, TRUNCATE ON TABLE public.live_sessions FROM :"app_role";
REVOKE UPDATE, DELETE, TRUNCATE ON TABLE public.live_presentations FROM :"app_role";
COMMIT;
