BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
-- Stable product references, independent of names, slugs and variant SKUs.
CREATE SEQUENCE "product_reference_seq";
ALTER TABLE "products" ADD COLUMN "reference" TEXT;
WITH numbered AS (SELECT id, row_number() OVER (ORDER BY "createdAt", id) AS n FROM "products")
UPDATE "products" p SET reference = 'P-' || lpad(n.n::text, greatest(6, length(n.n::text)), '0') FROM numbered n WHERE p.id = n.id;
SELECT setval('"product_reference_seq"', coalesce((SELECT count(*) FROM "products"), 0) + 1, false);
CREATE FUNCTION next_product_reference() RETURNS text LANGUAGE plpgsql VOLATILE AS $$ DECLARE n bigint := nextval('product_reference_seq'); BEGIN RETURN 'P-' || repeat('0', greatest(0, 6-length(n::text))) || n::text; END $$;
ALTER TABLE "products" ALTER COLUMN "reference" SET DEFAULT next_product_reference();
ALTER TABLE "products" ALTER COLUMN "reference" SET NOT NULL;
ALTER SEQUENCE "product_reference_seq" OWNED BY "products"."reference";
CREATE UNIQUE INDEX "products_reference_key" ON "products"("reference");
CREATE FUNCTION prevent_product_reference_change() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 IF NEW.reference IS DISTINCT FROM OLD.reference THEN RAISE EXCEPTION 'Product reference is immutable'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER products_reference_immutable BEFORE UPDATE OF reference ON products FOR EACH ROW EXECUTE FUNCTION prevent_product_reference_change();
-- Existing limited runtime roles retain INSERT ability after this additive migration.
DO $$ DECLARE entry record; BEGIN
 FOR entry IN SELECT DISTINCT r.rolname FROM pg_class c CROSS JOIN LATERAL aclexplode(c.relacl) a JOIN pg_roles r ON r.oid=a.grantee WHERE c.oid='products'::regclass AND a.privilege_type='INSERT'
 LOOP EXECUTE format('GRANT USAGE ON SEQUENCE product_reference_seq TO %I', entry.rolname); END LOOP;
END $$;

COMMIT;
