import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes, createHash } from "node:crypto";
import request from "supertest";
import jwt from "jsonwebtoken";
const { databaseUrl, createDatabase, dropDatabase } = require("../scripts/test-postgres.cjs");
const db = "imad_ci_" + randomBytes(8).toString("hex");
process.env.DATABASE_URL = databaseUrl(db);
process.env.DESKCOMM_OUTBOX_WORKER_ENABLED = "false";
process.env.IMAD_AUTH_MAIL_WORKER_DISABLED = "true";
let p: any,
  app: any,
  owner: any,
  reader: any,
  editor: any,
  content: any,
  products: any[] = [];
const headers = (u: any) => ({
  Authorization:
    "Bearer " + jwt.sign({ id: u.id, role: u.role, sv: u.authVersion }, process.env.JWT_SECRET!),
});
before(async () => {
  await createDatabase(db);
  ({ prisma: p } = await import("../backend/src/lib/prisma"));
  ({ app } = await import("../backend/src/app"));
  const user = (email: string, role: string, permissions: string[] = []) =>
    p.user.create({
      data: {
        email,
        passwordHash: "no-login",
        firstName: "Fixture",
        lastName: "Test",
        role,
        permissions,
      },
    });
  owner = await user("owner@example.invalid", "ADMIN");
  reader = await user("orders@example.invalid", "STAFF", ["orders.read"]);
  editor = await user("editor@example.invalid", "STAFF", ["catalogue.manage"]);
  content = await user("content@example.invalid", "STAFF", ["content.manage"]);
  const c = await p.category.create({
    data: {
      slug: "global-fixture",
      nameFr: "Accessoires",
      nameAr: "اكسسوارات",
      nameEn: "Accessories",
    },
  });
  for (let i = 0; i < 151; i++)
    products.push(
      await p.product.create({
        data: {
          slug: "global-" + i,
          nameFr:
            i === 0
              ? "Écharpe d’été"
              : i === 1
                ? "Tissu coton croisé"
                : "Produit " + String(i).padStart(3, "0"),
          nameAr: i === 0 ? "وشاح صيفي" : "منتج " + i,
          nameEn: "Product " + i,
          descriptionFr: "",
          descriptionAr: "",
          descriptionEn: "",
          price: 100,
          status: i < 120 ? "ACTIVE" : i < 140 ? "DRAFT" : "ARCHIVED",
          categoryId: c.id,
          images: ["/images/catalogue-test/chale.webp"],
          createdAt: new Date(Date.UTC(2026, 0, 1, 0, i)),
          variants:
            i === 2
              ? undefined
              : {
                  create: {
                    sku: i === 0 ? "ETE_%_40" : "GLOBAL-" + i,
                    color: "#000000",
                    colorNameFr: "Noir",
                    colorNameAr: "أسود",
                    colorNameEn: "Black",
                    size: i === 0 ? "40" : i === 1 ? "42" : i === 3 ? "40 / 41" : "M",
                    stock: i % 5,
                  },
                },
        },
      }),
    );
  await p.productVariant.create({
    data: {
      productId: products[1].id,
      sku: "RED-44",
      color: "#ff0000",
      colorNameFr: "Rouge",
      colorNameAr: "أحمر",
      colorNameEn: "Red",
      size: "44",
      stock: 0,
    },
  });
});
after(async () => {
  await p?.$disconnect();
  await dropDatabase(db);
});
const read = (query: Record<string, unknown> = {}) =>
  request(app).get("/api/products/admin/search").set(headers(owner)).query(query);
