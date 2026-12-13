import "express-async-errors";
import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import path from "node:path";
import { z } from "zod";
import type { AuthRequest } from "../middleware/auth.middleware";
import { authenticate, requireAdmin } from "../middleware/auth.middleware";
import { errorMiddleware, AppError } from "../middleware/error.middleware";
import { prisma } from "../lib/prisma";
import type { Prisma } from "@prisma/client";
import { lockTeam } from "../lib/team-access";
import { assertBrowserRequest } from "../lib/admin-cookies";
import {
  login,
  refreshToken,
  logout,
  getMe,
  getBrowserSession,
} from "../controllers/auth.controller";
import {
  readMfa,
  setupMfa,
  confirmMfa,
  cancelMfaSetup,
  recoverMfa,
} from "../controllers/admin-mfa.controller";
import { changePassword } from "../controllers/password.controller";
import {
  listOwnBrowserSessions,
  closeOtherBrowserSessions,
} from "../controllers/admin-sessions.controller";
import { encryptDeskcommValue, decryptDeskcommValue } from "../lib/deskcomm-config";
import {
  exactOrigin,
  scopeSchema,
  supportScopes,
  signSupportJwt,
  newRequestId,
  supportReplySchema,
} from "../lib/support-protocol";
import { commercialRouter } from "./commercial";
import { operatorConfig } from "./config";
import { createStoreReader, type StoreReader } from "./transport";

