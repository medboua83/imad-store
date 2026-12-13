// Disposable pilot adapter. The operator web process never receives a database-owner credential.
const { databaseUrl, createDatabase, dropDatabase } = require("../../scripts/test-postgres.cjs");
const { createProfile } = require("../../scripts/create-company-store.cjs");
const { loadProfile } = require("../../scripts/run-company-store.cjs");
const { PrismaClient } = require("@prisma/client");
const { spawnSync } = require("node:child_process");
const { randomBytes } = require("node:crypto");
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
module.exports = async function install({ folder, list, admin }) {
  const entries = new Map();
  async function sync() {
    const { shops, merchants } = await list();
    for (const s of shops) {
      assert.match(s.domain, /^[a-z0-9-]+\.example\.invalid$/);
      const owner = merchants.find((m) => m.id === s.merchant);
      assert.match(owner.email, /@example\.invalid$/);
      if (entries.has(s.id)) continue;
      if (!["trial", "active"].includes(s.status)) continue;
      const db = "imad_ci_" + randomBytes(8).toString("hex"),
        role = db + "_web",
        password = randomBytes(24).toString("hex");
      const u = new URL(databaseUrl(db));
      const out = path.join(folder, db);
      await createDatabase(db);
      const entry = { db, role, domain: s.domain };
      entries.set(s.id, entry);
      await admin.$executeRawUnsafe(
        `CREATE ROLE "${role}" LOGIN PASSWORD '${password}' NOSUPERUSER NOCREATEDB NOCREATEROLE`,
      );
      entry.madeRole = true;
      const permissions = spawnSync(
        process.env.IMAD_TEST_PSQL || "psql",
        [
          "-Xq",
          "-h",
          u.hostname,
          "-p",
          u.port || "5432",
          "-U",
          decodeURIComponent(u.username),
          "-d",
          db,
          "-v",
          "app_role=" + role,
          "-f",
          "scripts/runtime-permissions.sql",
        ],
        { encoding: "utf8", env: { ...process.env, PGPASSWORD: decodeURIComponent(u.password) } },
      );
      assert.equal(permissions.status, 0);
      createProfile({ name: s.name, origin: "https://" + s.domain, output: out });
      const file = path.join(out, "store.env");
      u.username = role;
      u.password = password;
      fs.writeFileSync(
        file,
        fs
          .readFileSync(file, "utf8")
          .replace(/^DATABASE_URL=.*$/m, "DATABASE_URL=" + JSON.stringify(u.toString())),
        { mode: 0o600 },
      );
      const profile = loadProfile(file);
      const init = spawnSync(process.execPath, ["scripts/run-company-store.cjs", file, "admin"], {
        env: {
          ...profile.env,
          BOOTSTRAP_ADMIN_EMAIL: owner.email,
          BOOTSTRAP_ADMIN_PASSWORD: randomBytes(22).toString("hex"),
        },
        encoding: "utf8",
      });
      assert.equal(init.status, 0);
      entry.instance = profile.vars.STORE_INSTANCE_ID;
      entry.client = new PrismaClient({ datasources: { db: { url: u.toString() } } });
      assert.equal(await entry.client.user.count(), 1);
      assert.equal(await entry.client.order.count(), 0);
      assert.equal(await entry.client.product.count(), 0);
      assert.equal(await entry.client.operatorInstallation.count(), 0);
      assert.equal((await entry.client.storeBranding.findFirst()).data.name, s.name);
      assert.equal((await entry.client.storeInstallation.findFirst()).initialized, true);
    }
  }
  // Bind only registered test ids. A suspended store keeps its own data and login intact.
  async function read(id) {
    const shop = (await list()).shops.find((s) => s.id === id);
    const entry = entries.get(id);
    if (
      !shop ||
      !entry ||
      entry.domain !== shop.domain ||
      !["trial", "active"].includes(shop.status)
    )
      return null;
    return (await entry.client.storeBranding.findFirst()).data.name;
  }
  async function close() {
    for (const e of entries.values()) {
      await e.client?.$disconnect();
      await dropDatabase(e.db);
      if (e.madeRole) await admin.$executeRawUnsafe(`DROP ROLE "${e.role}"`);
    }
  }
  return { entries, read, sync, close };
};
