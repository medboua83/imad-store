import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import request from "supertest";
import jwt from "jsonwebtoken";
import { canonicalProductReference } from "@imad-store/shared";
const { databaseUrl, createDatabase, dropDatabase } = require("../scripts/test-postgres.cjs");
const db = "imad_ci_" + randomBytes(8).toString("hex");
process.env.DATABASE_URL = databaseUrl(db);
process.env.DESKCOMM_OUTBOX_WORKER_ENABLED = "false";
process.env.IMAD_AUTH_MAIL_WORKER_DISABLED = "true";
let p: any, app: any, owner: any, reader: any, catalogue: any, category: any, products: any[];
const headers = (u: any) => ({
  Authorization:
    "Bearer " + jwt.sign({ id: u.id, role: u.role, sv: u.authVersion }, process.env.JWT_SECRET!),
});
const order = {
  paymentMethod: "COD",
  paymentStatus: "PENDING",
  totalAmount: 120,
  shippingCost: 20,
  inventoryReserved: false,
  customerName: "ISOLATED FIXTURE",
  customerPhone: "+212600000099",
  street: "Isolated fixture",
  city: "Rabat",
};
before(async () => {
  await createDatabase(db);
  ({ prisma: p } = await import("../backend/src/lib/prisma"));
  ({ app } = await import("../backend/src/app"));
  const user = (email: string, role: string, permissions: string[] = []) =>
    p.user.create({
      data: {
        email,
        passwordHash: "no-login",
        firstName: "Test",
        lastName: "Fixture",
        role,
        permissions,
      },
    });
  owner = await user("owner@example.invalid", "ADMIN");
  reader = await user("orders@example.invalid", "STAFF", ["orders.read"]);
  catalogue = await user("catalogue@example.invalid", "STAFF", ["catalogue.manage"]);
  category = await p.category.create({
    data: {
      slug: "operations-test",
      nameFr: "Accessoires",
      nameAr: "اكسسوارات",
      nameEn: "Accessories",
    },
  });
  products = await Promise.all(
    Array.from({ length: 151 }, (_, i) =>
      p.product.create({
        data: {
          slug: "operations-" + i,
          nameFr: i === 150 ? "Écharpe de contrôle" : "Fixture " + i,
          nameAr: "اختبار " + i,
          nameEn: "Fixture " + i,
          descriptionFr: "",
          descriptionAr: "",
          descriptionEn: "",
          price: 100,
          status: i === 149 ? "DRAFT" : "ACTIVE",
          categoryId: category.id,
          images: ["/images/catalogue-test/sac.webp"],
          variants: {
            create: [
              {
                sku: i === 150 ? "FINAL_150" : "FIXTURE-" + i,
                color: "#000000",
                colorNameFr: "Noir",
                colorNameAr: "أسود",
                colorNameEn: "Black",
                size: "M",
                stock: i % 5,
              },
            ],
          },
        },
      }),
    ),
  );
  await p.productVariant.create({
    data: {
      productId: products[0].id,
      sku: "AMBIGUOUS-PAIR",
      size: "40 / 41",
      stock: 0,
      color: "#000000",
      colorNameFr: "Noir",
      colorNameAr: "أسود",
      colorNameEn: "Black",
    },
  });
  await p.order.createMany({
    data: Array.from({ length: 201 }, (_, i) => ({
      ...order,
      status: i === 200 ? "DELIVERED" : i === 199 ? "CONFIRMED" : "PENDING",
    })),
  });
  await p.order.create({ data: { ...order, status: "DELIVERED", deletedAt: new Date() } });
});
after(async () => {
  await p?.$disconnect();
  await dropDatabase(db);
});
test("Product references are distinct, immutable, Unicode-aware and independent of slugs; SKU search is literal", async () => {
  assert.equal(new Set(products.map((v) => v.reference)).size, 151);
  for (const product of products) assert.match(product.reference, /^P-\d{6,19}$/);
  const ref = products[150].reference;
  assert.equal(
    canonicalProductReference("p " + ref.slice(2).replace(/\d/g, (c) => "٠١٢٣٤٥٦٧٨٩"[+c])),
    ref,
  );
  assert.equal(canonicalProductReference("p0"), null);
  assert.equal(canonicalProductReference("P-9223372036854775808"), null);
  const exact = (
    await request(app).get("/api/products").query({ reference: ref.toLowerCase() }).expect(200)
  ).body;
  assert.deepEqual(
    exact.data.map((v: any) => v.id),
    [products[150].id],
  );
  await p.product.update({
    where: { id: products[150].id },
    data: { slug: "renamed-product", nameFr: "Renamed" },
  });
  assert.equal(
    (await request(app).get("/api/products").query({ reference: ref }).expect(200)).body.data[0]
      .slug,
    "renamed-product",
  );
  await assert.rejects(
    p.product.update({ where: { id: products[150].id }, data: { reference: "P-999999" } }),
  );
  assert.equal((await p.product.findUnique({ where: { id: products[150].id } })).reference, ref);
  const sku = (await request(app).get("/api/products").query({ search: "final_150" }).expect(200))
    .body.data;
  assert.deepEqual(
    sku.map((v: any) => v.id),
    [products[150].id],
  );
  assert.equal(
    (await request(app).get("/api/products").query({ search: "FINAL%" }).expect(200)).body.total,
    0,
  );
  await request(app).get("/api/products").query({ reference: "%" }).expect(400);
  assert.equal(
    (
      await request(app)
        .get("/api/products")
        .query({ reference: products[149].reference })
        .expect(200)
    ).body.total,
    0,
  );
});
test("Inventory paginates all active variants, excludes ambiguous sizes, searches exact late SKU/reference and keeps stable pages", async () => {
  const first = (
    await request(app).get("/api/products/admin/inventory").set(headers(catalogue)).expect(200)
  ).body;
  assert.equal(first.total, 150);
  assert.equal(first.data.length, 30);
  assert.deepEqual(first.counts, { ALL: 150, LOW: 90, OUT: 31 });
  const ids = [] as string[];
  for (let page = 1; page <= 5; page++) {
    const result = (
      await request(app)
        .get("/api/products/admin/inventory")
        .set(headers(catalogue))
        .query({ page })
        .expect(200)
    ).body;
    ids.push(...result.data.map((v: any) => v.variant.id));
  }
  assert.equal(new Set(ids).size, 150);
  for (const search of ["FINAL_150", "FINAL_١٥٠", products[150].reference]) {
    const result = (
      await request(app)
        .get("/api/products/admin/inventory")
        .set(headers(catalogue))
        .query({ search })
        .expect(200)
    ).body;
    assert.equal(result.total, 1);
    assert.equal(result.data[0].product.id, products[150].id);
  }
  const none = (
    await request(app)
      .get("/api/products/admin/inventory")
      .set(headers(catalogue))
      .query({ search: "%" })
      .expect(200)
  ).body;
  assert.equal(none.total, 0);
  assert.equal(
    (
      await request(app)
        .get("/api/products/admin/inventory")
        .set(headers(catalogue))
        .query({ stock: "OUT", page: 999 })
        .expect(200)
    ).body.page,
    2,
  );
  const product = (
    await request(app)
      .get("/api/products/admin/by-id/" + products[150].id)
      .set(headers(catalogue))
      .expect(200)
  ).body.data;
  assert.equal(product.variants.length, 1);
  await request(app).get("/api/products/admin/inventory").expect(401);
  await request(app).get("/api/products/admin/inventory").set(headers(reader)).expect(403);
  await request(app)
    .get("/api/products/admin/by-id/" + products[150].id)
    .set(headers(reader))
    .expect(403);
});
test("Global counters include orders and products beyond page 100, exclude trash and never reveal another permission scope", async () => {
  const result = await request(app)
    .get("/api/products/admin/overview")
    .set(headers(owner))
    .expect(200);
  assert.match(result.headers["cache-control"], /private.*no-store/);
  const data = result.body.data;
  assert.equal(data.orderTotal, 201);
  assert.equal(data.pending, 199);
  assert.equal(data.confirmed, 1);
  assert.equal(data.deliveryAttention, 0);
  assert.equal(data.deliveredAmount, 120);
  assert.equal(data.activeProducts, 150);
  assert.equal(data.out, 31);
  assert.equal(data.days.length, 7);
  assert.equal(
    data.days.reduce((s: number, d: any) => s + d.count, 0),
    201,
  );
  const limited = (
    await request(app).get("/api/products/admin/overview").set(headers(reader)).expect(200)
  ).body.data;
  assert.equal(limited.orderTotal, 201);
  assert.equal(limited.activeProducts, null);
  assert.equal(limited.low, null);
  assert.equal(limited.out, null);
  const cat = (
    await request(app).get("/api/products/admin/overview").set(headers(catalogue)).expect(200)
  ).body.data;
  assert.equal(cat.deliveryAttention, null);
  assert.equal(cat.pending, null);
  assert.equal(cat.orderTotal, null);
  assert.equal(cat.days, null);
  assert.equal(cat.activeProducts, 150);
  await request(app).get("/api/products/admin/overview").expect(401);
  const payments = await p.order.findMany({
    select: { paymentStatus: true, inventoryReserved: true },
  });
  assert.ok(
    payments.every(
      (row: any) => row.paymentStatus === "PENDING" && row.inventoryReserved === false,
    ),
  );
  assert.equal(await p.olivraisonShipment.count(), 0);
});