test("Global catalogue is private, validated and paginated beyond the first hundred", async () => {
  await request(app).get("/api/products/admin/search").expect(401);
  await request(app).get("/api/products/admin/search").set(headers(reader)).expect(403);
  for (const u of [editor, content])
    await request(app).get("/api/products/admin/search").set(headers(u)).expect(200);
  const first = (await read().expect(200)).body;
  assert.equal(first.total, 151);
  assert.equal(first.pageSize, 24);
  assert.equal(first.totalPages, 7);
  assert.equal(first.data.length, 24);
  assert.equal(first.data[0].id, products[150].id);
  assert.deepEqual(first.summary, { active: 120, units: 238, low: 96 });
  const ids: string[] = [];
  for (let page = 1; page <= 7; page++)
    ids.push(...(await read({ page }).expect(200)).body.data.map((r: any) => r.id));
  assert.equal(ids.length, 151);
  assert.equal(new Set(ids).size, 151);
  assert.equal(ids.at(-1), products[0].id);
  const clamped = (await read({ page: 999 }).expect(200)).body;
  assert.equal(clamped.page, 7);
  assert.equal(clamped.data.length, 7);
  const response = await read({ search: "absent-fixture" }).expect(200);
  assert.deepEqual(response.body.data, []);
  assert.equal(response.body.page, 1);
  assert.equal(response.body.totalPages, 1);
  assert.match(response.headers["cache-control"], /private.*no-store/);
  for (const query of [
    { page: 0 },
    { page: 1.5 },
    { stock: "INVALID" },
    { publication: "INVALID" },
    { sort: "INVALID" },
    { search: "a".repeat(121) },
  ])
    await read(query).expect(400);
});
test("Global search normalizes references, accents and digits and keeps variant terms together", async () => {
  const ref = products[0].reference;
  for (const search of [
    "echarpe noir ۴۰",
    "وِشاح صَيفي",
    "ETE_%_40",
    "%",
    ref.toLowerCase().replace("-", ""),
    "p " + ref.slice(2).replace(/\d/g, (c: string) => "٠١٢٣٤٥٦٧٨٩"[+c]),
  ]) {
    const found = (await read({ search }).expect(200)).body;
    assert.equal(found.total, 1, search);
    assert.equal(found.data[0].id, products[0].id, search);
  }
  assert.equal((await read({ search: "tissu coton noir 44" }).expect(200)).body.total, 0);
  assert.equal(
    (await read({ search: "tissu coton rouge 44" }).expect(200)).body.data[0].id,
    products[1].id,
  );
  assert.equal((await read({ search: "%' OR 1=1 --" }).expect(200)).body.total, 0);
});
test("Publication and stock filters cover all products while summary remains global", async () => {
  for (const [publication, count] of [
    ["ACTIVE", 120],
    ["DRAFT", 20],
    ["ARCHIVED", 11],
  ] as const)
    assert.equal((await read({ publication }).expect(200)).body.total, count);
  for (const [stock, count] of [
    ["LOW", 120],
    ["OUT", 31],
    ["NONE", 1],
  ] as const) {
    const r = (await read({ stock }).expect(200)).body;
    assert.equal(r.total, count);
    assert.deepEqual(r.summary, { active: 120, units: 238, low: 96 });
  }
  assert.equal((await read({ stock: "NONE" }).expect(200)).body.data[0].id, products[2].id);
  assert.equal((await read({ stock: "NONE", publication: "DRAFT" }).expect(200)).body.total, 0);
  assert.equal((await read({ sort: "name" }).expect(200)).body.data[0].id, products[0].id);
  const sorted = [
    ...(await read({ sort: "stock" }).expect(200)).body.data,
    ...(await read({ sort: "stock", page: 2 }).expect(200)).body.data,
  ];
  const units = sorted.map((r: any) => r.variants.reduce((n: number, v: any) => n + v.stock, 0));
  assert.deepEqual(
    units,
    [...units].sort((a, b) => a - b),
  );
});
test("Catalogue reads cannot change products, stock, orders or payments", async () => {
  const hash = async () =>
    createHash("sha256")
      .update(
        JSON.stringify(
          await p.$queryRawUnsafe("SELECT to_jsonb(p) AS row FROM products p ORDER BY id"),
        ) +
          JSON.stringify(await p.productVariant.findMany({ orderBy: { id: "asc" } })) +
          JSON.stringify(await p.order.findMany({ orderBy: { id: "asc" } })),
      )
      .digest("hex");
  const before = await hash();
  for (const q of [
    { search: "global" },
    { publication: "ARCHIVED", stock: "OUT" },
    { sort: "stock", page: 3 },
  ])
    await read(q).expect(200);
  assert.equal(await hash(), before);
});
