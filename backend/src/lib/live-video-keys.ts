import net from "node:net";
import { z } from "zod";
import type { AuthRequest } from "../middleware/auth.middleware";
import { prisma } from "./prisma";
import { lockTeam } from "./team-access";
import { currentMfaAccount, consumeMfa, factorResult } from "./admin-mfa";
import { AppError } from "../middleware/error.middleware";
import { liveVideoConfiguration } from "./live-video";

type Actor = NonNullable<AuthRequest["user"]>;
const version = z.string().regex(/^[a-f0-9]{64}$/);
const metadata = z.object({ revision: version, rotatedAt: z.string().datetime().nullable() });
const credentials = {
  currentPassword: z.string().min(1).max(128),
  code: z.string().trim().min(1).max(80).optional(),
  expectedRevision: version,
};
export const liveKeySchema = z.object(credentials).strict();
export const liveRotateSchema = z
  .object({ ...credentials, operationId: z.string().uuid(), confirm: z.literal(true) })
  .strict();
function socketPath() {
  const path = process.env.IMAD_LIVE_KEY_SOCKET;
  const isolatedTest =
    process.env.NODE_ENV === "test" &&
    process.env.INTEGRATION_TEST_MODE === "true" &&
    /^\/tmp\/imad-live-key-[A-Za-z0-9-]+\/broker\.sock$/.test(path ?? "");
  if (
    !liveVideoConfiguration().mediamtxAvailable ||
    !path ||
    (!/^\/run\/[a-z0-9-]+\/broker\.sock$/.test(path) && !isolatedTest)
  )
    throw new AppError("La gestion de la clé vidéo n’est pas activée pour cette boutique.", 409);
  return path;
}
async function broker(input: Record<string, unknown>) {
  const socket = socketPath();
  return await new Promise<Record<string, unknown>>((resolve, reject) => {
    const client = net.createConnection({ path: socket });
    let size = 0,
      content = "",
      finished = false;
    const stop = (error?: Error, data?: Record<string, unknown>) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      client.destroy();
      if (error) reject(error);
      else resolve(data!);
    };
    const timer = setTimeout(
      () =>
        stop(
          new AppError(
            "Le résultat de la gestion vidéo est incertain. Actualisez avant de réessayer.",
            503,
          ),
        ),
      35000,
    );
    client.on("connect", () =>
      client.write(JSON.stringify({ ...input, path: process.env.IMAD_LIVE_MEDIAMTX_PATH }) + "\n"),
    );
    client.on("data", (chunk) => {
      size += chunk.length;
      if (size > 8192) return stop(new AppError("Réponse du service vidéo invalide.", 503));
      content += chunk.toString("utf8");
      if (!content.includes("\n")) return;
      try {
        const value = JSON.parse(content.trim());
        if (!value.ok) {
          if (value.error === "CONFLICT")
            return stop(new AppError("La clé a changé. Actualisez les réglages vidéo.", 409));
          return stop(
            new AppError(
              "Le service des clés vidéo est indisponible. Actualisez avant de réessayer.",
              503,
            ),
          );
        }
        stop(undefined, value.data);
      } catch {
        stop(new AppError("Réponse du service vidéo invalide.", 503));
      }
    });
    client.on("error", () =>
      stop(new AppError("Le service des clés vidéo est indisponible.", 503)),
    );
    client.on("end", () => {
      if (!finished)
        stop(
          new AppError(
            "Le résultat de la gestion vidéo est incertain. Actualisez avant de réessayer.",
            503,
          ),
        );
    });
  });
}
export async function liveKeyStatus(actor: Actor) {
  const mfa = await prisma.adminMfa.findUnique({
    where: { userId: actor.id },
    select: { enabledAt: true },
  });
  if (actor.role !== "ADMIN")
    return { canManage: false, configured: false, mfaEnabled: !!mfa?.enabledAt };
  if (!process.env.IMAD_LIVE_KEY_SOCKET)
    return { canManage: true, configured: false, mfaEnabled: !!mfa?.enabledAt };
  const value = metadata.parse(await broker({ action: "status" }));
  return { ...value, canManage: true, configured: true, mfaEnabled: !!mfa?.enabledAt };
}
async function prove(actor: Actor, input: z.infer<typeof liveKeySchema>, action: string) {
  if (actor.role !== "ADMIN") throw new AppError("Clé réservée à l’administrateur.", 403);
  socketPath();
  const factor = await prisma.$transaction(
    async (tx) => {
      await lockTeam(tx, actor);
      await currentMfaAccount(tx, actor, input.currentPassword);
      const state = await tx.adminMfa.findUnique({ where: { userId: actor.id } });
      if (state?.enabledAt) {
        if (!input.code)
          throw new AppError("Saisissez le code de l’application ou un code de secours.", 400);
        const result = await consumeMfa(tx, state, input.code);
        if (result !== "ok") return result;
      }
      await tx.accessEvent.create({ data: { actorId: actor.id, action } });
      return "ok" as const;
    },
    { isolationLevel: "ReadCommitted" },
  );
  factorResult(factor);
}
export async function readLiveKey(actor: Actor, raw: unknown) {
  const input = liveKeySchema.parse(raw);
  await prove(actor, input, "LIVE_VIDEO_KEY_REVEAL_REQUESTED");
  const data = await broker({
    action: "reveal",
    expectedRevision: input.expectedRevision,
    actorId: actor.id,
  });
  const value = metadata
    .extend({ token: z.string().regex(/^[a-z0-9][a-z0-9-]{2,63}:[a-f0-9]{64}$/) })
    .parse(data);
  if (
    value.revision !== input.expectedRevision ||
    value.token.split(":")[0] !== process.env.IMAD_LIVE_MEDIAMTX_PATH
  )
    throw new AppError("La clé a changé. Actualisez les réglages vidéo.", 409);
  await prisma.$transaction(async (tx) => {
    await lockTeam(tx, actor);
    await tx.accessEvent.create({ data: { actorId: actor.id, action: "LIVE_VIDEO_KEY_REVEALED" } });
  });
  return value;
}
export async function rotateLiveKey(actor: Actor, raw: unknown) {
  const input = liveRotateSchema.parse(raw);
  await prove(actor, input, "LIVE_VIDEO_KEY_ROTATION_REQUESTED");
  const data = metadata.parse(
    await broker({
      action: "rotate",
      expectedRevision: input.expectedRevision,
      operationId: input.operationId,
      actorId: actor.id,
    }),
  );
  await prisma.$transaction(async (tx) => {
    await lockTeam(tx, actor);
    await tx.accessEvent.create({ data: { actorId: actor.id, action: "LIVE_VIDEO_KEY_ROTATED" } });
  });
  return data;
}
