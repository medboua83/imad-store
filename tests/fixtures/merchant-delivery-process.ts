// A disposable second merchant, never a deployment entry point.
async function main() {
  const database = new URL(process.env.DATABASE_URL ?? "");
  if (process.env.NODE_ENV !== "test" ||
      !/^imad_ci_[a-f0-9]{16}$/.test(process.env.TEST_DATABASE_NAME ?? "") ||
      !["127.0.0.1", "localhost"].includes(database.hostname) ||
      database.pathname !== "/" + process.env.TEST_DATABASE_NAME)
    throw Error("Disposable local merchant required");
  let externalCalls = 0;
  globalThis.fetch = (async () => {
    externalCalls++;
    throw Error("External services forbidden in merchant acceptance");
  }) as typeof fetch;
  const { app } = await import("../../backend/src/app");
  const { prisma } = await import("../../backend/src/lib/prisma");
  const server = app.listen(0, "127.0.0.1", () =>
    process.send?.({ port: (server.address() as any).port }));
  process.on("message", async (message) => {
    if (message !== "stop") return;
    const closed = new Promise<void>((resolve) => server.close(() => resolve()));
    server.closeAllConnections();
    await closed;
    await prisma.$disconnect();
    process.send?.({ externalCalls }, () => process.exit(externalCalls ? 1 : 0));
  });
}
main().catch(() => {
  process.send?.({ error: "Disposable merchant failed to start" });
  process.exitCode = 1;
});
