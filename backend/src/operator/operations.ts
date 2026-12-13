import { Router } from "express";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AppError } from "../middleware/error.middleware";
import type { AuthRequest } from "../middleware/auth.middleware";

type Tx = Prisma.TransactionClient;
type Shop = {
  domain: string;
  revision: number;
  ownerRevision: number;
  email: string;
  online: boolean;
};
const pilot = "atelier-pilote.boutiques.imadmode.com";
const common = {
  revision: z.number().int().positive(),
  ownerRevision: z.number().int().positive(),
};
const input = z.discriminatedUnion("kind", [
  z.object({ ...common, kind: z.enum(["inspect", "backup", "test"]) }).strict(),
  z.object({ ...common, kind: z.literal("verify"), source: z.uuid() }).strict(),
  ...(["issue", "revoke"] as const).map((kind) =>
    z
      .object({
        ...common,
        kind: z.literal(kind),
        email: z.string().trim().toLowerCase().email(),
        password: z.string().min(1).max(128),
        digest: kind === "issue" ? z.string().regex(/^[a-f0-9]{64}$/) : z.never().optional(),
      })
      .strict(),
  ),
]);
async function target(tx: Tx, key: string) {
  const [ready] = await tx.$queryRaw<
    { ok: boolean }[]
  >`SELECT to_regclass('public.imb_tasks') IS NOT NULL AS ok`;
  if (!ready.ok) throw new AppError("Service à installer sur le portail.", 404);
  const [shop] = await tx.$queryRaw<
    Shop[]
  >`SELECT b.domain,b.revision,m.revision AS "ownerRevision",m.email,
 (NOT b.suspended AND b.due>(now() AT TIME ZONE 'Africa/Casablanca')::date AND h.state='online' AND h.revision=b.revision AND NOT h.private_tls AND coalesce(h.checked>now()-interval '90 seconds',false)) AS online
 FROM operator_businesses b JOIN operator_merchants m ON m.id=b.merchant JOIN operator_hosting h ON h.shop=b.id AND h.domain=b.domain
 WHERE b.id=${key}::uuid`;
  if (!shop || !/^[a-z][a-z0-9-]{0,39}[a-z0-9]\.boutiques\.imadmode\.com$/.test(shop.domain))
    throw new AppError("Boutique hors du service géré.", 404);
  const [state] = await tx.$queryRaw<
    { connected: boolean; busy: boolean }[]
  >`SELECT coalesce(seen>now()-interval '35 seconds',false) AS connected,busy FROM imb_connector WHERE id`;
  return { shop, state };
}
export function operationsRouter(check: (tx: Tx, req: AuthRequest) => Promise<void>) {
  const router = Router();
  router.get("/shops/:id/operations", async (req, res) => {
    const key = z.uuid().parse(req.params.id);
    const data = await prisma.$transaction(async (tx) => {
      const { shop, state } = await target(tx, key);
      const jobs =
        await tx.$queryRaw`SELECT id,kind,state,created,finished,archive,bytes::text AS bytes,owner_state AS access FROM imb_tasks WHERE shop=${key}::uuid ORDER BY created DESC LIMIT 12`;
      const archives =
        await tx.$queryRaw`SELECT id,archive,bytes::text AS bytes,finished FROM imb_tasks WHERE shop=${key}::uuid AND state='done' AND kind IN ('backup','test','issue') AND archive IS NOT NULL ORDER BY created DESC LIMIT 10`;
      const [last] = await tx.$queryRaw<
        { access: string; finished: Date }[]
      >`SELECT owner_state AS access,finished FROM imb_tasks WHERE shop=${key}::uuid AND state='done' AND owner_state IS NOT NULL ORDER BY finished DESC LIMIT 1`;
      return { ...state, pilot: shop.domain === pilot, online: shop.online, jobs, archives, last };
    });
    res.json({ success: true, data });
  });
  router.post(
    "/shops/:id/operations",
    rateLimit({
      windowMs: 60000,
      max: 15,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: "Trop de demandes. Réessayez dans une minute." },
    }),
    async (req: AuthRequest, res) => {
      const key = z.uuid().parse(req.params.id),
        b = input.parse(req.body);
      const task = await prisma.$transaction(
        async (tx) => {
          await check(tx, req);
          const { shop, state } = await target(tx, key);
          if (shop.revision !== b.revision || shop.ownerRevision !== b.ownerRevision)
            throw new AppError("Fiche modifiée. Rouvrez la boutique.", 409);
          const demo = shop.domain === pilot;
          let digest: string | null = null,
            archive: string | null = null;
          if (b.kind === "test" && !demo) throw new AppError("Simulation réservée au pilote.", 403);
          if ("password" in b) {
            if (demo) throw new AppError("Pilote en lecture seule.", 403);
            if (b.kind === "issue" && !shop.online)
              throw new AppError("Boutique indisponible.", 409);
            if (shop.email.toLowerCase() !== b.email)
              throw new AppError("Adresse différente de celle du propriétaire.", 409);
            const actor = await tx.user.findUniqueOrThrow({
              where: { id: req.user!.id },
              select: { passwordHash: true },
            });
            if (!(await bcrypt.compare(b.password, actor.passwordHash)))
              throw new AppError("Mot de passe opérateur incorrect.", 403);
            if (b.kind === "issue") {
              if (!b.digest) throw new AppError("Empreinte manquante.");
              digest = b.digest;
            }
          }
          if (b.kind === "verify") {
            const [source] = await tx.$queryRaw<
              { archive: string }[]
            >`SELECT archive FROM imb_tasks WHERE shop=${key}::uuid AND id=${b.source}::uuid AND state='done' AND kind IN ('backup','test','issue')`;
            if (!source?.archive)
              throw new AppError("Archive introuvable pour cette boutique.", 404);
            archive = source.archive;
          }
          if (!state.connected || state.busy)
            throw new AppError("DATA indisponible ou occupé. Actualisez avant de réessayer.", 409);
          const [job] = await tx.$queryRaw<
            { id: string }[]
          >`INSERT INTO imb_tasks(shop,actor,sid,kind,revision,merchant_rev,digest,archive) VALUES (${key}::uuid,${req.user!.id},${req.adminBrowserSessionId!},${b.kind},${b.revision},${b.ownerRevision},${digest},${archive}) ON CONFLICT DO NOTHING RETURNING id`;
          if (!job) throw new AppError("Opération déjà en cours.", 409);
          return job;
        },
        { isolationLevel: "ReadCommitted" },
      );
      res.status(202).json({ success: true, data: task });
    },
  );
  return router;
}
