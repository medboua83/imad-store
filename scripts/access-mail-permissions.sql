-- Dedicated NEW mail role on an already installed independent store only.
-- Connect as migration owner; -v mail_role=imad_mail_<hex> -v store_id=<UUID>.
\set ON_ERROR_STOP on
BEGIN;
SELECT EXISTS(SELECT 1 FROM pg_roles r WHERE r.rolname=:'mail_role'
 AND r.rolname ~ '^imad_mail_[a-f0-9]+$' AND r.rolcanlogin
 AND NOT r.rolsuper AND NOT r.rolcreatedb AND NOT r.rolcreaterole AND NOT r.rolreplication AND NOT r.rolbypassrls
 AND r.rolname<>current_user AND NOT EXISTS(SELECT 1 FROM pg_auth_members WHERE member=r.oid OR roleid=r.oid)
 AND NOT EXISTS(SELECT 1 FROM pg_database WHERE datdba=r.oid)
 AND NOT EXISTS(SELECT 1 FROM pg_class WHERE relowner=r.oid)
 AND NOT EXISTS(SELECT 1 FROM information_schema.role_table_grants WHERE grantee=r.rolname)
 AND NOT EXISTS(SELECT 1 FROM information_schema.role_column_grants WHERE grantee=r.rolname)) AS role_safe
\gset
\if :role_safe
\else
  DO $$ BEGIN RAISE EXCEPTION 'New isolated mail role required'; END $$;
\endif
SELECT EXISTS(SELECT 1 FROM public.store_installation WHERE id='installation'
 AND "storeId"=:'store_id' AND "companyId" IS NULL AND initialized=true) AS store_safe
\gset
\if :store_safe
\else
  DO $$ BEGIN RAISE EXCEPTION 'Independent store identity required'; END $$;
\endif
SELECT format('GRANT CONNECT ON DATABASE %I TO %I', current_database(), :'mail_role') \gexec
GRANT USAGE ON SCHEMA public TO :"mail_role";
GRANT SELECT ON public.store_installation, public.gmail_config, public.store_branding, public.site_content TO :"mail_role";
GRANT SELECT (id, email, "isActive", role, "authVersion") ON public.users TO :"mail_role";
GRANT SELECT, DELETE ON public.password_resets TO :"mail_role";
GRANT UPDATE ("mailState", "mailCiphertext", "claimedAt") ON public.password_resets TO :"mail_role";
SELECT NOT has_column_privilege(:'mail_role','public.users','passwordHash','SELECT')
 AND NOT has_schema_privilege(:'mail_role','public','CREATE')
 AND NOT EXISTS(SELECT 1 FROM pg_tables WHERE schemaname='public'
 AND tablename NOT IN ('users','password_resets','store_installation','gmail_config','store_branding','site_content')
 AND (has_any_column_privilege(:'mail_role',format('%I.%I',schemaname,tablename),'SELECT,INSERT,UPDATE,REFERENCES')
 OR has_table_privilege(:'mail_role',format('%I.%I',schemaname,tablename),'DELETE,TRUNCATE,TRIGGER'))) AS isolated
\gset
\if :isolated
\else
  DO $$ BEGIN RAISE EXCEPTION 'Inherited grants exceed mail-only scope'; END $$;
\endif
COMMIT;