export async function assertOperatorInstallation() {
  const config = operatorConfig(),
    identity = await prisma.operatorInstallation.findUnique({ where: { id: "operator" } });
  if (
    !identity ||
    identity.instanceId !== config.instanceId ||
    (await prisma.storeInstallation.count())
  )
    throw new AppError("La base ne correspond pas à ce portail opérateur.", 503);
}
const linkSelect = {
  id: true,
  label: true,
  origin: true,
  requestId: true,
  requestExpiresAt: true,
  storeId: true,
  grantId: true,
  grantExpiresAt: true,
  scopes: true,
  createdAt: true,
} as const;
const id = z.string().regex(/^[a-f0-9]{24}$/);
async function currentOperator(tx: Prisma.TransactionClient, req: AuthRequest) {
  const actor = req.user!;
  await lockTeam(tx, actor);
  const session = await tx.refreshToken.findUnique({ where: { id: req.adminBrowserSessionId! } }),
    mfa = await tx.adminMfa.findUnique({ where: { userId: actor.id } });
  if (!session || session.userId !== actor.id || session.expiresAt <= new Date() || !mfa?.enabledAt)
    throw new AppError("Votre session a changé. Reconnectez-vous.", 401);
}
export function createOperatorApp(options: { readStore?: StoreReader; staticRoot?: string } = {}) {
  const config = operatorConfig(),
    readStore = options.readStore ?? createStoreReader(),
    app = express();
  if (process.env.IMAD_TRUST_LOOPBACK_PROXY === "true") app.set("trust proxy", "loopback");
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'"],
          imgSrc: ["'self'", "data:"],
          connectSrc: ["'self'"],
          frameAncestors: ["'none'"],
          baseUri: ["'none'"],
          formAction: ["'self'"],
        },
      },
    }),
  );
  app.use((_req, res, next) => {
    res.setHeader("Cache-Control", "private, no-store");
    next();
  });
  app.use(express.json({ limit: "16kb" }));
  app.use(async (_req, _res, next) => {
    await assertOperatorInstallation();
    next();
  });
  app.get("/health", (_req, res) => res.json({ status: "ok", application: "operator" }));
  const auth = express.Router(),
    limit = () =>
      rateLimit({ windowMs: 900000, max: 15, standardHeaders: true, legacyHeaders: false });
  auth.use((req, _res, next) => {
    if (req.headers.authorization) throw new AppError("Session navigateur requise.", 403);
    assertBrowserRequest(req);
    next();
  });
  auth.post("/login", limit(), login);
  auth.post("/refresh", refreshToken);
  auth.post("/logout", logout);
  auth.post("/mfa/recover", limit(), recoverMfa);
  auth.use(authenticate, requireAdmin);
  auth.get("/session", getBrowserSession);
  auth.get("/me", getMe);
  auth.get("/mfa", readMfa);
  auth.post("/mfa/setup", limit(), setupMfa);
  auth.post("/mfa/confirm", limit(), confirmMfa);
  auth.post("/mfa/cancel", cancelMfaSetup);
  auth.post("/change-password", limit(), changePassword);
  auth.get("/sessions", listOwnBrowserSessions);
  auth.post("/sessions/close-others", limit(), closeOtherBrowserSessions);
  app.use("/api/auth", auth);
  const api = express.Router();
  api.use(
    (req, _res, next) => {
      if (req.headers.authorization) throw new AppError("Session navigateur requise.", 403);
      assertBrowserRequest(req);
      next();
    },
    authenticate,
    requireAdmin,
  );
  api.use(async (req, _res, next) => {
    const actor = (req as AuthRequest).user!,
      mfa = await prisma.adminMfa.findUnique({ where: { userId: actor.id } });
    if (!(req as AuthRequest).adminBrowserSessionId || !mfa?.enabledAt)
      throw new AppError("Activez votre double authentification pour utiliser le portail.", 403);
    next();
  });
  async function commercialEnabled() {
    const [row] = await prisma.$queryRaw<
      { ready: boolean }[]
    >`SELECT count(*)=3 AS ready FROM pg_class WHERE relnamespace='public'::regnamespace AND relname IN ('operator_merchants','operator_businesses','operator_business_events') AND has_table_privilege(current_user,oid,'INSERT')`;
    return row.ready;
  }
  api.use(
    "/commercial",
    async (_req, _res, next) => {
      if (!(await commercialEnabled())) throw new AppError("Module commercial non installé.", 404);
      next();
    },
    commercialRouter(currentOperator, config.origin),
  );
  api.get("/context", async (req, res) =>
    res.json({
      success: true,
      data: {
        commercial: await commercialEnabled(),
        name: process.env.OPERATOR_NAME ?? "Console marchands",
        origin: config.origin,
        portalId: config.instanceId,
        fingerprint: config.fingerprint,
        actor: await prisma.user.findUnique({
          where: { id: (req as AuthRequest).user!.id },
          select: { firstName: true, lastName: true, email: true },
        }),
      },
    }),
  );
  async function expireTokens(actorId: string) {
    await prisma.operatorLink.updateMany({
      where: {
        actorId,
        grantExpiresAt: { lte: new Date() },
        tokenCiphertext: { not: null },
      },
      data: { tokenCiphertext: null },
    });
  }
  api.get("/stores/page", async (req, res) => {
    const { before, search } = z
      .object({
        before: id.optional(),
        search: z.string().trim().max(120).optional(),
      })
      .strict()
      .parse(req.query);
    const actorId = (req as AuthRequest).user!.id;
    const cursor = before
      ? await prisma.operatorLink.findFirst({
          where: { id: before, actorId },
          select: { id: true, createdAt: true },
        })
      : null;
    if (before && !cursor) throw new AppError("Actualisez la liste des interventions.", 409);
    await expireTokens(actorId);
    // PostgreSQL LIKE treats these characters as patterns; the search field is literal.
    const term = search?.replace(/[\\%_]/g, "\\$&");
    const rows = await prisma.operatorLink.findMany({
      where: {
        actorId,
        AND: [
          ...(search
            ? [
                {
                  OR: [
                    { label: { contains: term, mode: "insensitive" as const } },
                    { origin: { contains: term, mode: "insensitive" as const } },
                  ],
                },
              ]
            : []),
          ...(cursor
            ? [
                {
                  OR: [
                    { createdAt: { lt: cursor.createdAt } },
                    { createdAt: cursor.createdAt, id: { lt: cursor.id } },
                  ],
                },
              ]
            : []),
        ],
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 21,
      select: { ...linkSelect, tokenCiphertext: true },
    });
    const checkedAt = new Date().toISOString();
    res.json({
      success: true,
      data: {
        items: rows.slice(0, 20).map(({ tokenCiphertext, ...row }) => ({
          ...row,
          canRead: !!tokenCiphertext,
          checkedAt,
        })),
        nextCursor: rows.length > 20 ? rows[19].id : null,
        checkedAt,
      },
    });
  });
  // Preserve the original contract for older portal clients during upgrades.
  api.get("/stores", async (req, res) => {
    z.object({}).strict().parse(req.query);
    const actor = (req as AuthRequest).user!;
    await expireTokens(actor.id);
    const rows = await prisma.operatorLink.findMany({
      where: { actorId: actor.id },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: { ...linkSelect, tokenCiphertext: true },
    });
    const checkedAt = new Date().toISOString();
    res.json({
      success: true,
      data: rows.map(({ tokenCiphertext, ...row }) => ({
        ...row,
        canRead: !!tokenCiphertext,
        checkedAt,
      })),
    });
  });
  api.post("/requests", limit(), async (req, res) => {
    const actor = (req as AuthRequest).user!,
      body = z
        .object({
          origin: z.string(),
          label: z
            .string()
            .trim()
            .min(1)
            .max(120)
            .refine((v) => !/[\x00-\x1f<>]/.test(v)),
        })
        .strict()
        .parse(req.body);
    exactOrigin(body.origin);
    if (!config.origins.includes(body.origin))
      throw new AppError(
        "Ce domaine doit d’abord être approuvé dans le profil privé du portail.",
        403,
      );
    const account = await prisma.user.findUniqueOrThrow({ where: { id: actor.id } }),
      requestId = newRequestId(),
      requestExpiresAt = new Date(Date.now() + 300000);
    const link = await prisma.$transaction(async (tx) => {
      await currentOperator(tx, req as AuthRequest);
      const row = await tx.operatorLink.create({
        data: {
          actorId: actor.id,
          origin: body.origin,
          label: body.label,
          requestId,
          requestExpiresAt,
        },
        select: linkSelect,
      });
      await tx.supportAudit.create({
        data: { actorId: actor.id, actorName: actor.email, action: "REQUESTED", requestId },
      });
      return row;
    });
    const requestCode = signSupportJwt(
      {
        purpose: "support-request-v1",
        portalId: config.instanceId,
        portalOrigin: config.origin,
        operatorId: actor.id,
        operatorName: [account.firstName, account.lastName].filter(Boolean).join(" "),
        operatorEmail: account.email,
        storeOrigin: body.origin,
        requestId,
      },
      config.privateKey,
      config.fingerprint,
      body.origin,
      config.instanceId,
      300,
    );
    res.status(201).json({ success: true, data: { link, requestCode } });
  });
  async function queryStore(
    link: any,
    resource: (typeof supportScopes)[number],
    token: string,
    grantId: string,
  ) {
    if (!config.origins.includes(link.origin))
      throw new AppError("Le domaine de cette boutique n’est plus autorisé.", 403);
    const proof = signSupportJwt(
      {
        purpose: "support-access-v1",
        grantId,
        storeId: link.storeId,
        operatorId: link.actorId,
        resource,
        jti: newRequestId(),
      },
      config.privateKey,
      config.fingerprint,
      link.origin,
      config.instanceId,
      45,
    );
    const data = supportReplySchema.safeParse(
      await readStore(link.origin, grantId, resource, token, proof),
    );
    if (!data.success) throw new AppError("La réponse de la boutique est incomplète.", 502);
    return data.data;
  }
  api.post("/connect", limit(), async (req, res) => {
    const actor = (req as AuthRequest).user!,
      { deliveryCode } = z
        .object({ deliveryCode: z.string().min(1).max(3500) })
        .strict()
        .parse(req.body);
    let delivery: {
      version: 1;
      portalId: string;
      requestId: string;
      origin: string;
      storeId: string;
      grantId: string;
      token: string;
      expiresAt: string;
      scopes: (typeof supportScopes)[number][];
    };
    try {
      if (!/^IMAD1\.[A-Za-z0-9_-]+$/.test(deliveryCode)) throw new Error("Format");
      delivery = z
        .object({
          version: z.literal(1),
          portalId: z.uuid(),
          requestId: z.uuid(),
          origin: z.string(),
          storeId: z.uuid(),
          grantId: id,
          token: z.string().regex(/^[a-f0-9]{64}$/),
          expiresAt: z.iso.datetime(),
          scopes: scopeSchema,
        })
        .strict()
        .parse(JSON.parse(Buffer.from(deliveryCode.slice(6), "base64url").toString("utf8")));
    } catch {
      throw new AppError("Le code d’autorisation n’est pas valide.", 400);
    }
    const link = await prisma.operatorLink.findFirst({
      where: { actorId: actor.id, requestId: delivery.requestId },
    });
    if (
      !link ||
      link.grantId ||
      delivery.portalId !== config.instanceId ||
      delivery.origin !== link.origin ||
      Date.parse(delivery.expiresAt) <= Date.now() ||
      Date.parse(delivery.expiresAt) > Date.now() + 3600000
    )
      throw new AppError("Ce code ne correspond pas à une demande active de votre compte.", 409);
    const metadata = await queryStore(
      { ...link, storeId: delivery.storeId },
      delivery.scopes[0],
      delivery.token,
      delivery.grantId,
    );
    if (
      metadata.storeId !== delivery.storeId ||
      metadata.grantId !== delivery.grantId ||
      metadata.operatorId !== actor.id ||
      metadata.requestId !== link.requestId ||
      new Date(metadata.expiresAt).toISOString() !== delivery.expiresAt ||
      JSON.stringify([...metadata.scopes].sort()) !== JSON.stringify([...delivery.scopes].sort())
    )
      throw new AppError("La boutique n’a pas confirmé cette autorisation.", 403);
    await prisma.$transaction(async (tx) => {
      await currentOperator(tx, req as AuthRequest);
      const saved = await tx.operatorLink.updateMany({
        where: { id: link.id, actorId: actor.id, grantId: null },
        data: {
          storeId: delivery.storeId,
          grantId: delivery.grantId,
          tokenCiphertext: encryptDeskcommValue(delivery.token),
          grantExpiresAt: new Date(delivery.expiresAt),
          scopes: metadata.scopes,
        },
      });
      if (saved.count !== 1)
        throw new AppError("Cette demande a déjà été connectée. Actualisez la liste.", 409);
      await tx.supportAudit.create({
        data: {
          grantId: delivery.grantId,
          storeId: delivery.storeId,
          actorId: actor.id,
          actorName: actor.email,
          action: "CONNECTED",
        },
      });
    });
    res.json({ success: true });
  });
  api.post("/stores/:id/read", async (req, res) => {
    const actor = (req as AuthRequest).user!,
      linkId = id.parse(req.params.id),
      { resource } = z
        .object({ resource: z.enum(supportScopes) })
        .strict()
        .parse(req.body);
    const link = await prisma.operatorLink.findFirst({ where: { id: linkId, actorId: actor.id } });
    if (
      !link?.tokenCiphertext ||
      !link.grantId ||
      !link.grantExpiresAt ||
      link.grantExpiresAt <= new Date() ||
      !link.scopes.includes(resource)
    )
      throw new AppError("Demandez une autorisation active pour cette rubrique.", 403);
    let data;
    try {
      data = await queryStore(
        link,
        resource,
        decryptDeskcommValue(link.tokenCiphertext),
        link.grantId,
      );
    } catch (error) {
      if (error instanceof AppError && error.status === 403)
        await prisma.operatorLink.updateMany({
          where: { id: link.id, actorId: actor.id },
          data: { tokenCiphertext: null },
        });
      throw error;
    }
    if (
      data.storeId !== link.storeId ||
      data.grantId !== link.grantId ||
      data.resource !== resource ||
      data.operatorId !== actor.id ||
      data.requestId !== link.requestId ||
      Date.parse(data.expiresAt) <= Date.now()
    )
      throw new AppError("La réponse ne correspond pas à cette boutique.", 502);
    await prisma.$transaction(
      async (tx) => {
        await currentOperator(tx, req as AuthRequest);
        await tx.supportAudit.create({
          data: {
            grantId: link.grantId,
            storeId: link.storeId,
            actorId: actor.id,
            actorName: actor.email,
            action: "READ_PROXY",
            resource,
          },
        });
      },
      { isolationLevel: "ReadCommitted" },
    );
    res.json({ success: true, data });
  });
  api.get("/history", async (req, res) => {
    const { before } = z.object({ before: id.optional() }).strict().parse(req.query),
      actor = (req as AuthRequest).user!;
    const cursor = before
      ? await prisma.supportAudit.findFirst({ where: { id: before, actorId: actor.id } })
      : null;
    if (before && !cursor) throw new AppError("Rechargez l’historique.", 409);
    const rows = await prisma.supportAudit.findMany({
      where: {
        actorId: actor.id,
        ...(cursor
          ? {
              OR: [
                { createdAt: { lt: cursor.createdAt } },
                { createdAt: cursor.createdAt, id: { lt: cursor.id } },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 51,
    });
    res.json({
      success: true,
      data: { items: rows.slice(0, 50), nextCursor: rows.length > 50 ? rows[49].id : null },
    });
  });
  app.use("/api/operator", api);
  app.use("/api", (_req, res) =>
    res.status(404).json({ success: false, error: "Route indisponible sur le portail opérateur." }),
  );
  const root = options.staticRoot ?? path.resolve(__dirname, "../../../operator/public");
  app.use(express.static(root, { dotfiles: "deny", index: "index.html" }));
  app.use(errorMiddleware);
  return app;
}
