import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { fork, type ChildProcess } from "node:child_process";
import { PrismaClient } from "@prisma/client";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import jwt from "jsonwebtoken";
import request from "supertest";
const { databaseUrl, createDatabase, dropDatabase } = require("../scripts/test-postgres.cjs");
const db = "imad_ci_" + randomBytes(8).toString("hex");
process.env.DATABASE_URL = databaseUrl(db);
process.env.STORE_INSTANCE_ID = randomUUID();
process.env.STORE_SETUP_MODE = "standalone";
delete process.env.CRM_COMPANY_ID;
process.env.JWT_SECRET = randomBytes(32).toString("hex");
process.env.JWT_REFRESH_SECRET = randomBytes(32).toString("hex");
process.env.DESKCOMM_ENCRYPTION_KEY = "ab".repeat(32);
process.env.NODE_ENV = "test";
process.env.DESKCOMM_OUTBOX_WORKER_ENABLED = "false";
process.env.DESKCOMM_HOSTED_DELIVERY_ENABLED = "false";
process.env.IMAD_AUTH_MAIL_WORKER_DISABLED = "true";
let p: any, app: any, owner: any, reader: any, editor: any, a: any, b: any, session: any, pin: any;
let order: any,
  externalCalls = 0,
  uploadDir: string | undefined;
const realFetch = globalThis.fetch;
const auth = (user = owner) => ({
  Authorization:
    "Bearer " +
    jwt.sign({ id: user.id, role: user.role, sv: user.authVersion }, process.env.JWT_SECRET!),
});
const path = (id = session.id) => `/api/live/sessions/${id}/action`;
async function action(value: string, expectedRevision = session.revision, productId?: string) {
  const r = await request(app)
    .post(path())
    .set(auth(editor))
    .send({ action: value, expectedRevision, ...(productId ? { productId } : {}) });
  if (r.status === 200) session = r.body.data;
  return r;
}
const checkout = (token = pin.token, product = a) => ({
  liveCheckoutToken: token,
  paymentMethod: "COD",
  confirmationMode: "SITE",
  expectedTotal: product.price + 30,
  customer: {
    fullName: "FICTITIOUS LIVE TEST",
    phone: "+212600000099",
    street: "Adresse fictive isolée",
    city: "Rabat",
    region: "Rabat",
  },
  items: [{ productId: product.id, variantId: product.variants[0].id, quantity: 1 }],
});
before(async () => {
  await createDatabase(db);
  uploadDir = await mkdtemp(join(tmpdir(), "live-shopping-fixture-"));
  process.env.UPLOAD_DIR = uploadDir;
  globalThis.fetch = (async () => {
    externalCalls++;
    throw Error("External services forbidden in live acceptance");
  }) as typeof fetch;
  ({ prisma: p } = await import("../backend/src/lib/prisma"));
  const { assertStoreInstallation } = await import("../backend/src/lib/store-installation");
  await assertStoreInstallation();
  ({ app } = await import("../backend/src/app"));
  const user = (email: string, role: string, permissions: string[]) =>
    p.user.create({
      data: {
        email,
        role,
        permissions,
        firstName: "Fixture",
        lastName: "Live",
        passwordHash: "unusable-fixture-hash",
      },
    });
  owner = await user("owner-live@example.invalid", "ADMIN", []);
  reader = await user("reader-live@example.invalid", "STAFF", ["orders.read"]);
  editor = await user("editor-live@example.invalid", "STAFF", ["content.manage"]);
  await p.storeSettings.create({
    data: { id: "settings", shippingCost: 30, directSiteConfirmation: true },
  });
  const cat = await p.category.create({
    data: { slug: "live-test", nameFr: "Test", nameAr: "تجربة", nameEn: "Test" },
  });
  async function product(slug: string, price: number) {
    return p.product.create({
      data: {
        slug,
        price,
        categoryId: cat.id,
        nameFr: slug,
        nameAr: "منتج " + slug,
        nameEn: slug,
        descriptionFr: "",
        descriptionAr: "",
        descriptionEn: "",
        images: ["/images/catalogue-test/sac.webp"],
        status: "ACTIVE",
        variants: {
          create: {
            color: "#000000",
            colorNameFr: "Noir",
            colorNameAr: "أسود",
            colorNameEn: "Black",
            size: "M",
            stock: 5,
            sku: slug,
          },
        },
      },
      include: { variants: true },
    });
  }
  a = await product("live-product-a", 100);
  b = await product("live-product-b", 200);
});
after(async () => {
  globalThis.fetch = realFetch;
  try {
    await p?.$disconnect();
  } finally {
    try {
      await dropDatabase(db);
    } finally {
      if (uploadDir) await rm(uploadDir, { recursive: true, force: true });
    }
  }
  assert.equal(externalCalls, 0, "No Meta, SMTP, shipping or CRM call");
});

