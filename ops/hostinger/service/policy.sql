-- Apply only after registry.sql in the operator database, as the migration owner.
\set ON_ERROR_STOP on
BEGIN;
DO $$ BEGIN
 IF current_database()<>'imad_operator' OR current_user<>'imad_operator_owner'
 OR EXISTS (SELECT FROM public.store_installation)
 OR NOT EXISTS (SELECT FROM public.operator_installation WHERE id='operator')
 THEN RAISE EXCEPTION 'Unexpected installation'; END IF;
END $$;

CREATE TABLE public.operator_hosting_policy (
 zone text PRIMARY KEY CHECK (zone='boutiques.imadmode.com'),
 capacity smallint NOT NULL CHECK (capacity BETWEEN 1 AND 4)
);
INSERT INTO public.operator_hosting_policy VALUES ('boutiques.imadmode.com',4);
CREATE TABLE public.operator_allocations (
 shop uuid PRIMARY KEY REFERENCES public.operator_businesses(id),
 slot smallint NOT NULL UNIQUE CHECK(slot BETWEEN 1 AND 4),
 domain text NOT NULL UNIQUE REFERENCES public.operator_hosting(domain),
 first_email text NOT NULL, created timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.operator_hosting DROP CONSTRAINT operator_hosting_state_check,
 ADD CONSTRAINT operator_hosting_state_check CHECK(state IN ('reserved','preparing','blocked','online','error','dns','certificate'));
CREATE FUNCTION public.imb_allocate() RETURNS trigger
 LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE pos smallint;
BEGIN
 IF NEW.domain NOT LIKE '%.boutiques.imadmode.com' THEN RETURN NEW; END IF;
 IF NEW.domain !~ '^[a-z][a-z0-9-]{0,39}[a-z0-9]\.boutiques\.imadmode\.com$'
 OR split_part(NEW.domain,'.',1) IN ('www','admin','api','mail','smtp','imap','operateur','demo','support','login','imadmode','autodiscover','webmail','ns1','ns2','ftp')
 OR split_part(NEW.domain,'.',1) LIKE 'xn--%'
 THEN RAISE EXCEPTION 'Invalid shop subdomain'; END IF;
 PERFORM pg_advisory_xact_lock(228013);
 SELECT n INTO pos FROM public.operator_hosting_policy p CROSS JOIN generate_series(1,4) AS n
 WHERE n<=p.capacity AND NOT EXISTS(SELECT FROM public.operator_allocations a WHERE a.slot=n)
 ORDER BY n LIMIT 1;
 IF pos IS NULL THEN RAISE EXCEPTION 'No available slot'; END IF;
 INSERT INTO public.operator_hosting(domain,shop,private_tls) VALUES (NEW.domain,NEW.id,false);
 INSERT INTO public.operator_allocations(shop,slot,domain,first_email)
 SELECT NEW.id,pos,NEW.domain,m.email FROM public.operator_merchants m WHERE m.id=NEW.merchant;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.imb_allocate() FROM PUBLIC;
CREATE TRIGGER imb_assign AFTER INSERT ON public.operator_businesses FOR EACH ROW EXECUTE FUNCTION public.imb_allocate();
CREATE VIEW public.imb_jobs AS
 SELECT a.slot,a.first_email,j.* FROM public.operator_allocations a
 JOIN public.operator_hosting_jobs j ON a.shop=j.id AND a.domain=j.domain;
REVOKE ALL ON public.operator_hosting_policy,public.operator_allocations,public.imb_jobs FROM PUBLIC;
GRANT SELECT ON public.operator_hosting_policy TO imad_operator_app;
GRANT SELECT ON public.imb_jobs TO imb_agent;
COMMIT;
