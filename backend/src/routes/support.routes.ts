import { Router } from "express";
import type { Prisma } from "@prisma/client";
import { randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { authenticate, requireAdmin, type AuthRequest } from "../middleware/auth.middleware";
import { AppError } from "../middleware/error.middleware";
import { prisma } from "../lib/prisma";
import { lockTeam } from "../lib/team-access";
import { currentMfaAccount, consumeMfa, factorResult } from "../lib/admin-mfa";
import { decodeSupportRequest, supportPolicy } from "../lib/support-policy";
import {
  scopeSchema,
  supportScopes,
  verifySupportJwt,
  tokenDigest,
  exactOrigin,
} from "../lib/support-protocol";
import { storeIdentity } from "../lib/store-installation";
import { readOperationalHealth } from "../lib/store-readiness";

const grantSelect = {
  id: true,
  storeId: true,
  portalId: true,
  requestId: true,
  portalOrigin: true,
  keyFingerprint: true,
  operatorId: true,
  operatorName: true,
  operatorEmail: true,
  scopes: true,
  reason: true,
  createdByName: true,
  createdAt: true,
  expiresAt: true,
  revokedAt: true,
} as const;
const id = z.string().regex(/^[a-f0-9]{24}$/);
const reason = z
  .string()
  .trim()
  .min(10)
  .max(1000)
  .refine((v) => !/[\x00-\x1f<>]/.test(v));
const browserAdmin = (req: AuthRequest) => {
  if (!req.user || req.user.role !== "ADMIN" || !req.adminBrowserSessionId)
    throw new AppError(
      "Reconnectez-vous avec votre compte administrateur pour gérer le support.",
      403,
    );
  return { ...req.user, sid: req.adminBrowserSessionId };
};
async function currentSession(
  tx: Prisma.TransactionClient,
  actor: ReturnType<typeof browserAdmin>,
) {
  await lockTeam(tx, actor);
  const session = await tx.refreshToken.findUnique({ where: { id: actor.sid } });
  if (!session || session.userId !== actor.id || session.expiresAt <= new Date())
    throw new AppError("Votre session a expiré.", 401);
}
export const supportRoutes = Router();
supportRoutes.use((_req, res, next) => {
  res.setHeader("Cache-Control", "private, no-store");
  next();
});

// Support credentials are accepted ONLY by this read-only endpoint, never by admin auth.
supportRoutes.get(
  "/access/:grantId/:resource",
  rateLimit({ windowMs: 60000, max: 60, standardHeaders: true, legacyHeaders: false }),
  async (req, res) => {
    z.object({}).strict().parse(req.query);
    const grantId = id.parse(req.params.grantId),
      resource = z.enum(supportScopes).parse(req.params.resource);
    const token = /^Bearer ([a-f0-9]{64})$/.exec(req.get("Authorization") ?? "")?.[1];
    const policy = supportPolicy();
    if (!token || !policy) throw new AppError("Accès de support refusé.", 403);
    const origin = exactOrigin(process.env.SITE_URL!);
    const proof = z
      .object({
        purpose: z.literal("support-access-v1"),
        grantId: id,
        storeId: z.uuid(),
        operatorId: id,
        resource: z.enum(supportScopes),
        jti: z.uuid(),
        iat: z.number().int(),
        exp: z.number().int(),
        aud: z.string(),
        iss: z.string(),
      })
      .strict()
      .parse(
        verifySupportJwt(
          req.get("X-Operator-Proof") ?? "",
          policy.key,
          policy.fingerprint,
          origin,
          policy.portalId,
        ),
      );
    const now = Math.floor(Date.now() / 1000);
    if (
      proof.grantId !== grantId ||
      proof.resource !== resource ||
      proof.iat > now + 5 ||
      proof.exp - proof.iat > 60 ||
      proof.exp <= proof.iat
    )
      throw new AppError("Preuve de support refusée.", 403);
    const data = await prisma.$transaction(
      async (tx) => {
        await lockTeam(tx);
        await tx.$queryRaw`SELECT id FROM support_grants WHERE id=${grantId} FOR UPDATE`;
        const grant = await tx.supportGrant.findUnique({ where: { id: grantId } }),
          identity = await tx.supportIdentity.findUnique({ where: { id: "store" } });
        const creator = grant
          ? await tx.user.findUnique({
              where: { id: grant.createdById },
              include: { adminMfa: true },
            })
          : null;
        const digest = tokenDigest(token);
        if (
          !grant ||
          !identity ||
          !creator?.isActive ||
          creator.mustSetPassword ||
          creator.role !== "ADMIN" ||
          !creator.adminMfa?.enabledAt ||
          grant.revokedAt ||
          grant.expiresAt <= new Date() ||
          grant.storeId !== identity.storeId ||
          grant.storeId !== proof.storeId ||
          grant.portalId !== policy.portalId ||
          grant.portalOrigin !== policy.origin ||
          grant.keyFingerprint !== policy.fingerprint ||
          grant.operatorId !== proof.operatorId ||
          !grant.scopes.includes(resource) ||
          grant.tokenHash.length !== digest.length ||
          !timingSafeEqual(Buffer.from(grant.tokenHash), Buffer.from(digest))
        )
          throw new AppError(
            "Autorisation expirée, révoquée ou non accordée à cet opérateur.",
            403,
          );
        // A repeated signed request cannot be replayed. Commit audit before returning any data.
        if (await tx.supportAudit.findFirst({ where: { grantId, requestId: proof.jti } }))
          throw new AppError("Cette lecture de support a déjà été utilisée.", 409);
        let result: unknown;
        if (resource === "diagnostics") result = await readOperationalHealth();
        else if (resource === "catalogue")
          result = {
            total: await tx.product.count(),
            products: await tx.product.findMany({
              orderBy: { id: "desc" },
              take: 20,
              select: {
                reference: true,
                nameFr: true,
                status: true,
                variants: { select: { stock: true } },
              },
            }),
          };
        else
          result = {
            statuses: await tx.order.groupBy({ by: ["status"], _count: { _all: true } }),
            recent: await tx.order.findMany({
              orderBy: { createdAt: "desc" },
              take: 20,
              select: { id: true, status: true, paymentStatus: true, createdAt: true },
            }),
          };
        await tx.supportAudit.create({
          data: {
            grantId,
            storeId: grant.storeId,
            actorId: grant.operatorId,
            actorName: grant.operatorName,
            action: "READ",
            resource,
            requestId: proof.jti,
          },
        });
        return {
          storeId: grant.storeId,
          grantId,
          requestId: grant.requestId,
          operatorId: grant.operatorId,
          scopes: grant.scopes,
          resource,
          expiresAt: grant.expiresAt,
          checkedAt: new Date().toISOString(),
          result,
        };
      },
      { isolationLevel: "ReadCommitted" },
    );
    res.json({ success: true, data });
  },
);

supportRoutes.use(authenticate, requireAdmin);
supportRoutes.use((req, _res, next) => {
  browserAdmin(req as AuthRequest);
  next();
});
supportRoutes.get("/", async (req, res) => {
  z.object({}).strict().parse(req.query);
  const actor = browserAdmin(req as AuthRequest),
    p = supportPolicy();
  const [mfa, grants] = await Promise.all([
    prisma.adminMfa.findUnique({ where: { userId: actor.id }, select: { enabledAt: true } }),
    prisma.supportGrant.findMany({
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 50,
      select: grantSelect,
    }),
  ]);
  res.json({
    success: true,
    data: {
      configured: !!p,
      portal: p
        ? { id: p.portalId, origin: p.origin, name: p.name, fingerprint: p.fingerprint }
        : null,
      mfaEnabled: !!mfa?.enabledAt,
      grants,
    },
  });
});
supportRoutes.get("/history", async (req, res) => {
  const { before } = z.object({ before: id.optional() }).strict().parse(req.query);
  const cursor = before ? await prisma.supportAudit.findUnique({ where: { id: before } }) : null;
  if (before && !cursor) throw new AppError("Rechargez l’historique.", 409);
  const rows = await prisma.supportAudit.findMany({
    where: cursor
      ? {
          OR: [
            { createdAt: { lt: cursor.createdAt } },
            { createdAt: cursor.createdAt, id: { lt: cursor.id } },
          ],
        }
      : {},
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 51,
  });
  res.json({
    success: true,
    data: { items: rows.slice(0, 50), nextCursor: rows.length > 50 ? rows[49].id : null },
  });
});
supportRoutes.post("/preview", async (req, res) => {
  const { requestCode } = z
    .object({ requestCode: z.string().min(1).max(6000) })
    .strict()
    .parse(req.body);
  const { request, policy } = decodeSupportRequest(requestCode);
  res.json({
    success: true,
    data: {
      request,
      portal: { name: policy.name, origin: policy.origin, fingerprint: policy.fingerprint },
    },
  });
});
supportRoutes.post(
  "/grants",
  rateLimit({ windowMs: 900000, max: 15, standardHeaders: true, legacyHeaders: false }),
  async (req, res) => {
    const actor = browserAdmin(req as AuthRequest);
    const body = z
      .object({
        requestCode: z.string().min(1).max(6000),
        reason,
        scopes: scopeSchema,
        durationMinutes: z.union([z.literal(15), z.literal(30), z.literal(60)]),
        currentPassword: z.string().min(1).max(128),
        code: z.string().trim().min(1).max(80),
        confirmed: z.literal(true),
      })
      .strict()
      .parse(req.body);
    const { request, policy } = decodeSupportRequest(body.requestCode),
      token = randomBytes(32).toString("hex");
    const result = await prisma.$transaction(
      async (tx) => {
        await currentSession(tx, actor);
        const user = await currentMfaAccount(tx, actor, body.currentPassword);
        const fresh = decodeSupportRequest(body.requestCode);
        if (fresh.policy.fingerprint !== policy.fingerprint)
          throw new AppError(
            "La connexion au portail a changé. Vérifiez une nouvelle demande.",
            409,
          );
        const mfa = await tx.adminMfa.findUnique({ where: { userId: actor.id } });
        if (!mfa?.enabledAt)
          throw new AppError(
            "Activez votre double authentification avant d’autoriser le support.",
            409,
          );
        if (
          await tx.supportGrant.findUnique({
            where: {
              portalId_requestId: { portalId: policy.portalId, requestId: request.requestId },
            },
          })
        )
          throw new AppError(
            "Cette demande a déjà été traitée. Relisez les autorisations ; révoquez-la avant une nouvelle demande si le code a été perdu.",
            409,
          );
        const factor = await consumeMfa(tx, mfa, body.code);
        if (factor !== "ok") return { factor, grant: null };
        let identity = await tx.supportIdentity.findUnique({ where: { id: "store" } });
        if (!identity)
          identity = await tx.supportIdentity.create({
            data: { id: "store", storeId: storeIdentity()?.storeId ?? randomUUID() },
          });
        const createdAt = new Date(),
          expiresAt = new Date(createdAt.getTime() + body.durationMinutes * 60000);
        const grant = await tx.supportGrant.create({
          data: {
            storeId: identity.storeId,
            portalId: policy.portalId,
            requestId: request.requestId,
            portalOrigin: policy.origin,
            keyFingerprint: policy.fingerprint,
            operatorId: request.operatorId,
            operatorName: request.operatorName,
            operatorEmail: request.operatorEmail,
            tokenHash: tokenDigest(token),
            scopes: body.scopes,
            reason: body.reason,
            createdById: actor.id,
            createdByName: [user.firstName, user.lastName].filter(Boolean).join(" "),
            createdAt,
            expiresAt,
          },
          select: grantSelect,
        });
        await tx.supportAudit.create({
          data: {
            grantId: grant.id,
            storeId: grant.storeId,
            actorId: actor.id,
            actorName: grant.createdByName,
            action: "GRANTED",
          },
        });
        return { factor: "ok" as const, grant };
      },
      { isolationLevel: "ReadCommitted" },
    );
    factorResult(result.factor);
    const grant = result.grant!;
    // This delivery code is shown once, is never logged or persisted by the shop.
    const deliveryCode =
      "IMAD1." +
      Buffer.from(
        JSON.stringify({
          version: 1,
          portalId: grant.portalId,
          requestId: grant.requestId,
          origin: exactOrigin(process.env.SITE_URL!),
          storeId: grant.storeId,
          grantId: grant.id,
          token,
          expiresAt: grant.expiresAt.toISOString(),
          scopes: grant.scopes,
        }),
      ).toString("base64url");
    res.status(201).json({ success: true, data: { grant, deliveryCode } });
  },
);
supportRoutes.post("/grants/:id/revoke", async (req, res) => {
  const actor = browserAdmin(req as AuthRequest),
    grantId = id.parse(req.params.id);
  z.object({}).strict().parse(req.body);
  await prisma.$transaction(
    async (tx) => {
      await currentSession(tx, actor);
      await tx.$queryRaw`SELECT id FROM support_grants WHERE id=${grantId} FOR UPDATE`;
      const grant = await tx.supportGrant.findUnique({ where: { id: grantId } });
      if (!grant) throw new AppError("Autorisation introuvable.", 404);
      if (!grant.revokedAt) {
        await tx.supportGrant.update({
          where: { id: grantId },
          data: { revokedAt: new Date(), revokedById: actor.id },
        });
        await tx.supportAudit.create({
          data: {
            grantId,
            storeId: grant.storeId,
            actorId: actor.id,
            actorName: actor.email,
            action: "REVOKED",
          },
        });
      }
    },
    { isolationLevel: "ReadCommitted" },
  );
  res.json({ success: true });
});
