const { spawn } = require("node:child_process");
try {
  if (process.argv.length !== 4) throw Error();
  const [file, action] = process.argv.slice(2);
  if (!["check", "migrate", "build", "admin", "start"].includes(action)) throw Error();
  const { env, vars, root } = require("./operator-profile.cjs").loadOperatorProfile(file);
  if (action === "check") {
    console.log("Profil opérateur valide. Réseau et installation non vérifiés.");
  } else {
    if (action === "admin") {
      if (
        !process.env.OPERATOR_BOOTSTRAP_EMAIL ||
        (process.env.OPERATOR_BOOTSTRAP_PASSWORD || "").length < 16
      )
        throw Error();
      env.BOOTSTRAP_ADMIN_EMAIL = process.env.OPERATOR_BOOTSTRAP_EMAIL;
      env.BOOTSTRAP_ADMIN_PASSWORD = process.env.OPERATOR_BOOTSTRAP_PASSWORD;
    }
    const command =
      action === "build" ? (process.platform === "win32" ? "npm.cmd" : "npm") : process.execPath;
    const args =
      action === "build"
        ? ["run", "operator:build"]
        : action === "migrate"
          ? [
              require.resolve("prisma/build/index.js"),
              "migrate",
              "deploy",
              "--schema",
              "backend/prisma/schema.prisma",
            ]
          : action === "admin"
            ? ["--import", "tsx", "backend/scripts/provision-operator-admin.ts"]
            : ["operator.js"];
    const child = spawn(command, args, { cwd: root, env, stdio: "inherit" });
    for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, () => child.kill(signal));
    child.once("error", () => {
      console.error("Démarrage de cette étape impossible.");
      process.exitCode = 1;
    });
    child.once("exit", (code, signal) => {
      process.exitCode = signal ? 1 : (code ?? 1);
    });
  }
} catch {
  console.error(
    "Opération refusée : profil opérateur privé complet, base et clés indépendantes requis.",
  );
  process.exitCode = 1;
}
