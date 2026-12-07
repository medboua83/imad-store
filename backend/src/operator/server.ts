import { createOperatorApp, assertOperatorInstallation } from "./app";
async function main() {
  if (
    process.env.DATABASE_URL !== process.env.OPERATOR_DATABASE_URL ||
    process.env.HOSTNAME !== "127.0.0.1"
  )
    throw new Error("Separate private operator profile required");
  await assertOperatorInstallation();
  const port = Number(process.env.PORT);
  if (!Number.isInteger(port) || port < 1024 || port > 65535)
    throw new Error("Local port required");
  createOperatorApp().listen(port, "127.0.0.1", () =>
    console.log("Operator portal ready on its local port."),
  );
}
main().catch(() => {
  console.error(
    "Portail indisponible : vérifiez son profil privé, ses migrations et son premier administrateur.",
  );
  process.exitCode = 1;
});