test("Live regie checks permissions and strict input; drafts are not public", async () => {
  await request(app).get("/api/live/sessions").expect(401);
  await request(app).get("/api/live/sessions").set(auth(reader)).expect(403);
  await request(app).post("/api/live/sessions").set(auth(reader)).send({}).expect(403);
  const definition = {
    title: "Live de recette",
    productIds: [a.id, b.id],
    videoId: "",
    scheduledAt: null,
  };
  for (const data of [
    { ...definition, productIds: [a.id, a.id] },
    { ...definition, videoId: "https://evil.invalid/video" },
    { ...definition, videoId: '<iframe src="evil">' },
    { ...definition, productIds: ["f".repeat(24)] },
  ]) {
    const r = await request(app).post("/api/live/sessions").set(auth()).send(data);
    assert([400, 409].includes(r.status));
  }
  session = (
    await request(app).post("/api/live/sessions").set(auth(editor)).send(definition).expect(201)
  ).body.data;
  assert.equal(session.status, "DRAFT");
  await request(app).get(`/api/live/${session.id}`).expect(404);
  assert.equal((await request(app).get("/api/live/active").expect(200)).body.data, null);
});

test("Two viewers receive the same featured product, pin A, then see B without changing A’s checkout", async () => {
  assert.equal((await action("START")).status, 200);
  const viewers = await Promise.all([
    request(app).get("/api/live/active"),
    request(app).get(`/api/live/${session.id}`),
  ]);
  for (const r of viewers) {
    assert.equal(r.status, 200);
    assert.equal(r.body.data.product.id, a.id);
    assert(!r.body.data.product.variants.some((v: any) => /40 41/.test(v.size)));
  }
  const current = viewers[0].body.data;
  assert.deepEqual(Object.keys(current).sort(), [
    "endedAt",
    "id",
    "mediaPlayerUrl",
    "presentationId",
    "product",
    "revision",
    "scheduledAt",
    "startedAt",
    "status",
    "title",
    "videoId",
    "videoProvider",
  ]);
  pin = (
    await request(app)
      .post(`/api/live/${session.id}/checkout`)
      .send({ presentationId: current.presentationId })
      .expect(200)
  ).body.data;
  assert.equal(pin.product.id, a.id);
  const oldRevision = session.revision;
  assert.equal((await action("NEXT")).status, 200);
  assert.equal((await action("PREVIOUS", oldRevision)).status, 409);
  for (const endpoint of ["/api/live/active", `/api/live/${session.id}`])
    assert.equal((await request(app).get(endpoint).expect(200)).body.data.product.id, b.id);
  await request(app)
    .post(`/api/live/${session.id}/checkout`)
    .send({ presentationId: current.presentationId })
    .expect(409);
  assert.equal(await p.livePresentation.count({ where: { sessionId: session.id } }), 2);
});

