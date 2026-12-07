import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../src/lib/prisma";
import { operatorConfig } from "../src/operator/config";
async function main() {
  const config = operatorConfig(),
    email = z.email().max(254).parse(process.env.BOOTSTRAP_ADMIN_EMAIL).toLowerCase();
  const password = z
    .string()
    .min(16)
    .max(128)
    .refine((v) => Buffer.byteLength(v, "utf8") <= 72)
    .parse(process.env.BOOTSTRAP_ADMIN_PASSWORD);
  await prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(1229800002)`;
      const prior = await tx.operatorInstallation.findUnique({ where: { id: "operator" } });
      if (prior && prior.instanceId !== config.instanceId) throw new Error("Different portal");
      const tables = await tx.$queryRaw<
        Array<{ tablename: string }>
      >`SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename NOT IN ('_prisma_migrations','operator_installation')`;
      for (const row of tables) {
        const found = await tx.$queryRawUnsafe<Array<{ found: boolean }>>(
          'SELECT EXISTS(SELECT 1 FROM public."' +
            row.tablename.replaceAll('"', '""') +
            '") AS found',
        );
        if (found[0].found) throw new Error("Fresh empty database required");
      }
      if (!prior)
        await tx.operatorInstallation.create({
          data: { id: "operator", instanceId: config.instanceId },
        });
      await tx.user.create({
        data: {
          email,
          passwordHash: await bcrypt.hash(password, 12),
          firstName: "Administrateur",
          lastName: "Portail",
          role: "ADMIN",
        },
      });
    },
    { isolationLevel: "Serializable" },
  );
  console.log(
    "Premier administrateur du portail créé ; configurez personnellement votre MFA après connexion.",
  );
}
main()
  .catch(() => {
    console.error(
      "Initialisation refusée. Profil opérateur et base vide indépendante requis ; aucun compte existant n’est réinitialisé.",
    );
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
