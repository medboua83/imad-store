import { z } from "zod";
import type { Request } from "express";
import { prisma } from "./prisma";
import { hasAdminCookie } from "./admin-cookies";
import { liveId } from "./live-shopping";
import { AppError } from "../middleware/error.middleware";
// Optional opt-in, memory only, no IP/contact/cookie persisted. Not an Instagram audience counter.
const leases = new Map<string, { session: string; until: number }>();
function purge(now: number) {
  for (const [key, lease] of leases) if (lease.until <= now) leases.delete(key);
}
export function liveAudience(session: string) {
  const now = Date.now();
  purge(now);
  return {
    optedInPages: [...leases.values()].filter((v) => v.session === session).length,
    measuredAt: new Date(now).toISOString(),
  };
}
export async function updateLivePresence(id: string, req: Request) {
  liveId.parse(id);
  const input = z
    .object({ pageId: z.string().uuid(), consent: z.boolean() })
    .strict()
    .parse(req.body);
  const key = id + ":" + input.pageId,
    now = Date.now();
  purge(now);
  if (
    !input.consent ||
    req.get("DNT") === "1" ||
    req.get("Sec-GPC") === "1" ||
    req.get("Authorization") ||
    hasAdminCookie(req)
  ) {
    leases.delete(key);
    return;
  }
  if (
    !(await prisma.liveSession.findFirst({ where: { id, status: "LIVE" }, select: { id: true } }))
  )
    throw new AppError("Live terminé.", 409);
  if (leases.size >= 5000 && !leases.has(key))
    throw new AppError("Comptage temporairement indisponible.", 503);
  leases.set(key, { session: id, until: now + 45000 });
}