test("Direct playlist selection is permission-bound, revision-checked, append-only and never creates a sale", async () => {
  const revision = session.revision,
    before = await p.livePresentation.count({ where: { sessionId: session.id } });
  await request(app)
    .post(path())
    .set(auth(reader))
    .send({ action: "SELECT", expectedRevision: revision, productId: a.id })
    .expect(403);
  await request(app)
    .post(path())
    .set(auth(editor))
    .send({ action: "SELECT", expectedRevision: revision })
    .expect(400);
  assert.equal((await action("SELECT", revision, "f".repeat(24))).status, 409);
  assert.equal((await action("SELECT", revision, a.id)).status, 200);
  assert.equal(session.currentIndex, 0);
  assert.equal((await action("SELECT", revision, b.id)).status, 409);
  const sameRevision = session.revision;
  assert.equal((await action("SELECT", sameRevision, a.id)).status, 200);
  assert.equal(session.revision, sameRevision);
  assert.equal(await p.livePresentation.count({ where: { sessionId: session.id } }), before + 1);
  assert.equal((await action("SELECT", session.revision, b.id)).status, 200);
  await p.product.update({ where: { id: a.id }, data: { status: "DRAFT" } });
  assert.equal((await action("SELECT", session.revision, a.id)).status, 409);
  await p.product.update({ where: { id: a.id }, data: { status: "ACTIVE" } });
  assert.equal((await request(app).get("/api/live/active").expect(200)).body.data.product.id, b.id);
  assert.equal(await p.livePresentation.count({ where: { sessionId: session.id } }), before + 2);
  assert.equal(await p.order.count(), 0);
  assert.equal((await p.productVariant.findUnique({ where: { id: a.variants[0].id } })).stock, 5);
});

test("Signed checkout rejects modified token, wrong product, another store and expired selection atomically", async () => {
  const baseline = {
    count: await p.order.count(),
    stock: (await p.productVariant.findUnique({ where: { id: a.variants[0].id } })).stock,
  };
  function signed(data: any) {
    const encoded = Buffer.from(JSON.stringify(data)).toString("base64url");
    const key = createHmac("sha256", process.env.JWT_SECRET!)
      .update("imad:live-checkout:v1")
      .digest();
    return encoded + "." + createHmac("sha256", key).update(encoded).digest("base64url");
  }
  const data = JSON.parse(Buffer.from(pin.token.split(".")[0], "base64url").toString());
  for (const payload of [
    checkout(pin.token + "x"),
    checkout(pin.token, b),
    checkout(signed({ ...data, expires: Date.now() - 1 })),
    checkout(signed({ ...data, store: randomUUID() })),
    checkout(signed({ ...data, purpose: "admin" })),
  ]) {
    await request(app)
      .post("/api/orders")
      .set("Idempotency-Key", randomUUID())
      .send(payload)
      .expect(409);
  }
  assert.equal(await p.order.count(), baseline.count);
  assert.equal(
    (await p.productVariant.findUnique({ where: { id: a.variants[0].id } })).stock,
    baseline.stock,
  );
});

test("Pinned A completes after live ends; duplicate requests create one order and reserve stock once", async () => {
  const key = randomUUID(),
    payload = checkout();
  assert.equal((await action("END")).status, 200);
  assert.equal((await request(app).get("/api/live/active")).body.data, null);
  const responses = await Promise.all([
    request(app).post("/api/orders").set("Idempotency-Key", key).send(payload),
    request(app).post("/api/orders").set("Idempotency-Key", key).send(payload),
  ]);
  assert(
    responses.every((r) => [200, 201].includes(r.status)),
    JSON.stringify(responses.map((r) => r.body)),
  );
  assert.equal(responses[0].body.data.id, responses[1].body.data.id);
  order = await p.order.findUniqueOrThrow({ where: { id: responses[0].body.data.id } });
  assert.equal(order.liveSessionId, session.id);
  assert.equal(
    order.livePresentationId,
    JSON.parse(Buffer.from(pin.token.split(".")[0], "base64url").toString()).presentationId,
  );
  assert.equal(order.status, "CONFIRMED");
  assert.equal(order.paymentStatus, "PENDING");
  assert.equal((await p.productVariant.findUnique({ where: { id: a.variants[0].id } })).stock, 4);
  const now = Date.now;
  try {
    Date.now = () => now() + 21 * 60000;
    const retry = await request(app)
      .post("/api/orders")
      .set("Idempotency-Key", key)
      .send(payload)
      .expect(200);
    assert.equal(retry.body.data.id, order.id);
  } finally {
    Date.now = now;
  }
  assert.equal(await p.olivraisonShipment.count(), 0);
  assert.equal(await p.deskcommOutbox.count(), 0);
  await request(app)
    .post("/api/orders")
    .set("Idempotency-Key", key)
    .send({ ...payload, items: [{ ...payload.items[0], quantity: 2 }] })
    .expect(409);
});

