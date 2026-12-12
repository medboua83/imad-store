// Never load a store profile, production URL, connector key or inherited mail configuration.
const { spawnSync } = require("node:child_process");
const path = require("node:path");
try {
  if (process.argv.length !== 2) throw Error("No arguments accepted");
  require("./test-postgres.cjs").databaseUrl("imad_ci_0000000000000000");
  const env = {
    NODE_ENV: "test",
    INTEGRATION_TEST_MODE: "true",
    IMAD_AUTH_MAIL_WORKER_DISABLED: "true",
    DESKCOMM_OUTBOX_WORKER_ENABLED: "false",
    DESKCOMM_HOSTED_DELIVERY_ENABLED: "false",
  };
  for (const key of [
    "PATH",
    "HOME",
    "TMPDIR",
    "TMP",
    "TEMP",
    "SystemRoot",
    "LANG",
    "IMAD_TEST_POSTGRES_URL",
  ])
    if (process.env[key]) env[key] = process.env[key];
  const result = spawnSync(
    process.execPath,
    [
      "--import",
      "tsx",
      "--test",
      "tests/live-shopping.test.ts",
      "tests/fresh-runtime-installation.test.ts",
    ],
    { cwd: path.resolve(__dirname, ".."), env, stdio: "inherit" },
  );
  process.exitCode = result.status ?? 1;
} catch {
  console.error(
    "Recette Live Shopping refusée : PostgreSQL de test local requis, sans profil de boutique.",
  );
  process.exitCode = 1;
}
