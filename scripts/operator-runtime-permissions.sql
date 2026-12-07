-- New EMPTY operator database only. Never use a merchant role or database.
-- Initial provisioning ONLY, after migrations and before any merchant data.
-- Connect as the separate migration owner and pass -v app_role=dedicated_runtime_role.
-- No password or production connection belongs in this file.
\set ON_ERROR_STOP on
\if :{?app_role}
\else
  \echo 'Pass a dedicated existing application role with -v app_role=...'
  DO $$ BEGIN RAISE EXCEPTION 'Missing application role'; END $$;
\endif
BEGIN;
SELECT EXISTS(SELECT 1 FROM pg_roles r WHERE r.rolname=:'app_role'
 AND r.rolcanlogin AND NOT r.rolsuper AND NOT r.rolcreatedb AND NOT r.rolcreaterole
 AND NOT r.rolreplication AND NOT r.rolbypassrls AND r.rolname<>current_user
 AND NOT EXISTS(SELECT 1 FROM pg_auth_members WHERE member=r.oid)
 AND NOT EXISTS(SELECT 1 FROM pg_database WHERE datname=current_database() AND datdba=r.oid)
 AND NOT EXISTS(SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relowner=r.oid)) AS role_safe
\gset
\if :role_safe
\else
  \echo 'Role must exist, be separate and unprivileged, with no owned schema objects.'
  DO $$ BEGIN RAISE EXCEPTION 'Unsafe application role'; END $$;
\endif
DO $$ DECLARE t record; populated boolean; BEGIN
 FOR t IN SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename NOT IN ('_prisma_migrations') LOOP
   EXECUTE format('SELECT EXISTS (SELECT 1 FROM public.%I)',t.tablename) INTO populated;
   IF populated THEN RAISE EXCEPTION 'Initial runtime grants require a new empty installation'; END IF;
 END LOOP;
END $$;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM :"app_role";
GRANT USAGE ON SCHEMA public TO :"app_role";
GRANT SELECT ON ALL TABLES IN SCHEMA public TO :"app_role";
REVOKE ALL ON TABLE public._prisma_migrations FROM :"app_role";
GRANT INSERT, UPDATE, DELETE ON TABLE public.users,public.refresh_tokens,public.password_resets TO :"app_role";
GRANT INSERT, UPDATE ON TABLE public.admin_mfa TO :"app_role";
GRANT INSERT ON TABLE public.access_events,public.operator_installation,public.support_audit TO :"app_role";
GRANT INSERT, UPDATE ON TABLE public.operator_links TO :"app_role";
COMMIT;