test("A plain order stays unattributed; delivered never means paid in live statistics", async () => {
  const payload = checkout();
  delete (payload as any).liveCheckoutToken;
  await request(app)
    .post("/api/orders")
    .set("Idempotency-Key", randomUUID())
    .send(payload)
    .expect(201);
  await request(app)
    .patch(`/api/orders/${order.id}/status`)
    .set(auth())
    .send({ status: "SHIPPED" })
    .expect(200);
  await request(app)
    .patch(`/api/orders/${order.id}/status`)
    .set(auth())
    .send({ status: "DELIVERED" })
    .expect(200);
  const restricted = (await request(app).get("/api/live/sessions").set(auth(editor)).expect(200))
    .body.data;
  assert(restricted.every((s: any) => s.stats === null));
  const rows = (await request(app).get("/api/live/sessions").set(auth()).expect(200)).body.data;
  const live = rows.find((r: any) => r.id === session.id);
  assert.equal(live.stats.orders, 1);
  assert.equal(live.stats.orderedAmount, 130);
  assert.equal(live.stats.delivered, 1);
  assert.equal(live.stats.paidAmount, 0);
  assert.equal((await p.order.findUnique({ where: { id: order.id } })).paymentStatus, "PENDING");
  assert.equal(await p.order.count({ where: { liveSessionId: null } }), 1);
  assert(!JSON.stringify(rows).includes("FICTITIOUS LIVE TEST"));
});

test("Only one live starts; viewer opt-in deduplicates, respects DNT and can be withdrawn", async () => {
  async function create() {
    return (
      await request(app)
        .post("/api/live/sessions")
        .set(auth())
        .send({ title: "Second live", productIds: [a.id] })
        .expect(201)
    ).body.data;
  }
  const [first, second] = await Promise.all([create(), create()]);
  const started = await Promise.all(
    [first, second].map((s) =>
      request(app).post(path(s.id)).set(auth()).send({ action: "START", expectedRevision: 0 }),
    ),
  );
  assert.deepEqual(started.map((r) => r.status).sort(), [200, 409]);
  const id = started.find((r) => r.status === 200)!.body.data.id,
    pageId = randomUUID();
  for (let i = 0; i < 2; i++)
    await request(app).post(`/api/live/${id}/presence`).send({ pageId, consent: true }).expect(204);
  const audience = async () =>
    (await request(app).get("/api/live/sessions").set(auth()).expect(200)).body.data.find(
      (s: any) => s.id === id,
    ).audience.optedInPages;
  assert.equal(await audience(), 1);
  await request(app)
    .post(`/api/live/${id}/presence`)
    .set("DNT", "1")
    .send({ pageId: randomUUID(), consent: true })
    .expect(204);
  assert.equal(await audience(), 1);
  await request(app).post(`/api/live/${id}/presence`).send({ pageId, consent: false }).expect(204);
  assert.equal(await audience(), 0);
  await request(app)
    .post(`/api/live/${id}/presence`)
    .set(auth())
    .send({ pageId, consent: true })
    .expect(204);
  assert.equal(await audience(), 0);
});