test("Overview buckets both sides of local midnight with the same boundaries as order filters", async () => {
  const { storeCalendar } = await import("../backend/src/lib/analytics-period");
  const day = storeCalendar();
  const initial = (
    await request(app).get("/api/products/admin/overview").set(headers(owner)).expect(200)
  ).body.data.days;
  await p.order.create({ data: { ...order, createdAt: new Date(day.start.getTime() - 1) } });
  await p.order.create({ data: { ...order, createdAt: new Date(day.start.getTime() + 1) } });
  const days = (
    await request(app).get("/api/products/admin/overview").set(headers(owner)).expect(200)
  ).body.data.days;
  assert.equal(days[6].date, day.day);
  assert.equal(days[6].count, initial[6].count + 1);
  assert.equal(days[5].count, initial[5].count + 1);
});

test("Reference migration backfills populated products without changing stock, prices, slugs or payments", async () => {
  const { spawnSync } = await import("node:child_process");
  const before = await p.product.findMany({
    orderBy: { id: "asc" },
    select: { id: true, slug: true, price: true, images: true },
  });
  const stock = await p.productVariant.findMany({ orderBy: { id: "asc" } });
  const payments = await p.order.findMany({
    orderBy: { id: "asc" },
    select: { id: true, paymentStatus: true, totalAmount: true },
  });
  const url = new URL(databaseUrl(db));
  const env = {
    ...process.env,
    PGHOST: url.hostname,
    PGPORT: url.port,
    PGUSER: decodeURIComponent(url.username),
    PGPASSWORD: decodeURIComponent(url.password),
    PGDATABASE: db,
  };
  const reset = spawnSync(
    "psql",
    [
      "-X",
      "-v",
      "ON_ERROR_STOP=1",
      "-c",
      "ALTER TABLE products DROP COLUMN reference CASCADE; DROP FUNCTION next_product_reference(); DROP FUNCTION prevent_product_reference_change();",
    ],
    { env, encoding: "utf8" },
  );
  assert.equal(reset.status, 0, reset.stderr);
  const migrated = spawnSync(
    "psql",
    [
      "-X",
      "-v",
      "ON_ERROR_STOP=1",
      "-f",
      "backend/prisma/migrations/20261203100000_product_references/migration.sql",
    ],
    { env, encoding: "utf8" },
  );
  assert.equal(migrated.status, 0, migrated.stderr);
  assert.deepEqual(
    await p.product.findMany({
      orderBy: { id: "asc" },
      select: { id: true, slug: true, price: true, images: true },
    }),
    before,
  );
  assert.deepEqual(await p.productVariant.findMany({ orderBy: { id: "asc" } }), stock);
  assert.deepEqual(
    await p.order.findMany({
      orderBy: { id: "asc" },
      select: { id: true, paymentStatus: true, totalAmount: true },
    }),
    payments,
  );
  const rows = await p.product.findMany();
  assert.equal(new Set(rows.map((v: any) => v.reference)).size, rows.length);
  await p.$executeRawUnsafe("SELECT setval('product_reference_seq', 999999, false)");
  const data = {
    slug: "large-reference",
    nameFr: "Fixture",
    nameAr: "اختبار",
    nameEn: "Fixture",
    descriptionFr: "",
    descriptionAr: "",
    descriptionEn: "",
    price: 100,
    status: "DRAFT",
    categoryId: category.id,
    images: [],
  };
  assert.equal((await p.product.create({ data })).reference, "P-999999");
  assert.equal(
    (await p.product.create({ data: { ...data, slug: "larger-reference" } })).reference,
    "P-1000000",
  );
});
