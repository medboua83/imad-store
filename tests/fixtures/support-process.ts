// Local disposable integration processes only. Never a production entry point.
import { prisma } from "../../backend/src/lib/prisma";
import { createOperatorApp } from "../../backend/src/operator/app";
import { AppError } from "../../backend/src/middleware/error.middleware";
async function main() {
  if (
    process.env.NODE_ENV !== "test" ||
    !/^imad_ci_[a-f0-9]{16}$/.test(process.env.TEST_DATABASE_NAME ?? "")
  )
    throw Error("Isolated fixture required");
  const targets = JSON.parse(process.env.TEST_SUPPORT_TARGETS ?? "{}");
  const app =
    process.env.TEST_SUPPORT_KIND === "operator"
      ? createOperatorApp({
          readStore: async (origin, grant, resource, token, proof) => {
            const port = targets[origin];
            if (!Number.isInteger(port)) throw Error("Unknown test target");
            const response = await fetch(
              `http://127.0.0.1:${port}/api/support/access/${grant}/${resource}`,
              { headers: { Authorization: "Bearer " + token, "X-Operator-Proof": proof } },
            );
            const body = (await response.json()) as any;
            if (!response.ok) throw new AppError(body.error ?? "Fixture failure", response.status);
            return body.data;
          },
        })
      : (await import("../../backend/src/app")).app;
  const server = app.listen(0, "127.0.0.1", () =>
    process.send?.({ port: (server.address() as any).port }),
  );
  process.on("message", async (message: any) => {
    if (message === "stop") {
      server.close();
      await prisma.$disconnect();
      process.exit(0);
    }
  });
}
main().catch(() => {
  process.send?.({ error: "Fixture start failed" });
  process.exitCode = 1;
});