test("An unpublished or out-of-stock pinned product cannot be sold; no partial stock movement", async () => {
  const active = (await request(app).get("/api/live/active")).body.data;
  const selected = (
    await request(app)
      .post(`/api/live/${active.id}/checkout`)
      .send({ presentationId: active.presentationId })
      .expect(200)
  ).body.data;
  const before = await p.order.count();
  await p.product.update({ where: { id: a.id }, data: { status: "DRAFT" } });
  assert.equal((await request(app).get("/api/live/active")).body.data.product, null);
  await request(app)
    .post("/api/orders")
    .set("Idempotency-Key", randomUUID())
    .send(checkout(selected.token))
    .expect(400);
  await p.product.update({ where: { id: a.id }, data: { status: "ACTIVE" } });
  await p.productVariant.update({ where: { id: a.variants[0].id }, data: { stock: 0 } });
  await request(app)
    .post("/api/orders")
    .set("Idempotency-Key", randomUUID())
    .send(checkout(selected.token))
    .expect(409);
  assert.equal(await p.order.count(), before);
});

test("A second merchant cannot see the live, reuse its checkout token or authenticate with the first merchant session", async () => {
  const otherDb = "imad_ci_" + randomBytes(8).toString("hex");
  let child: ChildProcess | undefined, second: PrismaClient | undefined;
  await createDatabase(otherDb);
  try {
    second = new PrismaClient({ datasources: { db: { url: databaseUrl(otherDb) } } });
    child = fork("tests/fixtures/merchant-delivery-process.ts", [], {
      execArgv: ["--import", "tsx"],
      stdio: ["ignore", "ignore", "ignore", "ipc"],
      env: {
        ...process.env,
        DATABASE_URL: databaseUrl(otherDb),
        TEST_DATABASE_NAME: otherDb,
        STORE_INSTANCE_ID: randomUUID(),
        JWT_SECRET: randomBytes(32).toString("hex"),
        JWT_REFRESH_SECRET: randomBytes(32).toString("hex"),
      },
    });
    const port = await new Promise<number>((resolve, reject) => {
      const timer = setTimeout(() => reject(Error("Second store startup timeout")), 90000);
      child!.once("message", (m: any) => {
        clearTimeout(timer);
        m.port ? resolve(m.port) : reject(Error("Second store failed"));
      });
    });
    const call = (endpoint: string) => request(`http://127.0.0.1:${port}`).get(endpoint);
    assert.equal((await call("/api/live/active").expect(200)).body.data, null);
    await call(`/api/live/${session.id}`).expect(404);
    await call("/api/live/sessions").set(auth()).expect(401);
    await request(`http://127.0.0.1:${port}`)
      .post(`/api/live/${session.id}/checkout`)
      .send({ presentationId: "a".repeat(24) })
      .expect(409);
    assert.equal(await second.liveSession.count(), 0);
    assert.equal(await second.order.count(), 0);
  } finally {
    if (child && child.exitCode === null)
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => {
          child!.kill("SIGKILL");
          reject(Error("Second store shutdown timeout"));
        }, 10000);
        child!.once("exit", (code) => {
          clearTimeout(timer);
          code === 0 ? resolve() : reject(Error("Second store outgoing network violation"));
        });
        child!.send("stop");
      });
    await second?.$disconnect();
    await dropDatabase(otherDb);
  }
});

