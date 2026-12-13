import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID, createPrivateKey } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync, fork, type ChildProcess } from "node:child_process";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { TOTP } from "otpauth";
import { signSupportJwt, publicSupportKey, tokenDigest } from "../backend/src/lib/support-protocol";
const { databaseUrl, createDatabase, dropDatabase } = require("../scripts/test-postgres.cjs");
const { createOperatorProfile, loadOperatorProfile } = require("../scripts/operator-profile.cjs");
const names = Array.from({ length: 3 }, () => `imad_ci_${randomBytes(8).toString("hex")}`),
  roles = names.map((n) => n + "_app");
const pwd = "Fictitious-Operator-Password-2026",
  operatorOrigin = "https://operator.example.invalid",
  origins = ["https://store-a.example.invalid", "https://store-b.example.invalid"];
let folder: string,
  profile: any,
  privateKey: any,
  fingerprint: string,
  portalId: string,
  admin: PrismaClient,
  dbs: PrismaClient[] = [],
  runtime: PrismaClient[] = [],
  instances: any[] = [],
  sessions: any[] = [],
  snapshot: string;
const workers: ChildProcess[] = [];
let grant: any, delivery: any, link: any, requestCode: string, secondSession: any;
const schema = path.resolve("backend/prisma/schema.prisma");
const baseEnv = (index: number) => {
  const env = {
    ...process.env,
    NODE_ENV: "test",
    TEST_DATABASE_NAME: names[index],
    DATABASE_URL: runtimeUrl(index),
    JWT_SECRET: "a".repeat(63) + index,
    JWT_REFRESH_SECRET: "b".repeat(63) + index,
    DESKCOMM_ENCRYPTION_KEY: "c".repeat(63) + index,
    IMAD_AUTH_MAIL_WORKER_DISABLED: "true",
    DESKCOMM_OUTBOX_WORKER_ENABLED: "false",
    IMAD_TRUST_LOOPBACK_PROXY: "false",
    SITE_URL: origins[index] ?? operatorOrigin,
    CORS_ORIGIN: origins[index] ?? operatorOrigin,
    UPLOAD_DIR: path.join(folder, "uploads-" + index),
  };
  for (const k of Object.keys(env))
    if (
      /^(STORE_|CRM_|SMTP_|IMAD_CUTOUT_|DESKCOMM_STATUS_|AI_MEDIA_BUYER_|GOOGLE_|TELEGRAM_BOT_|STRIPE_|OPERATOR_|IMAD_OPERATOR_MODE|IMAD_SUPPORT_POLICY_FILE)/.test(
        k,
      )
    )
      delete (env as any)[k];
  return env;
};
const rolePassword = randomBytes(20).toString("hex");
function runtimeUrl(i: number) {
  const u = new URL(databaseUrl(names[i]));
  u.username = roles[i];
  u.password = rolePassword;
  return u.toString();
}
async function call(i: number, url: string, body?: any, session?: any, extra: any = {}) {
  const headers: any = {
    "Content-Type": "application/json",
    Origin: i === 2 ? operatorOrigin : origins[i],
    "X-Imad-Admin-Session": "cookie",
    ...extra,
  };
  if (session) {
    headers.Cookie = session.cookies;
    headers["X-Imad-Admin-Identity"] = session.identity.id + ":" + session.identity.authVersion;
  }
  const r = await fetch("http://127.0.0.1:" + instances[i].port + url, {
    method: body === undefined ? "GET" : "POST",
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await r.text();
  let result: any;
  try {
    result = JSON.parse(text);
  } catch {
    result = { text };
  }
  return {
    status: r.status,
    body: result,
    cookies: r.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; "),
    headers: r.headers,
  };
}
function ok(r: any, status = 200) {
  assert.equal(r.status, status, JSON.stringify(r.body));
  return r.body.data;
}
async function login(i: number, email: string, code?: string) {
  const r = await call(i, "/api/auth/login", { email, password: pwd, ...(code ? { code } : {}) });
  const data = ok(r);
  return { cookies: r.cookies, identity: data.identity, ...data };
}
async function enroll(i: number, email: string) {
  let session = await login(i, email);
  const s = ok(await call(i, "/api/auth/mfa/setup", { currentPassword: pwd }, session));
  ok(
    await call(
      i,
      "/api/auth/mfa/confirm",
      {
        currentPassword: pwd,
        setupId: s.setupId,
        code: new TOTP({ secret: s.secret, algorithm: "SHA1", digits: 6, period: 30 }).generate(),
        recoverySaved: true,
      },
      session,
    ),
  );
  session = await login(i, email, s.recoveryCodes[0]);
  return { ...session, recovery: s.recoveryCodes };
}
async function start(i: number, extra: any = {}) {
  const child = fork(path.resolve("tests/fixtures/support-process.ts"), [], {
    execArgv: ["--import", "tsx"],
    env: { ...baseEnv(i), ...extra },
    stdio: ["ignore", "pipe", "pipe", "ipc"],
  });
  workers.push(child);
  return new Promise<any>((resolve, reject) => {
    const timer = setTimeout(() => {
      child.kill();
      reject(Error("Fixture timeout"));
    }, 60000);
    child.once("message", (m: any) => {
      clearTimeout(timer);
      if (m.error) reject(Error(m.error));
      else resolve(m);
    });
    child.once("exit", (code) => {
      clearTimeout(timer);
      if (code) reject(Error("Fixture exited " + code));
    });
  });
}
async function commerce() {
  return JSON.stringify(
    await Promise.all(
      dbs.slice(0, 2).map(async (db) => ({
        orders: await db.order.findMany(),
        stock: await db.productVariant.findMany(),
        parcels: await db.olivraisonShipment.findMany(),
        outbox: await db.deskcommOutbox.findMany(),
      })),
    ),
  );
}
async function readProof(i = 0, changes: any = {}, jti = randomUUID(), opaque = delivery.token) {
  const payload = {
    purpose: "support-access-v1",
    grantId: grant.id,
    storeId: grant.storeId,
    operatorId: sessions[2].identity.id,
    resource: "orders",
    jti,
    ...changes,
  };
  const proof = signSupportJwt(payload, privateKey, fingerprint, origins[i], portalId, 45);
  return call(i, `/api/support/access/${grant.id}/${payload.resource}`, undefined, undefined, {
    Authorization: "Bearer " + opaque,
    "X-Operator-Proof": proof,
  });
}
before(async () => {
  folder = mkdtempSync(path.join(tmpdir(), "imad-support-"));
  const dir = path.join(folder, "profile");
  createOperatorProfile({ name: "Fixture operator", origin: operatorOrigin, output: dir });
  const file = path.join(dir, "operator.env"),
    source = readFileSync(file, "utf8")
      .replace(
        /OPERATOR_DATABASE_URL=.*\n/,
        "OPERATOR_DATABASE_URL=" + JSON.stringify(runtimeUrl(2)) + "\n",
      )
      .replace(
        'OPERATOR_ALLOWED_STORE_ORIGINS=""',
        "OPERATOR_ALLOWED_STORE_ORIGINS=" + JSON.stringify(origins.join(",")),
      );
  writeFileSync(file, source, { mode: 0o600 });
  profile = loadOperatorProfile(file);
  portalId = profile.vars.OPERATOR_INSTANCE_ID;
  privateKey = createPrivateKey(readFileSync(profile.vars.OPERATOR_SIGNING_KEY_FILE));
  fingerprint = publicSupportKey(
    JSON.parse(readFileSync(path.join(dir, "merchant-support-policy.json"), "utf8")).publicKey,
  ).fingerprint;
  const url = new URL(databaseUrl(names[0]));
  url.pathname = "/postgres";
  admin = new PrismaClient({ datasources: { db: { url: url.toString() } } });
  for (let i = 0; i < 3; i++) {
    await createDatabase(names[i]);
    dbs.push(new PrismaClient({ datasources: { db: { url: databaseUrl(names[i]) } } }));
    await admin.$executeRawUnsafe(`CREATE ROLE "${roles[i]}" LOGIN PASSWORD '${rolePassword}'`);
    const pg = new URL(databaseUrl(names[i]));
    const result = spawnSync(
      process.env.IMAD_TEST_PSQL ?? "psql",
      [
        "-X",
        "-h",
        pg.hostname,
        "-p",
        pg.port || "5432",
        "-U",
        decodeURIComponent(pg.username),
        "-d",
        names[i],
        "-v",
        "app_role=" + roles[i],
        "-f",
        i === 2 ? "scripts/operator-runtime-permissions.sql" : "scripts/runtime-permissions.sql",
      ],
      { encoding: "utf8", env: { ...process.env, PGPASSWORD: decodeURIComponent(pg.password) } },
    );
    assert.equal(result.status, 0, result.stderr);
    runtime.push(new PrismaClient({ datasources: { db: { url: runtimeUrl(i) } } }));
  }
  const boot = spawnSync(
    process.execPath,
    ["--import", "tsx", "backend/scripts/provision-operator-admin.ts"],
    {
      encoding: "utf8",
      env: {
        ...baseEnv(2),
        ...profile.env,
        NODE_ENV: "test",
        BOOTSTRAP_ADMIN_EMAIL: "operator@example.invalid",
        BOOTSTRAP_ADMIN_PASSWORD: pwd,
      },
    },
  );
  assert.equal(boot.status, 0, boot.stderr);
  function installExtension(i: number, hosting = false) {
    const pg = new URL(databaseUrl(names[i]));
    return spawnSync(
      process.env.IMAD_TEST_PSQL ?? "psql",
      [
        "-Xq",
        "-h",
        pg.hostname,
        "-p",
        pg.port || "5432",
        "-U",
        decodeURIComponent(pg.username),
        "-d",
        names[i],
        "-v",
        "app_role=" + roles[i],
        "-v",
        "agent_role=" + roles[2] + "_agent",
        "-f",
        hosting ? "ops/hostinger/registry.sql" : "scripts/operator-commercial.sql",
      ],
      { encoding: "utf8", env: { ...process.env, PGPASSWORD: decodeURIComponent(pg.password) } },
    );
  }
  assert.notEqual(installExtension(0).status, 0);
  const ext = installExtension(2);
  assert.equal(ext.status, 0, ext.stderr);
  assert.equal(installExtension(2).status, 0);
  {
    await admin.$executeRawUnsafe(`CREATE ROLE "${roles[2]}_agent" NOLOGIN`);
    roles.push(roles[2] + "_agent");
    assert.notEqual(installExtension(0, true).status, 0);
    const host = installExtension(2, true);
    assert.equal(host.status, 0, host.stderr);
    assert.equal(installExtension(2, true).status, 0);
    await assert.rejects(
      runtime[2].$executeRawUnsafe("UPDATE operator_hosting SET state='online' WHERE false"),
    );
  }
  for (let i = 0; i < 2; i++) {
    await dbs[i].user.create({
      data: {
        email: "admin" + i + "@example.invalid",
        firstName: "Fixture",
        lastName: "Merchant",
        role: "ADMIN",
        passwordHash: await bcrypt.hash(pwd, 10),
      },
    });
    await dbs[i].order.create({
      data: {
        customerName: "FICTITIOUS " + i,
        customerPhone: "+212600000000",
        city: "Fictitious",
        totalAmount: 120,
        shippingCost: 0,
        paymentMethod: "COD",
        paymentStatus: "PENDING",
        status: "CONFIRMED",
        inventoryReserved: false,
      },
    });
    instances[i] = await start(i, {
      IMAD_SUPPORT_POLICY_FILE: path.join(dir, "merchant-support-policy.json"),
    });
  }
  instances[2] = await start(2, {
    ...profile.env,
    NODE_ENV: "test",
    TEST_SUPPORT_KIND: "operator",
    TEST_SUPPORT_TARGETS: JSON.stringify(
      Object.fromEntries(origins.map((origin, i) => [origin, instances[i].port])),
    ),
  });
  snapshot = await commerce();
  for (let i = 0; i < 3; i++)
    sessions[i] = await enroll(
      i,
      i === 2 ? "operator@example.invalid" : "admin" + i + "@example.invalid",
    );
});
after(async () => {
  try {
    if (snapshot) assert.equal(await commerce(), snapshot, "Support must never alter commerce");
  } finally {
    await Promise.all(
      workers.map(
        (child) =>
          new Promise<void>((resolve) => {
            if (child.exitCode !== null) return resolve();
            child.once("exit", () => resolve());
            child.send("stop");
            setTimeout(() => {
              if (child.exitCode === null) child.kill("SIGKILL");
            }, 3000).unref();
          }),
      ),
    );
    await Promise.all([...dbs, ...runtime].map((db) => db.$disconnect()));
    for (const name of names) await dropDatabase(name);
    if (admin) {
      for (const role of roles) await admin.$executeRawUnsafe(`DROP ROLE IF EXISTS "${role}"`);
      await admin.$disconnect();
    }
    if (folder) rmSync(folder, { recursive: true, force: true });
  }
});
test("Separate installation, no public enrollment or merchant APIs on operator, cookie and MFA required", async () => {
  assert.equal(await dbs[2].operatorInstallation.count(), 1);
  assert.equal(await dbs[2].storeInstallation.count(), 0);
  assert.equal(await dbs[2].order.count(), 0);
  for (const url of ["/api/orders", "/api/products", "/api/payments", "/api/auth/register"])
    assert.equal((await call(2, url, {}, sessions[2])).status, 404);
  assert.equal((await call(2, "/api/operator/context")).status, 401);
  assert.equal(
    (
      await call(2, "/api/operator/context", undefined, sessions[2], {
        Origin: "https://foreign.example.invalid",
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await call(2, "/api/operator/context", undefined, sessions[2], {
        Authorization: "Bearer pretend",
      })
    ).status,
    403,
  );
  const before = await dbs[2].adminMfa.findUniqueOrThrow({
    where: { userId: sessions[2].identity.id },
  });
  await dbs[2].adminMfa.update({
    where: { userId: before.userId },
    data: { enabledAt: null, secretCiphertext: null },
  });
  assert.equal((await call(2, "/api/operator/context", undefined, sessions[2])).status, 403);
  assert.equal((await call(2, "/api/operator/commercial", undefined, sessions[2])).status, 403);
  await dbs[2].adminMfa.update({
    where: { userId: before.userId },
    data: { enabledAt: before.enabledAt, secretCiphertext: before.secretCiphertext },
  });
  await assert.rejects(runtime[2].order.updateMany({ data: { status: "CANCELLED" } }));
  await assert.rejects(runtime[2].supportAudit.deleteMany());
});
test("Commercial pilot: two domains, shared contact, trial, duplicates, renewals and reversible pause", async () => {
  const root = "/api/operator/commercial",
    session = sessions[2];
  const list = async () => ok(await call(2, root, undefined, session));
  const post = (path: string, b: any) => call(2, root + path, b, session);
  const date = (offset: number) =>
    new Date(Date.parse(initial.today) + offset * 86400000).toISOString().slice(0, 10);
  assert.equal((await call(2, root)).status, 401);
  assert.equal((await call(0, root, undefined, sessions[0])).status, 404);
  assert.equal((await call(2, root, undefined, sessions[0])).status, 401);
  const initial = await list();
  assert.equal(initial.mrr, 0);
  const body = {
    name: "Safa",
    domain: "Safa.Example.invalid",
    owner: { name: "Lina Test", email: "lina@example.invalid", phone: "" },
    plan: "Pro",
    price: 29900,
    trial: false,
    due: date(6),
  };
  for (const invalid of [
    { price: -2 },
    { price: 2.3 },
    { due: date(0) },
    { domain: "a.test/path" },
    { domain: "operator.example.invalid" },
    { grant: true },
  ]) {
    assert.equal((await post("/shops", { ...body, ...invalid })).status, 400);
  }
  const [one, two] = await Promise.all([post("/shops", body), post("/shops", body)]);
  assert.deepEqual([one.status, two.status].sort(), [201, 409]);
  const first = (await list()).shops[0],
    key = "/shops/" + first.id;
  assert.equal(
    (await post("/shops", { ...body, owner: { ...body.owner, email: "second@example.invalid" } }))
      .status,
    409,
  );
  assert.equal((await list()).merchants.length, 1);
  assert.equal(
    (
      await post("/shops", {
        ...body,
        name: "Safa Maison",
        domain: "safa-maison.example.invalid",
        owner: first.merchant,
        trial: true,
        due: date(30),
      })
    ).status,
    201,
  );
  const group = await list();
  assert.deepEqual(
    [group.merchants.length, group.active, group.mrr, group.dueSoon],
    [1, 1, 29900, 1],
  );
  assert.equal(
    (
      await post("/merchants/" + first.merchant, {
        ...body.owner,
        name: "Lina Mansouri",
        revision: 1,
      })
    ).status,
    200,
  );
  assert.equal((await post(key, { action: "suspend", note: "", revision: 1 })).status, 400);
  const pilot = process.env.IMAD_PILOT_SCREENSHOTS
    ? await require("./fixtures/commercial-install.cjs")({ folder, list, admin })
    : null;
  try {
    if (pilot) {
      await pilot.sync();
      await pilot.sync();
      assert.equal(pilot.entries.size, 2);
      assert.notEqual(
        pilot.entries.get(first.id).instance,
        pilot.entries.get(group.shops[1].id).instance,
      );
      assert.equal(await pilot.read(first.id), "Safa");
    }
    const pause = { action: "suspend", revision: 1, note: "Pause demandée" };
    assert.equal((await post(key, pause)).status, 200);
    if (pilot) {
      assert.equal(await pilot.read(first.id), null);
      assert.equal(await pilot.read(group.shops[1].id), "Safa Maison");
    }
    assert.equal((await post(key, pause)).status, 409);
    assert.equal((await list()).mrr, 0);
    assert.equal(
      (
        await post(key, {
          action: "renew",
          revision: 2,
          price: 49900,
          plan: "Business",
          due: date(36),
        })
      ).status,
      200,
    );
    assert.equal((await list()).mrr, 0);
    assert.equal(
      (await post(key, { action: "resume", revision: 3, note: "Reprise demandée" })).status,
      200,
    );
    assert.equal((await list()).mrr, 49900);
    if (pilot) {
      assert.equal(await pilot.read(first.id), "Safa");
      console.log(
        "PASS two fresh standalone stores, duplicate sync, isolated pause and resumption",
      );
    }
  } finally {
    await pilot?.close();
  }
  assert.equal((await list()).merchants[0].name, "Lina Mansouri");
  const trial = group.shops[1];
  await dbs[2]
    .$executeRaw`UPDATE operator_businesses SET due=${initial.today}::date WHERE id=${trial.id}::uuid`;
  assert.equal((await list()).shops.find((s: any) => s.id === trial.id).status, "expired");
  assert.equal(
    (
      await post("/shops/" + trial.id, {
        action: "renew",
        revision: 1,
        price: 14900,
        plan: "Starter",
        due: date(31),
      })
    ).status,
    200,
  );
  assert.equal((await list()).mrr, 64800);
  const events = ok(await call(2, root + key + "/history", undefined, session));
  assert.deepEqual(
    events.map((e: any) => e.action),
    ["resume", "renew", "suspend", "contact", "create"],
  );
  await assert.rejects(runtime[2].$executeRaw`DELETE FROM operator_business_events WHERE false`);
  assert.equal(await dbs[2].operatorLink.count(), 0);
  assert.equal(await commerce(), snapshot);
});

if (process.env.IMAD_PILOT_SCREENSHOTS)
  test("Local commercial interface with real cookie sessions and isolated operator database", async () => {
    const root = "/api/operator/commercial",
      session = sessions[2];
    const list = async () => ok(await call(2, root, undefined, session));
    const { today } = await list();
    const seed = [
      ["Atelier Jasmin", "Salma Amrani", "Pro", 299, 2, false, false],
      ["Maison Naya", "Lina Alaoui", "Business", 499, 4, false, false],
      ["Nour Studio", "Imane Rami", "Starter", 149, 6, true, false],
      ["Zellige", "Omar Idrissi", "Starter", 149, 11, false, false],
      ["Lune de Tanger", "Yasmine Fassi", "Pro", 299, 15, false, false],
      ["Fil & Lin", "Nada Lahlou", "Pro", 299, 18, true, false],
      ["Dar Alma", "Ali Naciri", "Starter", 149, 20, false, true],
    ] as const;
    for (const [name, person, plan, price, days, trial, pause] of seed) {
      const slug = name.toLowerCase().replace(/[^a-z]+/g, "-");
      const s = ok(
        await call(
          2,
          root + "/shops",
          {
            name,
            domain: slug + ".example.invalid",
            owner: { name: person, email: slug + "@example.invalid", phone: "" },
            plan,
            price: price * 100,
            trial,
            due: new Date(Date.parse(today) + days * 86400000).toISOString().slice(0, 10),
          },
          session,
        ),
        201,
      );
      if (pause)
        ok(
          await call(
            2,
            root + "/shops/" + s.id,
            { action: "suspend", revision: 1, note: "Congé du marchand" },
            session,
          ),
        );
    }
    // Synthetic status samples for responsive rendering. Actual HTTPS is checked on the isolated VPS.
    await dbs[2]
      .$executeRawUnsafe(`INSERT INTO operator_hosting(domain,shop,revision,state,checked,expires)
      SELECT domain,id,revision,CASE WHEN suspended THEN 'blocked' ELSE 'online' END,
      CASE WHEN name='Nour Studio' THEN now()-interval '5 minutes' ELSE now() END, CURRENT_DATE+2
      FROM operator_businesses WHERE name IN ('Atelier Jasmin','Dar Alma','Nour Studio')`);
    await dbs[2].$executeRawUnsafe(
      "INSERT INTO operator_hosting(domain) VALUES ('atelier.imad-pilot.test')",
    );
    const display = await list();
    assert.deepEqual(display.availableDomains, ["atelier.imad-pilot.test"]);
    assert.deepEqual(
      display.shops
        .map((s: any) => s.hosting?.state)
        .filter(Boolean)
        .sort(),
      ["blocked", "online", "stale"],
    );
    const out = process.env.IMAD_PILOT_SCREENSHOTS!;
    writeFileSync(path.join(out, "sample.json"), JSON.stringify(await list()));
    await require("./fixtures/commercial-journey.cjs")({
      port: instances[2].port,
      session,
      out,
      origin: operatorOrigin,
    });
    assert.equal(await commerce(), snapshot);
  });

test("DATA operations bind the operator, shop and first owner", async () => {
  const pg = new URL(databaseUrl(names[2]));
  for (const file of ["policy", "operations"]) {
    const statement = readFileSync("ops/hostinger/service/" + file + ".sql", "utf8")
      .replaceAll("imad_operator_owner", decodeURIComponent(pg.username))
      .replaceAll("'imad_operator'", "'" + names[2] + "'")
      .replaceAll("imad_operator_app", roles[2])
      .replaceAll("imb_agent", roles[2] + "_agent");
    const p = spawnSync(
      process.env.IMAD_TEST_PSQL || "psql",
      [
        "-Xq",
        "-h",
        pg.hostname,
        "-p",
        pg.port || "5432",
        "-U",
        decodeURIComponent(pg.username),
        "-d",
        names[2],
        "-v",
        "app_role=" + roles[2],
        "-v",
        "agent_role=" + roles[2] + "_agent",
      ],
      {
        input: statement,
        encoding: "utf8",
        env: { ...process.env, PGPASSWORD: decodeURIComponent(pg.password) },
      },
    );
    assert.equal(p.status, 0, p.stderr);
  }
  const db = dbs[2],
    session = sessions[2],
    root = "/api/operator/commercial/shops";
  async function add(slug: string) {
    const email = slug + "@example.invalid";
    const { id } = ok(
      await call(
        2,
        root,
        {
          name: slug,
          domain: slug + ".boutiques.imadmode.com",
          owner: { name: "Test Local", email, phone: "" },
          plan: "Pro",
          price: 100,
          trial: true,
          due: new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
        },
        session,
      ),
      201,
    );
    await db.$executeRaw`UPDATE operator_hosting SET state='online',revision=1,checked=now() WHERE shop=${id}::uuid`;
    return root + "/" + id + "/operations";
  }
  const pilot = await add("atelier-pilote"),
    merchant = await add("magasin-exemple");
  const base = { revision: 1, ownerRevision: 1 },
    request = { ...base, kind: "backup" };
  assert.equal((await call(2, pilot)).status, 401);
  assert.equal((await call(2, pilot, request, session)).status, 409);
  await db.$executeRaw`UPDATE imb_connector SET seen=now()`;
  const issue = {
    ...base,
    kind: "issue",
    email: "magasin-exemple@example.invalid",
    password: pwd,
    digest: "a".repeat(64),
  };
  const post = async (path: string, body: any) => call(2, path, body, session);
  assert.equal((await post(pilot, issue)).status, 403);
  assert.equal((await post(merchant, { ...issue, password: "wrong" })).status, 403);
  assert.equal((await post(merchant, { ...issue, email: "other@example.invalid" })).status, 409);
  assert.equal((await post(merchant, { ...base, kind: "test" })).status, 403);
  const { id } = ok(await post(pilot, request), 202);
  assert.equal((await post(pilot, request)).status, 409);
  assert.equal((await db.$queryRaw<any[]>`SELECT id FROM imb_authorized`)[0].id, id);
  await db.$executeRaw`UPDATE imb_tasks SET state='done',archive='20261213T194040Z-badcfed0.tar.age',bytes=4440100,finished=now() WHERE id=${id}::uuid`;
  assert.equal((await post(merchant, { ...base, kind: "verify", source: id })).status, 404);
  ok(await post(merchant, issue), 202);
  const response = ok(await call(2, merchant, undefined, session));
  assert.equal(JSON.stringify(response).includes(issue.digest), false);
  await assert.rejects(runtime[2].$queryRawUnsafe("SELECT digest FROM imb_tasks"));
  await assert.rejects(runtime[2].$executeRawUnsafe("UPDATE imb_tasks SET state='done'"));
  await db.$executeRaw`UPDATE operator_merchants SET revision=2 WHERE email='magasin-exemple@example.invalid'`;
  assert.equal((await db.$queryRaw<any[]>`SELECT id FROM imb_authorized`).length, 0);
  await db.$executeRaw`UPDATE imb_tasks SET state='expired',digest=null WHERE state='pending'`;
  if (process.env.IMAD_PILOT_SCREENSHOTS)
    await require("./fixtures/operations-journey.cjs")({
      pwd,
      port: instances[2].port,
      session,
      origin: operatorOrigin,
      out: process.env.IMAD_PILOT_SCREENSHOTS,
      db,
    });
});

test("Merchant inspects the trusted signed identity; grants need explicit reason, scopes, password and unused MFA", async () => {
  const pending = ok(
    await call(
      2,
      "/api/operator/requests",
      { label: "Boutique A", origin: origins[0] },
      sessions[2],
    ),
    201,
  );
  link = pending.link;
  requestCode = pending.requestCode;
  assert.equal(
    ok(await call(0, "/api/support/preview", { requestCode }, sessions[0])).request.operatorEmail,
    "operator@example.invalid",
  );
  assert.equal((await call(1, "/api/support/preview", { requestCode }, sessions[1])).status, 403);
  const body = {
    requestCode,
    reason: "Diagnostic fictif du catalogue",
    scopes: ["orders"],
    durationMinutes: 30,
    currentPassword: pwd,
    code: sessions[0].recovery[1],
    confirmed: true,
  };
  for (const change of [
    { confirmed: false },
    { reason: "tiny" },
    { scopes: [] },
    { scopes: ["payments"] },
    { durationMinutes: 120 },
    { currentPassword: "wrong" },
    { code: "invalid" },
  ])
    assert.equal(
      (await call(0, "/api/support/grants", { ...body, ...change }, sessions[0])).status,
      400,
    );
  assert.equal(
    (await dbs[0].adminMfa.findUniqueOrThrow({ where: { userId: sessions[0].identity.id } }))
      .failedAttempts,
    1,
  );
  const granted = ok(await call(0, "/api/support/grants", body, sessions[0]), 201);
  grant = granted.grant;
  delivery = JSON.parse(Buffer.from(granted.deliveryCode.slice(6), "base64url").toString());
  delivery.code = granted.deliveryCode;
  assert.equal(grant.operatorId, sessions[2].identity.id);
  assert.deepEqual(grant.scopes, ["orders"]);
  assert.equal(
    (await dbs[0].supportGrant.findUniqueOrThrow({ where: { id: grant.id } })).tokenHash,
    tokenDigest(delivery.token),
  );
  assert.equal((await call(0, "/api/support/grants", body, sessions[0])).status, 409);
  assert.equal(await dbs[0].supportGrant.count(), 1);
  const listed = ok(await call(0, "/api/support", undefined, sessions[0]));
  assert.doesNotMatch(JSON.stringify(listed), new RegExp(delivery.token));
  assert.equal(listed.grants[0].tokenHash, undefined);
});
test("Only nominated operator imports own grant; encrypted tokens are not returned or logged, imports cannot duplicate", async () => {
  ok(await call(2, "/api/operator/connect", { deliveryCode: delivery.code }, sessions[2]));
  assert.equal(
    (await call(2, "/api/operator/connect", { deliveryCode: delivery.code }, sessions[2])).status,
    409,
  );
  const stored = await dbs[2].operatorLink.findUniqueOrThrow({ where: { id: link.id } });
  assert.ok(stored.tokenCiphertext);
  assert.ok(!stored.tokenCiphertext.includes(delivery.token));
  const listed = ok(await call(2, "/api/operator/stores", undefined, sessions[2]));
  assert.equal(listed.length, 1);
  assert.equal(listed[0].tokenCiphertext, undefined);
  assert.ok(Math.abs(Date.parse(listed[0].checkedAt) - Date.now()) < 10000);
  assert.ok(Number.isFinite(Date.parse(listed[0].requestExpiresAt)));
  assert.doesNotMatch(
    JSON.stringify(await dbs[2].supportAudit.findMany()),
    new RegExp(delivery.token),
  );
  const d = ok(
    await call(2, "/api/operator/stores/" + link.id + "/read", { resource: "orders" }, sessions[2]),
  );
  assert.equal(d.result.recent.length, 1);
  assert.equal(d.result.recent[0].status, "CONFIRMED");
  assert.doesNotMatch(JSON.stringify(d), /FICTITIOUS|customerPhone|totalAmount/);
  assert.equal(
    (
      await call(
        2,
        "/api/operator/stores/" + link.id + "/read",
        { resource: "catalogue" },
        sessions[2],
      )
    ).status,
    403,
  );
});
test("Cross-shop, wrong token, wrong actor, scope escalation and replay are denied", async () => {
  ok(await readProof());
  const jti = randomUUID();
  ok(await readProof(0, {}, jti));
  assert.equal((await readProof(0, {}, jti)).status, 409);
  for (const r of [
    await readProof(1),
    await readProof(0, { storeId: randomUUID() }),
    await readProof(0, { operatorId: "f".repeat(24) }),
    await readProof(0, { resource: "catalogue" }),
    await readProof(0, {}, randomUUID(), "c".repeat(64)),
  ])
    assert.equal(r.status, 403, JSON.stringify(r.body));
  assert.equal(
    (
      await call(0, "/api/orders", undefined, undefined, {
        Authorization: "Bearer " + delivery.token,
      })
    ).status,
    401,
  );
  await assert.rejects(
    runtime[0].supportGrant.update({
      where: { id: grant.id },
      data: { scopes: ["catalogue", "orders"] },
    }),
  );
  await assert.rejects(
    dbs[0].supportGrant.update({
      where: { id: grant.id },
      data: { expiresAt: new Date(Date.now() + 7200000) },
    }),
  );
  for (const sql of [
    "UPDATE support_audit SET action='FORGED'",
    "DELETE FROM support_audit",
    "TRUNCATE support_audit",
    "DELETE FROM support_grants",
    "UPDATE support_identity SET \"storeId\"='forged'",
  ])
    await assert.rejects(dbs[0].$executeRawUnsafe(sql));
});
test("Revocation is immediate, idempotent and audited; disabling creator also blocks reads", async () => {
  const user = await dbs[0].user.findUniqueOrThrow({ where: { id: sessions[0].identity.id } });
  await dbs[0].user.update({ where: { id: user.id }, data: { isActive: false } });
  assert.equal((await readProof()).status, 403);
  await dbs[0].user.update({ where: { id: user.id }, data: { isActive: true } });
  const rs = await Promise.all([
    call(0, "/api/support/grants/" + grant.id + "/revoke", {}, sessions[0]),
    call(0, "/api/support/grants/" + grant.id + "/revoke", {}, sessions[0]),
  ]);
  rs.forEach((r) => ok(r));
  assert.equal((await readProof()).status, 403);
  assert.equal(
    (
      await call(
        2,
        "/api/operator/stores/" + link.id + "/read",
        { resource: "orders" },
        sessions[2],
      )
    ).status,
    403,
  );
  assert.equal(
    await dbs[0].supportAudit.count({ where: { action: "REVOKED", grantId: grant.id } }),
    1,
  );
  const history = ok(await call(0, "/api/support/history", undefined, sessions[0]));
  assert.ok(history.items.some((e: any) => e.action === "READ"));
  assert.ok(history.items.some((e: any) => e.action === "REVOKED"));
  await assert.rejects(
    dbs[0].supportGrant.update({
      where: { id: grant.id },
      data: { revokedAt: null, revokedById: null },
    }),
  );
  assert.equal(await commerce(), snapshot);
});
test("Expired grants and signing key rotation cannot revive an old permission", async () => {
  const previous = grant;
  const source = await dbs[0].supportGrant.findUniqueOrThrow({ where: { id: previous.id } });
  const { id: discard, ...fields } = source;
  grant = await dbs[0].supportGrant.create({
    data: {
      ...fields,
      requestId: randomUUID(),
      createdAt: new Date(Date.now() - 120000),
      expiresAt: new Date(Date.now() - 60000),
      revokedAt: null,
      revokedById: null,
    },
  });
  assert.equal((await readProof()).status, 403);
  grant = await dbs[0].supportGrant.create({
    data: {
      ...fields,
      requestId: randomUUID(),
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 600000),
      revokedAt: null,
      revokedById: null,
    },
  });
  ok(await readProof());
  const file = path.join(folder, "profile", "merchant-support-policy.json"),
    original = readFileSync(file, "utf8"),
    policy = JSON.parse(original);
  policy.portalId = randomUUID();
  writeFileSync(file, JSON.stringify(policy), { mode: 0o600 });
  assert.equal((await readProof()).status, 403);
  writeFileSync(file, original, { mode: 0o600 });
  ok(await readProof());
  // A second actor cannot use the first operator's stored grant, even if an ID is guessed.
  const other = await dbs[2].user.create({
    data: {
      email: "second-operator@example.invalid",
      firstName: "Second",
      lastName: "Operator",
      role: "ADMIN",
      passwordHash: await bcrypt.hash(pwd, 10),
    },
  });
  const second = await enroll(2, other.email);
  secondSession = second;
  assert.deepEqual(ok(await call(2, "/api/operator/stores", undefined, second)), []);
  assert.equal(
    (await call(2, "/api/operator/connect", { deliveryCode: delivery.code }, second)).status,
    409,
  );
  assert.equal(
    (await call(2, "/api/operator/stores/" + link.id + "/read", { resource: "orders" }, second))
      .status,
    403,
  );
  grant = previous;
});
test("Operator directory searches all history, paginates tied dates without duplication and isolates actors", async () => {
  const actorId = sessions[2].identity.id;
  const other = await dbs[2].user.findUniqueOrThrow({
    where: { email: "second-operator@example.invalid" },
  });
  const second = secondSession;
  const fixtureIds = Array.from({ length: 125 }, (_, i) => (i + 1).toString(16).padStart(24, "0"));
  const createdAt = new Date("2020-01-01T12:00:00Z");
  await dbs[2].operatorLink.createMany({
    data: fixtureIds.map((id, i) => ({
      id,
      actorId: i === 124 ? other.id : actorId,
      label: i === 0 ? "Ancienne Maison Tanger" : "Recette annuaire " + i,
      origin: i === 0 ? "https://tanger.example.invalid" : origins[0],
      requestId: randomUUID(),
      requestExpiresAt: createdAt,
      createdAt,
      tokenCiphertext: i === 0 ? "expired-fictitious-secret" : null,
      grantId: i === 0 ? randomUUID() : null,
      grantExpiresAt: i === 0 ? createdAt : null,
    })),
  });
  try {
    const seen: string[] = [];
    let before: string | null = null;
    do {
      const data: any = ok(
        await call(
          2,
          "/api/operator/stores/page" + (before ? "?before=" + before : ""),
          undefined,
          sessions[2],
        ),
      );
      assert.ok(data.items.length <= 20);
      assert.ok(Number.isFinite(Date.parse(data.checkedAt)));
      assert.ok(data.items.every((r: any) => !("tokenCiphertext" in r)));
      seen.push(...data.items.map((r: any) => r.id));
      before = data.nextCursor;
      assert.ok(seen.length < 150, "Pagination must terminate");
    } while (before);
    assert.equal(new Set(seen).size, seen.length);
    assert.ok(fixtureIds.slice(0, 124).every((id) => seen.includes(id)));
    assert.ok(!seen.includes(fixtureIds[124]));
    for (const search of ["MAISON TANGER", "TANGER.EXAMPLE.INVALID"]) {
      const data = ok(
        await call(
          2,
          "/api/operator/stores/page?search=" + encodeURIComponent(search),
          undefined,
          sessions[2],
        ),
      );
      assert.deepEqual(
        data.items.map((r: any) => r.id),
        [fixtureIds[0]],
      );
      assert.equal(data.items[0].canRead, false);
      assert.equal(data.nextCursor, null);
    }
    assert.deepEqual(
      ok(await call(2, "/api/operator/stores/page?search=absent", undefined, sessions[2])).items,
      [],
    );
    for (const term of ["%", "_", "\\"])
      assert.deepEqual(
        ok(
          await call(
            2,
            "/api/operator/stores/page?search=" + encodeURIComponent(term),
            undefined,
            sessions[2],
          ),
        ).items,
        [],
      );
    assert.equal(
      (await call(2, "/api/operator/stores/page?before=" + fixtureIds[124], undefined, sessions[2]))
        .status,
      409,
    );
    assert.equal(
      (await call(2, "/api/operator/stores/page?before=" + fixtureIds[0], undefined, second))
        .status,
      409,
    );
    for (const query of [
      "before=invalid",
      "search=" + "a".repeat(121),
      "search=a&search=b",
      "actorId=" + other.id,
    ])
      assert.equal(
        (await call(2, "/api/operator/stores/page?" + query, undefined, sessions[2])).status,
        400,
      );
    const own = ok(await call(2, "/api/operator/stores/page", undefined, second));
    assert.deepEqual(
      own.items.map((r: any) => r.id),
      [fixtureIds[124]],
    );
    assert.equal(await commerce(), snapshot);
  } finally {
    await dbs[2].operatorLink.deleteMany({ where: { id: { in: fixtureIds } } });
  }
});
test("Staff cannot authorize support, and bootstrap refuses both reused merchant and populated operator databases", async () => {
  const staff = await dbs[0].user.create({
    data: {
      email: "staff@example.invalid",
      firstName: "Fixture",
      lastName: "Staff",
      role: "STAFF",
      permissions: ["orders.read"],
      passwordHash: await bcrypt.hash(pwd, 10),
    },
  });
  const session = await login(0, staff.email);
  for (const url of ["/api/support", "/api/support/history"])
    assert.equal((await call(0, url, undefined, session)).status, 403);
  assert.equal((await call(0, "/api/support/preview", { requestCode }, session)).status, 403);
  for (const i of [0, 2]) {
    const r = spawnSync(
      process.execPath,
      ["--import", "tsx", "backend/scripts/provision-operator-admin.ts"],
      {
        encoding: "utf8",
        env: {
          ...baseEnv(i),
          ...profile.env,
          DATABASE_URL: runtimeUrl(i),
          OPERATOR_DATABASE_URL: runtimeUrl(i),
          NODE_ENV: "test",
          BOOTSTRAP_ADMIN_EMAIL: "intruder@example.invalid",
          BOOTSTRAP_ADMIN_PASSWORD: pwd,
        },
      },
    );
    assert.equal(r.status, 1);
    assert.equal(await dbs[i].user.count({ where: { email: "intruder@example.invalid" } }), 0);
  }
  const guard = spawnSync(
    process.execPath,
    [
      "--import",
      "tsx",
      "-e",
      "require('./backend/dist/lib/store-installation.js').assertStoreInstallation().then(()=>process.exit(0)).catch(e=>{if(e.status===503&&e.message.includes('portail opérateur')){console.log('OPERATOR_DATABASE_BLOCKED');process.exit(1);}process.exit(2);})",
    ],
    { encoding: "utf8", env: { ...baseEnv(2), DATABASE_URL: runtimeUrl(2) } },
  );
  assert.equal(guard.status, 1);
  assert.match(guard.stdout, /OPERATOR_DATABASE_BLOCKED/);
});
