import { createHmac, timingSafeEqual } from "node:crypto";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { isAmbiguousSize } from "@imad-store/shared";
import { prisma } from "./prisma";
import { publicProductVisibility } from "./public-product-visibility";
import { storeIdentity } from "./store-installation";
import { AppError } from "../middleware/error.middleware";
import { assertLiveVideo, liveVideoConfiguration } from "./live-video";

export const liveId = z.string().regex(/^[a-f0-9]{24}$/);
const definition = z
  .object({
    title: z.string().trim().min(3).max(120),
    productIds: z
      .array(liveId)
      .min(1)
      .max(30)
      .refine((ids) => new Set(ids).size === ids.length),
    // Only the public YouTube video ID. No stream key, arbitrary iframe HTML or server fetch.
    videoId: z.union([z.literal(""), z.string().regex(/^[a-zA-Z0-9_-]{11}$/)]).default(""),
    videoProvider: z.enum(["YOUTUBE", "MEDIAMTX"]).default("YOUTUBE"),
    scheduledAt: z.string().datetime().nullable().default(null),
  })
  .strict();
const include = { presentations: { orderBy: { revision: "desc" as const }, take: 1 } };
export async function livePublic(id?: string) {
  const session = await prisma.liveSession.findFirst({
    where: id ? { id: liveId.parse(id), status: { not: "DRAFT" } } : { status: "LIVE" },
    include,
  });
  if (!session) return null;
  const presentation = session.presentations[0] ?? null;
  const found =
    presentation && session.status === "LIVE"
      ? await prisma.product.findFirst({
          where: { ...publicProductVisibility(), id: presentation.productId },
          select: {
            id: true,
            slug: true,
            reference: true,
            nameFr: true,
            nameAr: true,
            nameEn: true,
            price: true,
            quantityDiscounts: true,
            images: true,
            colorPhotos: true,
            freeShipping: true,
            variants: true,
          },
        })
      : null;
  const product = found
    ? { ...found, variants: found.variants.filter((v) => !isAmbiguousSize(v.size)) }
    : null;
  return {
    id: session.id,
    title: session.title,
    status: session.status,
    videoId: session.videoId,
    videoProvider: session.videoProvider,
    mediaPlayerUrl:
      session.videoProvider === "MEDIAMTX" && session.status === "LIVE"
        ? liveVideoConfiguration().playerUrl
        : null,
    scheduledAt: session.scheduledAt,
    startedAt: session.startedAt,
    endedAt: session.endedAt,
    revision: session.revision,
    presentationId: presentation?.id ?? null,
    product,
  };
}

export async function liveCreate(input: unknown) {
  const data = definition.parse(input);
  assertLiveVideo(data.videoProvider, data.videoId);
  return prisma.$transaction(async (tx) => {
    await assertProducts(tx, data.productIds);
    return tx.liveSession.create({
      data: {
        ...data,
        videoId: data.videoId || null,
        scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
        status: data.scheduledAt ? "SCHEDULED" : "DRAFT",
      },
    });
  });
}
async function assertProducts(tx: Prisma.TransactionClient, ids: string[]) {
  const count = await tx.product.count({
    where: { ...publicProductVisibility(), id: { in: ids } },
  });
  if (count !== ids.length)
    throw new AppError("Choisissez uniquement des produits publiés avec une photo.", 409);
}

export async function liveAction(id: string, input: unknown) {
  liveId.parse(id);
  const data = z
    .object({
      action: z.enum(["START", "NEXT", "PREVIOUS", "SELECT", "END", "EDIT"]),
      expectedRevision: z.number().int().nonnegative(),
      definition: definition.optional(),
      productId: liveId.optional(),
    })
    .strict()
    .refine(
      (d) => (d.action === "SELECT") === (d.productId !== undefined),
      "Produit requis uniquement pour une sélection directe",
    )
    .parse(input);
  return prisma.$transaction(async (tx) => {
    const session = await tx.liveSession.findUnique({ where: { id } });
    if (!session) throw new AppError("Live introuvable.", 404);
    if (session.revision !== data.expectedRevision)
      throw new AppError("La régie a changé. Actualisez avant de réessayer.", 409);
    const revision = session.revision + 1;
    let patch: Prisma.LiveSessionUpdateManyMutationInput = { revision };
    let index = session.currentIndex;
    if (data.action === "EDIT") {
      if (["LIVE", "ENDED"].includes(session.status) || !data.definition)
        throw new AppError("Seul un live non commencé peut être modifié.", 409);
      await assertProducts(tx, data.definition.productIds);
      assertLiveVideo(data.definition.videoProvider, data.definition.videoId);
      patch = {
        ...patch,
        ...data.definition,
        videoId: data.definition.videoId || null,
        scheduledAt: data.definition.scheduledAt ? new Date(data.definition.scheduledAt) : null,
        status: data.definition.scheduledAt ? "SCHEDULED" : "DRAFT",
      };
    } else if (data.action === "START") {
      if (!["DRAFT", "SCHEDULED"].includes(session.status))
        throw new AppError("Ce live ne peut pas être démarré.", 409);
      await assertProducts(tx, session.productIds);
      assertLiveVideo(session.videoProvider, session.videoId);
      index = 0;
      patch = {
        ...patch,
        status: "LIVE",
        activeSlot: "live",
        startedAt: new Date(),
        currentIndex: index,
      };
    } else {
      if (session.status !== "LIVE") throw new AppError("Ce live n’est pas en cours.", 409);
      if (data.action === "END")
        patch = { ...patch, status: "ENDED", activeSlot: null, endedAt: new Date() };
      else {
        index =
          data.action === "SELECT"
            ? session.productIds.indexOf(data.productId!)
            : index + (data.action === "NEXT" ? 1 : -1);
        if (index < 0 || index >= session.productIds.length)
          throw new AppError("Fin de la sélection.", 409);
        await assertProducts(tx, [session.productIds[index]]);
        if (data.action === "SELECT" && index === session.currentIndex)
          return tx.liveSession.findUniqueOrThrow({ where: { id }, include });
        patch.currentIndex = index;
      }
    }
    const changed = await tx.liveSession.updateMany({
      where: { id, revision: data.expectedRevision },
      data: patch,
    });
    if (!changed.count)
      throw new AppError("La régie a changé. Actualisez avant de réessayer.", 409);
    if (["START", "NEXT", "PREVIOUS", "SELECT"].includes(data.action)) {
      const product = await tx.product.findUniqueOrThrow({
        where: { id: session.productIds[index] },
      });
      await tx.livePresentation.create({
        data: {
          sessionId: id,
          productId: product.id,
          productName: product.nameFr,
          productReference: product.reference,
          revision,
        },
      });
    }
    return tx.liveSession.findUniqueOrThrow({ where: { id }, include });
  });
}