test("MediaMTX configuration is private, deployment-owned and disabled until activated", async () => {
  const ordersBefore = await p.order.count();
  const stockBefore = (await p.productVariant.findUnique({ where: { id: a.variants[0].id } }))
    .stock;
  const active = (await request(app).get("/api/live/active")).body.data;
  if (active)
    await request(app)
      .post(`/api/live/sessions/${active.id}/action`)
      .set(auth(editor))
      .send({ action: "END", expectedRevision: active.revision })
      .expect(200);
  await request(app).get("/api/live/video").expect(401);
  await request(app).get("/api/live/video").set(auth(reader)).expect(403);
  const config = (await request(app).get("/api/live/video").set(auth(editor)).expect(200)).body
    .data;
  assert.equal(config.mediamtxAvailable, false);
  const media = {
    title: "Live vidéo privé",
    productIds: [a.id],
    videoId: "",
    videoProvider: "MEDIAMTX",
  };
  await request(app).post("/api/live/sessions").set(auth(editor)).send(media).expect(409);
  process.env.IMAD_LIVE_MEDIAMTX_ENABLED = "true";
  process.env.IMAD_LIVE_MEDIAMTX_PATH = "../another-store?token=secret";
  await request(app).post("/api/live/sessions").set(auth(editor)).send(media).expect(409);
  process.env.IMAD_LIVE_MEDIAMTX_PATH = "fixture-store";
  try {
    const ready = (await request(app).get("/api/live/video").set(auth(editor)).expect(200)).body
      .data;
    assert.deepEqual(ready, {
      mediamtxAvailable: true,
      playerUrl: "/media-live/webrtc/fixture-store",
      whipUrl: "/media-live/webrtc/fixture-store/whip",
    });
    await request(app)
      .post("/api/live/sessions")
      .set(auth(editor))
      .send({ ...media, videoId: "abc123XYZ_0" })
      .expect(400);
    await request(app)
      .post("/api/live/sessions")
      .set(auth(editor))
      .send({ ...media, playerUrl: "https://evil.invalid" })
      .expect(400);
    const created = (
      await request(app).post("/api/live/sessions").set(auth(editor)).send(media).expect(201)
    ).body.data;
    const started = (
      await request(app)
        .post(`/api/live/sessions/${created.id}/action`)
        .set(auth(editor))
        .send({ action: "START", expectedRevision: created.revision })
        .expect(200)
    ).body.data;
    const viewed = (await request(app).get("/api/live/active").expect(200)).body.data;
    assert.equal(viewed.videoProvider, "MEDIAMTX");
    assert.equal(viewed.mediaPlayerUrl, "/media-live/webrtc/fixture-store");
    assert.equal(viewed.videoId, null);
    assert.equal(viewed.whipUrl, undefined);
    assert.equal(viewed.videoViewers, null);
    assert.equal(viewed.videoSignal, null);
    let calls = 0;
    const peer = {
      path: "fixture-store",
      state: "read",
      peerConnectionEstablished: true,
      outboundRTPPackets: 50,
      remoteAddr: "hidden-remote",
    };
    const peers = [
      { ...peer, state: "publish", outboundRTPPackets: 0 },
      ...Array(150).fill(peer),
      { ...peer, path: "different-shop" },
      { ...peer, peerConnectionEstablished: false },
      { ...peer, outboundRTPPackets: 0 },
    ];
    const denyExternal = globalThis.fetch;
    try {
      process.env.IMAD_LIVE_MEDIAMTX_API_PORT = "29971";
      globalThis.fetch = (async (url, options) => {
        if (url === "http://127.0.0.1:29972/readers")
          return Response.json({ path: "fixture-store", readers: 7 });
        if (url !== "http://127.0.0.1:29971/v3/webrtcsessions/list?itemsPerPage=1000")
          return denyExternal(url, options);
        calls++;
        return Response.json({ itemCount: peers.length, items: peers });
      }) as typeof fetch;
      const [activeData, byId, adminData] = await Promise.all([
        request(app).get("/api/live/active").expect(200),
        request(app)
          .get("/api/live/" + created.id)
          .expect(200),
        request(app).get("/api/live/sessions").set(auth(editor)).expect(200),
      ]);
      for (const row of [
        activeData.body.data,
        byId.body.data,
        adminData.body.data.find((x: any) => x.id === created.id),
      ]) {
        assert.equal(row.videoViewers, 150);
        assert.equal(row.videoSignal, true);
        assert.doesNotMatch(
          JSON.stringify(row),
          /hidden-remote|outboundRTPPackets|127[.]0[.]0[.]1/,
        );
      }
      assert.equal(calls, 1);
      assert.equal(activeData.body.data.videoSignal, true);
      assert.equal(byId.body.data.videoSignal, true);
      assert.equal(activeData.body.data.adaptive, false);
      process.env.IMAD_LIVE_HLS_PORT = "29972";
      const withHls = await request(app).get("/api/live/active").expect(200);
      assert.equal(withHls.body.data.videoViewers, 157);
      assert.equal(withHls.body.data.adaptive, true);
      assert.equal(withHls.body.data.videoSignal, true);
      // Change the cache key, leaving only an unrelated store publishing.
      delete process.env.IMAD_LIVE_HLS_PORT;
      peers[0] = { ...peers[0], path: "other-store" };
      const offline = (await request(app).get("/api/live/active").expect(200)).body.data;
      assert.equal(offline.videoSignal, false);
      assert.equal(offline.videoViewers, 0);
      assert.doesNotMatch(JSON.stringify(withHls.body), /29972|127[.]0[.]0[.]1/);
    } finally {
      delete process.env.IMAD_LIVE_HLS_PORT;
      delete process.env.IMAD_LIVE_MEDIAMTX_API_PORT;
      globalThis.fetch = denyExternal;
    }
    await request(app)
      .post(`/api/live/sessions/${created.id}/action`)
      .set(auth(editor))
      .send({ action: "END", expectedRevision: started.revision })
      .expect(200);
    assert.equal(
      (await request(app).get(`/api/live/${created.id}`).expect(200)).body.data.mediaPlayerUrl,
      null,
    );
    assert.equal(await p.order.count(), ordersBefore);
    assert.equal(
      (await p.productVariant.findUnique({ where: { id: a.variants[0].id } })).stock,
      stockBefore,
    );
  } finally {
    delete process.env.IMAD_LIVE_MEDIAMTX_ENABLED;
    delete process.env.IMAD_LIVE_MEDIAMTX_PATH;
  }
});

