const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  crypto = require("node:crypto");
const { createOperatorProfile, loadOperatorProfile } = require("../scripts/operator-profile.cjs");
function fixture(fn) {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "imad-operator-"));
  try {
    const dir = path.join(parent, "profile");
    createOperatorProfile({
      name: "Portail fictif",
      origin: "https://operator.example.invalid",
      output: dir,
    });
    const file = path.join(dir, "operator.env");
    const write = (vars) =>
      fs.writeFileSync(
        file,
        Object.entries(vars)
          .map(([k, v]) => k + "=" + JSON.stringify(v))
          .join("\n") + "\n",
        { mode: 0o600 },
      );
    const { parse } = require("dotenv"),
      vars = parse(fs.readFileSync(file));
    vars.OPERATOR_DATABASE_URL =
      "postgresql://fixture:fixture-password@127.0.0.1:5432/operator_fixture";
    write(vars);
    return fn({ dir, file, vars, write });
  } finally {
    fs.rmSync(parent, { recursive: true, force: true });
  }
}
test("Operator profiles have independent keys, database names, public trust policy and private modes", () =>
  fixture(({ dir, file, vars }) => {
    const loaded = loadOperatorProfile(file);
    assert.equal(loaded.env.DATABASE_URL, vars.OPERATOR_DATABASE_URL);
    assert.equal(loaded.env.STORE_INSTANCE_ID, undefined);
    assert.equal(loaded.env.SMTP_PASSWORD, undefined);
    assert.equal(loaded.env.IMAD_AUTH_MAIL_WORKER_DISABLED, "true");
    for (const f of ["operator.env", "operator-signing.pem", "merchant-support-policy.json"])
      assert.equal(fs.statSync(path.join(dir, f)).mode & 0o077, 0);
    const policy = JSON.parse(fs.readFileSync(path.join(dir, "merchant-support-policy.json")));
    assert.match(policy.publicKey, /BEGIN PUBLIC KEY/);
    assert.doesNotMatch(JSON.stringify(policy), /PRIVATE|password|JWT_SECRET/);
    const second = path.join(path.dirname(dir), "second");
    createOperatorProfile({
      name: "Autre",
      origin: "https://second.example.invalid",
      output: second,
    });
    const source = fs.readFileSync(path.join(second, "operator.env"), "utf8");
    for (const k of [
      "JWT_SECRET",
      "JWT_REFRESH_SECRET",
      "DESKCOMM_ENCRYPTION_KEY",
      "OPERATOR_INSTANCE_ID",
    ])
      assert.ok(!source.includes(vars[k]));
  }));
test("Missing, placeholder, inherited merchant or weak credentials are refused before any child action", () =>
  fixture(({ file, vars, write }) => {
    for (const db of [
      "postgresql://user@localhost/db",
      "postgresql://user:CHANGE_ME@localhost/db",
      "postgresql://user:%43HANGE_ME@localhost/db",
      "postgresql://:pw@localhost/db",
      "file:/tmp/store",
    ]) {
      write({ ...vars, OPERATOR_DATABASE_URL: db });
      assert.throws(() => loadOperatorProfile(file));
    }
    for (const extra of [
      { DATABASE_URL: vars.OPERATOR_DATABASE_URL },
      { STORE_INSTANCE_ID: crypto.randomUUID() },
      { JWT_SECRET: "short" },
      { JWT_REFRESH_SECRET: vars.JWT_SECRET },
      { SITE_URL: "https://wrong.example.invalid" },
      { CORS_ORIGIN: "*" },
      { PORT: "80" },
      { OPERATOR_ALLOWED_STORE_ORIGINS: vars.OPERATOR_ORIGIN },
      { OPERATOR_NAME: "bad\nname" },
    ]) {
      write({ ...vars, ...extra });
      assert.throws(() => loadOperatorProfile(file));
    }
  }));
test("World-readable, symlink and code-local private profiles/keys are refused", () =>
  fixture(({ dir, file, vars, write }) => {
    fs.chmodSync(file, 0o644);
    assert.throws(() => loadOperatorProfile(file));
    fs.chmodSync(file, 0o600);
    const link = path.join(dir, "symlink.env");
    fs.symlinkSync(file, link);
    assert.throws(() => loadOperatorProfile(link));
    const keyLink = path.join(dir, "key-link");
    fs.symlinkSync(vars.OPERATOR_SIGNING_KEY_FILE, keyLink);
    write({ ...vars, OPERATOR_SIGNING_KEY_FILE: keyLink });
    assert.throws(() => loadOperatorProfile(file));
    fs.chmodSync(vars.OPERATOR_SIGNING_KEY_FILE, 0o644);
    write(vars);
    assert.throws(() => loadOperatorProfile(file));
    assert.throws(() =>
      createOperatorProfile({
        name: "bad",
        origin: vars.OPERATOR_ORIGIN,
        output: path.resolve(__dirname, "../private-test-profile"),
      }),
    );
  }));
