import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  authenticate,
  requirePermission,
  requireAdmin,
  type AuthRequest,
} from "../middleware/auth.middleware";
import { canAdmin } from "@imad-store/shared";
import {
  liveAction,
  liveAdmin,
  liveCreate,
  livePublic,
  pinLiveCheckout,
} from "../lib/live-shopping";
import { liveAudience, updateLivePresence } from "../lib/live-presence";
import { videoStatus } from "../lib/live-viewers";
import { adaptivePort, liveVideoConfiguration } from "../lib/live-video";
import { liveKeyStatus, readLiveKey, rotateLiveKey } from "../lib/live-video-keys";

export const liveShoppingRoutes = Router();
liveShoppingRoutes.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});
async function publicSession(id?: string) {
  const session = await livePublic(id);
  if (!session || session.status !== "LIVE" || session.videoProvider !== "MEDIAMTX") return session;
  return {
    ...session,
    adaptive: !!session.mediaPlayerUrl && !!adaptivePort(),
    ...(await videoStatus(session)),
  };
}
liveShoppingRoutes.get("/active", async (_req, res) =>
  res.json({ success: true, data: await publicSession() }),
);
liveShoppingRoutes.get("/video", authenticate, requirePermission("content.manage"), (_req, res) =>
  res.json({ success: true, data: liveVideoConfiguration() }),
);
const keyLimit = rateLimit({
  windowMs: 15 * 60000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) =>
    res.status(429).json({ success: false, error: "Trop d’essais. Réessayez dans 15 minutes." }),
});
liveShoppingRoutes.get(
  "/video/key",
  authenticate,
  requirePermission("content.manage"),
  async (req, res) =>
    res.json({ success: true, data: await liveKeyStatus((req as AuthRequest).user!) }),
);
liveShoppingRoutes.post(
  "/video/key/reveal",
  authenticate,
  requireAdmin,
  keyLimit,
  async (req, res) =>
    res.json({ success: true, data: await readLiveKey((req as AuthRequest).user!, req.body) }),
);
liveShoppingRoutes.post(
  "/video/key/rotate",
  authenticate,
  requireAdmin,
  keyLimit,
  async (req, res) =>
    res.json({ success: true, data: await rotateLiveKey((req as AuthRequest).user!, req.body) }),
);
liveShoppingRoutes.get(
  "/sessions",
  authenticate,
  requirePermission("content.manage"),
  async (req, res) => {
    const access = (req as AuthRequest).user!;
    const statistics = canAdmin(access, "orders.read") || canAdmin(access, "analytics.read");
    res.json({
      success: true,
      data: await Promise.all(
        (await liveAdmin(statistics)).map(async (s) => ({
          ...s,
          audience: liveAudience(s.id),
          adaptive: s.status === "LIVE" && s.videoProvider === "MEDIAMTX" && !!adaptivePort(),
          videoViewers: (await videoStatus(s)).videoViewers,
        })),
      ),
    });
  },
);
liveShoppingRoutes.post(
  "/sessions",
  authenticate,
  requirePermission("content.manage"),
  async (req, res) => res.status(201).json({ success: true, data: await liveCreate(req.body) }),
);
liveShoppingRoutes.post(
  "/sessions/:id/action",
  authenticate,
  requirePermission("content.manage"),
  async (req, res) => res.json({ success: true, data: await liveAction(req.params.id, req.body) }),
);
liveShoppingRoutes.get("/:id", async (req, res) => {
  const data = await publicSession(req.params.id);
  res.status(data ? 200 : 404).json({ success: !!data, data });
});
liveShoppingRoutes.post(
  "/:id/checkout",
  rateLimit({ windowMs: 60000, limit: 30, standardHeaders: true, legacyHeaders: false }),
  async (req, res) =>
    res.json({ success: true, data: await pinLiveCheckout(req.params.id, req.body) }),
);
liveShoppingRoutes.post(
  "/:id/presence",
  rateLimit({ windowMs: 60000, limit: 240, standardHeaders: true, legacyHeaders: false }),
  async (req, res) => {
    await updateLivePresence(req.params.id, req);
    res.status(204).end();
  },
);