test("Video keys require administrator, password and fresh MFA; secret never reaches public data", async () => {
  const net = await import("node:net");
  const bcrypt = (await import("bcryptjs")).default;
  const { sealMfaSecret, generateMfaSecret, mfaTotp, recoveryHash } =
    await import("../backend/src/lib/admin-mfa");
  const dir = await mkdtemp("/tmp/imad-live-key-");
  const socket = join(dir, "broker.sock");
  const oldRevision = "1".repeat(64),
    newRevision = "2".repeat(64);
  const fakeToken = "fixture-store:" + "a".repeat(64);
  let calls: any[] = [];
  let revokeDuringRead = false;
  const server = net.createServer((client) => {
    let buffer = "";
    client.on("data", async (chunk) => {
      buffer += chunk.toString();
      if (!buffer.includes("\n")) return;
      const body = JSON.parse(buffer);
      calls.push(body);
      assert.equal(body.currentPassword, undefined);
      assert.equal(body.code, undefined);
      const data =
        body.action === "reveal"
          ? { revision: oldRevision, rotatedAt: null, token: fakeToken }
          : {
              revision: body.action === "rotate" ? newRevision : oldRevision,
              rotatedAt: body.action === "rotate" ? new Date().toISOString() : null,
            };
      if (revokeDuringRead)
        await p.user.update({ where: { id: owner.id }, data: { authVersion: { increment: 1 } } });
      client.end(JSON.stringify({ ok: true, data }) + "\n");
    });
  });
  await new Promise<void>((resolve) => server.listen(socket, resolve));
  process.env.IMAD_LIVE_MEDIAMTX_ENABLED = "true";
  process.env.IMAD_LIVE_MEDIAMTX_PATH = "fixture-store";
  process.env.IMAD_LIVE_KEY_SOCKET = socket;
  const hash = owner.passwordHash;
  await p.user.update({
    where: { id: owner.id },
    data: { passwordHash: await bcrypt.hash("fixture-private-password", 4) },
  });
  const before = await p.order.count(),
    stock = await p.productVariant.aggregate({ _sum: { stock: true } });
  try {
    await request(app).get("/api/live/video/key").expect(401);
    await request(app).post("/api/live/video/key/reveal").set(auth(editor)).send({}).expect(403);
    await request(app).post("/api/live/video/key/rotate").set(auth(reader)).send({}).expect(403);
    assert.equal(calls.length, 0);
    const status = (await request(app).get("/api/live/video/key").set(auth(owner)).expect(200)).body
      .data;
    assert.equal(status.configured, true);
    assert.equal(status.token, undefined);
    const input = { currentPassword: "fixture-private-password", expectedRevision: oldRevision };
    await request(app)
      .post("/api/live/video/key/reveal")
      .set(auth(owner))
      .send({ ...input, currentPassword: "wrong" })
      .expect(400);
    await request(app)
      .post("/api/live/video/key/rotate")
      .set(auth(owner))
      .send({ ...input, operationId: randomUUID(), confirm: false })
      .expect(400);
    await request(app)
      .post("/api/live/video/key/reveal")
      .set(auth(owner))
      .send({ ...input, path: "other-store" })
      .expect(400);
    const secret = generateMfaSecret(),
      recovery = ["ABCD-1234-EFGH-5678", "IJKL-1234-MNOP-5678", "QRST-1234-UVWX-5678"];
    await p.adminMfa.create({
      data: {
        userId: owner.id,
        secretCiphertext: sealMfaSecret(owner.id, secret),
        enabledAt: new Date(),
        recoveryHashes: recovery.map((c) => recoveryHash(owner.id, c)),
      },
    });
    await request(app).post("/api/live/video/key/reveal").set(auth(owner)).send(input).expect(400);
    await request(app)
      .post("/api/live/video/key/reveal")
      .set(auth(owner))
      .send({ ...input, code: "not-a-valid-factor" })
      .expect(400);
    const code = mfaTotp(secret).generate();
    const result = await request(app)
      .post("/api/live/video/key/reveal")
      .set(auth(owner))
      .send({ ...input, code })
      .expect(200);
    assert.equal(result.body.data.token, fakeToken);
    assert.match(result.headers["cache-control"], /no-store/);
    const count = calls.length;
    await request(app)
      .post("/api/live/video/key/reveal")
      .set(auth(owner))
      .send({ ...input, code })
      .expect(400);
    assert.equal(calls.length, count, "replayed MFA never reaches privileged helper");
    const rotated = await request(app)
      .post("/api/live/video/key/rotate")
      .set(auth(owner))
      .send({ ...input, code: recovery[0], operationId: randomUUID(), confirm: true })
      .expect(200);
    assert.equal(rotated.body.data.revision, newRevision);
    assert.equal(rotated.body.data.token, undefined);
    const publicData = (await request(app).get("/api/live/active")).body;
    assert.doesNotMatch(JSON.stringify(publicData), new RegExp(fakeToken));
    assert.equal(await p.order.count(), before);
    assert.deepEqual(await p.productVariant.aggregate({ _sum: { stock: true } }), stock);
    const events = await p.accessEvent.findMany({
      where: { actorId: owner.id, action: { startsWith: "LIVE_VIDEO_KEY_" } },
    });
    assert.ok(events.some((e: any) => e.action === "LIVE_VIDEO_KEY_REVEALED"));
    assert.ok(events.some((e: any) => e.action === "LIVE_VIDEO_KEY_ROTATED"));
    assert.doesNotMatch(JSON.stringify(events), new RegExp(fakeToken));
    revokeDuringRead = true;
    const revoked = await request(app)
      .post("/api/live/video/key/reveal")
      .set(auth(owner))
      .send({ ...input, code: recovery[1] })
      .expect(401);
    assert.doesNotMatch(JSON.stringify(revoked.body), new RegExp(fakeToken));
  } finally {
    await p.adminMfa.deleteMany({ where: { userId: owner.id } });
    await p.user.update({
      where: { id: owner.id },
      data: { passwordHash: hash, authVersion: owner.authVersion },
    });
    delete process.env.IMAD_LIVE_KEY_SOCKET;
    delete process.env.IMAD_LIVE_MEDIAMTX_ENABLED;
    delete process.env.IMAD_LIVE_MEDIAMTX_PATH;
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
    await rm(dir, { recursive: true, force: true });
  }
});