const tokenPayload = z
  .object({
    purpose: z.literal("live-checkout-v1"),
    store: z.string(),
    sessionId: liveId,
    presentationId: liveId,
    productId: liveId,
    expires: z.number().int(),
  })
  .strict();
function signingKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new AppError("Clé de boutique indisponible.", 503);
  return createHmac("sha256", secret).update("imad:live-checkout:v1").digest();
}
const instance = () => storeIdentity()?.storeId ?? "legacy-store";
export async function pinLiveCheckout(id: string, input: unknown) {
  liveId.parse(id);
  const { presentationId } = z.object({ presentationId: liveId }).strict().parse(input);
  const session = await livePublic(id);
  if (
    !session ||
    session.status !== "LIVE" ||
    session.presentationId !== presentationId ||
    !session.product
  )
    throw new AppError("Le produit présenté a changé. Consultez la sélection actuelle.", 409);
  const expires = Date.now() + 20 * 60000;
  const encoded = Buffer.from(
    JSON.stringify({
      purpose: "live-checkout-v1",
      store: instance(),
      sessionId: id,
      presentationId,
      productId: session.product.id,
      expires,
    }),
  ).toString("base64url");
  return {
    token: encoded + "." + createHmac("sha256", signingKey()).update(encoded).digest("base64url"),
    expiresAt: new Date(expires).toISOString(),
    product: session.product,
  };
}
/** Executed in the SAME serializable transaction that reserves stock and creates the order. */
export async function liveForOrder(
  tx: Prisma.TransactionClient,
  token: string | undefined,
  items: { productId: string }[],
) {
  if (!token) return {};
  let payload: z.infer<typeof tokenPayload>;
  try {
    const [encoded, signature, extra] = token.split(".");
    const received = Buffer.from(signature ?? "", "base64url");
    const expected = createHmac("sha256", signingKey()).update(encoded).digest();
    if (extra || received.length !== expected.length || !timingSafeEqual(received, expected))
      throw new Error();
    payload = tokenPayload.parse(JSON.parse(Buffer.from(encoded, "base64url").toString()));
    if (payload.expires <= Date.now() || payload.store !== instance()) throw new Error();
  } catch {
    throw new AppError("Votre sélection live a expiré. Choisissez à nouveau le produit.", 409);
  }
  const presentation = await tx.livePresentation.findUnique({
    where: { id: payload.presentationId },
  });
  if (
    !presentation ||
    presentation.sessionId !== payload.sessionId ||
    presentation.productId !== payload.productId ||
    !items.length ||
    items.some((item) => item.productId !== payload.productId)
  )
    throw new AppError("La commande ne correspond pas au produit choisi dans le live.", 409);
  await assertProducts(tx, [payload.productId]);
  return { liveSessionId: payload.sessionId, livePresentationId: payload.presentationId };
}

export async function liveAdmin(withStatistics: boolean) {
  const sessions = await prisma.liveSession.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { presentations: { orderBy: { revision: "asc" } } },
  });
  const productLabels = await prisma.product.findMany({
    where: { id: { in: [...new Set(sessions.flatMap((s) => s.productIds))] } },
    select: { id: true, nameFr: true, reference: true, images: true, price: true },
  });
  // Aggregate only, no customer data returned. A delivered order is never assumed paid.
  const groups = withStatistics
    ? await prisma.order.groupBy({
        by: ["liveSessionId", "status", "paymentStatus"],
        where: { liveSessionId: { in: sessions.map((s) => s.id) }, deletedAt: null },
        _count: { _all: true },
        _sum: { totalAmount: true },
      })
    : [];
  return sessions.map((session) => {
    const stats = { orders: 0, delivered: 0, cancelled: 0, orderedAmount: 0, paidAmount: 0 };
    for (const group of groups.filter((g) => g.liveSessionId === session.id)) {
      stats.orders += group._count._all;
      stats.orderedAmount += group._sum.totalAmount ?? 0;
      if (group.paymentStatus === "PAID") stats.paidAmount += group._sum.totalAmount ?? 0;
      if (group.status === "DELIVERED") stats.delivered += group._count._all;
      if (group.status === "CANCELLED") stats.cancelled += group._count._all;
    }
    return {
      ...session,
      stats: withStatistics ? stats : null,
      productLabels: productLabels
        .filter((p) => session.productIds.includes(p.id))
        .map((p) => ({
          id: p.id,
          nameFr: p.nameFr,
          reference: p.reference,
          image: p.images[0] ?? null,
          price: p.price,
        })),
    };
  });
}
