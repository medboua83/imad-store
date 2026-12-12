import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authenticate, requirePermission, type AuthRequest } from "../middleware/auth.middleware";
import { canAdmin } from "@imad-store/shared";
import {
  liveAction,
  liveAdmin,
  liveCreate,
  livePublic,
  pinLiveCheckout,
} from "../lib/live-shopping";
import { liveAudience, updateLivePresence } from "../lib/live-presence";
import { liveVideoConfiguration } from "../lib/live-video";

export const liveShoppingRoutes = Router();
liveShoppingRoutes.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});
liveShoppingRoutes.get("/active", async (_req, res) =>
  res.json({ success: true, data: await livePublic() }),
);
liveShoppingRoutes.get("/video", authenticate, requirePermission("content.manage"), (_req, res) =>
  res.json({ success: true, data: liveVideoConfiguration() }),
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
      data: (await liveAdmin(statistics)).map((s) => ({ ...s, audience: liveAudience(s.id) })),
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
  const data = await livePublic(req.params.id);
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
