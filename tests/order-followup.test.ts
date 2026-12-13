import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import request from "supertest";
import jwt from "jsonwebtoken";
const { databaseUrl, createDatabase, dropDatabase } = require("../scripts/test-postgres.cjs");
const db = "imad_ci_" + randomBytes(8).toString("hex");
process.env.DATABASE_URL = databaseUrl(db);
process.env.DESKCOMM_OUTBOX_WORKER_ENABLED = "false";
process.env.IMAD_AUTH_MAIL_WORKER_DISABLED = "true";
let p: any, app: any, owner: any, reader: any, catalogue: any;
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
});
after(async () => {
  await p?.$disconnect();
  await dropDatabase(db);
});
const body = {
  revision: 0,
  assigneeId: null,
  remindAt: null,
  outcome: "NO_ANSWER",
  note: "Rappel fictif",
};
const list = (user: any, query = "") =>
  request(app)
    .get("/api/orders/worklist" + query)
    .set(headers(user));
const path = (id: string) => "/api/orders/" + id + "/follow-up";
const post = (id: string, data: any, user = owner) =>
  request(app).post(path(id)).set(headers(user)).send(data);
test("Worklist permissions, valid recipients, dates, notes and private history", async () => {
  const { id } = await p.order.create({ data: order });
  await request(app).get("/api/orders/worklist").expect(401);
  await list(catalogue).expect(403);
  await post(id, body, reader).expect(403);
  await post(id, { ...body, assigneeId: reader.id }).expect(400);
  await post(id, { ...body, outcome: "CALLBACK" }).expect(400);
  await post(id, { ...body, remindAt: new Date(1).toISOString() }).expect(400);
  await post(id, { ...body, note: "a".repeat(501) }).expect(400);
  await post(id, {
    ...body,
    outcome: "WRONG_NUMBER",
    remindAt: new Date(Date.now() + 86400000).toISOString(),
  }).expect(400);
  await post(id, body).expect(201);
  const read = await request(app).get(path(id)).set(headers(reader)).expect(200);
  assert.equal(read.body.data.history[0].note, body.note);
  assert.deepEqual(read.body.data.team, []);
  await request(app).get(path(id)).expect(401);
  const publicOrder = await request(app).get("/api/orders/" + id);
  assert.ok(!publicOrder.text.includes(body.note));
});
test("Concurrent staff edits append once, latest state drives counts and closed orders leave the queue", async () => {
  const staff = await p.user.create({
    data: {
      firstName: "A",
      lastName: "Test",
      email: "staff@example.invalid",
      role: "STAFF",
      passwordHash: "no-login",
      permissions: ["orders.read", "orders.write"],
    },
  });
  const original = await p.order.create({ data: order });
  const id = original.id;
  const input = {
    ...body,
    assigneeId: staff.id,
    outcome: "CALLBACK",
    remindAt: new Date(Date.now() + 3600000).toISOString(),
  };
  const results = await Promise.all([post(id, input), post(id, input, staff)]);
  assert.deepEqual(results.map((x) => x.status).sort(), [201, 409]);
  assert.equal(await p.orderFollowUp.count({ where: { orderId: id } }), 1);
  let view = (await list(staff, "?mine=1&queue=LATER").expect(200)).body.data;
  assert.equal(view.rows[0].id, id);
  assert.equal(view.counts.LATER, 1);
  assert.equal((await list(owner, "?mine=1")).body.data.counts.LATER, 0);
  // Advance the synthetic reminder in the disposable database.
  await p.orderFollowUp.updateMany({
    where: { orderId: id },
    data: { remindAt: new Date(Date.now() - 1000) },
  });
  assert.equal((await list(owner)).body.data.rows[0].id, id);
  await post(id, { ...body, revision: 1, outcome: "WRONG_NUMBER" }, staff).expect(201);
  view = (await list(owner, "?queue=INVALID")).body.data;
  assert.equal(view.rows[0].id, id);
  assert.equal(view.counts.INVALID, 1);
  assert.deepEqual(await p.order.findUnique({ where: { id } }), original);
  assert.equal(await p.olivraisonShipment.count(), 0);
  const confirm = () =>
    request(app)
      .patch("/api/orders/" + id + "/status")
      .set(headers(owner))
      .send({ status: "CONFIRMED" })
      .expect(200);
  await Promise.all([confirm(), confirm()]);
  assert.equal(await p.orderEvent.count({ where: { orderId: id, type: "status_changed" } }), 1);
  const closed = await p.order.findUnique({ where: { id } });
  assert.equal(closed.paymentStatus, original.paymentStatus);
  assert.equal(closed.inventoryReserved, original.inventoryReserved);
  assert.equal(closed.status, "CONFIRMED");
  await post(id, { ...body, revision: 2 }).expect(409);
  assert.equal((await list(owner)).body.data.counts.INVALID, 0);
  const history = (await request(app).get(path(id)).set(headers(owner))).body.data;
  assert.equal(history.pending, false);
  assert.deepEqual(
    history.history.map((e: any) => e.revision),
    [2, 1],
  );
});
test("Full pending history is paged and excludes trash", async () => {
  await p.order.createMany({ data: Array.from({ length: 105 }, () => order) });
  const deleted = await p.order.create({ data: { ...order, deletedAt: new Date() } });
  const result = (await list(owner, "?page=999")).body.data;
  assert.equal(result.counts.READY, 106);
  assert.equal(result.pages, 18);
  assert.equal(result.rows.length, 4);
  await post(deleted.id, body).expect(404);
});
