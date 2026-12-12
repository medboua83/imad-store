import "dotenv/config";
import { startCampaignRetention } from "./lib/campaign-attribution";
import express, { Application } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { receiveDeskcommConfirmation } from "./controllers/deskcomm-status.controller";
import { assertStoreInstallation } from "./lib/store-installation";
import { readOperationalHealth } from "./lib/store-readiness";
import rateLimit from "express-rate-limit";
import { createOrderRateLimiters } from "./middleware/order-rate-limit";
import "express-async-errors";

import { posRoutes } from "./routes/pos.routes";
import { supportRoutes } from "./routes/support.routes";
import { olivraisonRoutes } from "./routes/olivraison.routes";

import { uploadRoutes, uploadDirectory } from "./routes/upload.routes";
import { analyticsRoutes } from "./routes/analytics.routes";
import { mediaBuyerRoutes } from "./routes/media-buyer.routes";
import { aiMediaBuyerServiceRoutes } from "./routes/ai-media-buyer-service.routes";
import { contentRoutes } from "./routes/content.routes";
import { authRoutes } from "./routes/auth.routes";
import { teamRoutes } from "./routes/team.routes";
import { productRoutes } from "./routes/product.routes";
import { categoryRoutes } from "./routes/category.routes";
import { orderRoutes, notificationRoutes } from "./routes/order.routes";
import { paymentRoutes } from "./routes/payment.routes";
import { addressRoutes } from "./routes/address.routes";
import { settingsRoutes } from "./routes/settings.routes";
import { deskcommRoutes } from "./routes/deskcomm.routes";
import { telegramRoutes } from "./routes/telegram.routes";
import { errorMiddleware } from "./middleware/error.middleware";

import { hasAdminCookie } from "./lib/admin-cookies";
import { liveShoppingRoutes } from "./routes/live-shopping.routes";

export const app: Application = express();
// Only opt in behind a local reverse proxy that overwrites X-Forwarded-For.
// Never trust arbitrary internet proxies; direct deployments retain the default.
if (process.env.IMAD_TRUST_LOOPBACK_PROXY === "true") app.set("trust proxy", "loopback");

// ─── Global Middleware ───────────────────────────────────────────────────────
app.use(helmet());
app.use(
    cors({
        origin: (process.env.CORS_ORIGIN ?? "http://localhost:3000").split(","),
        credentials: true,
    }),
);
// Paths/queries may contain personal data or ad parameters; log neither.
app.use(morgan(":method :status :response-time ms"));
if (process.env.NODE_ENV !== "test") startCampaignRetention();
app.use(async (_req, _res, next) => {
    await assertStoreInstallation();
    next();
});

// raw body for Stripe webhooks — must come BEFORE express.json()
app.use("/api/payments/webhook", express.raw({ type: "application/json" }));

// Signed CRM callbacks must retain exact bytes and never use an administrator session.
app.post(
    "/api/integrations/deskcomm/status-callback",
    rateLimit({ windowMs: 60_000, max: 120, standardHeaders: true, legacyHeaders: false }),
    express.raw({ type: "application/json", limit: "128kb" }),
    receiveDeskcommConfirmation,
);
app.use(express.json());

// ─── Health Check ────────────────────────────────────────────────────────────
app.get("/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.get("/", (_req, res) => {
    res.json({ message: "Imad Store API is running. Please use /api for endpoints." });
});

// ─── Routes ──────────────────────────────────────────────────────────────────
const loginRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: "Too many login attempts. Try again later.",
});
app.use("/api/auth/login", loginRateLimiter);
app.use("/api", (req, res, next) => {
    if (req.headers.authorization || hasAdminCookie(req) || !["GET", "HEAD"].includes(req.method))
        res.setHeader("Cache-Control", "private, no-store");
    next();
});
app.use("/api/content", contentRoutes);
app.use("/api/live", liveShoppingRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/media-buyer", mediaBuyerRoutes);
app.use("/api/integrations/ai-media-buyer", aiMediaBuyerServiceRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/team", teamRoutes);
app.use("/api/support", supportRoutes);
app.use("/api/pos", posRoutes);
app.use("/api/uploads", uploadRoutes);
app.use(
    "/uploads",
    (req, res, next) => {
        if (!/^\/[a-f0-9]{64}\.webp$/.test(req.path)) return res.sendStatus(404);
        next();
    },
    express.static(uploadDirectory, { dotfiles: "deny", immutable: true, maxAge: "1y" }),
);
app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/orders", ...createOrderRateLimiters(), orderRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/telegram", telegramRoutes);
app.use("/api/addresses", addressRoutes);
app.use("/api/settings", settingsRoutes);
app.get("/api/operations/health",
    rateLimit({ windowMs: 60_000, max: 60, standardHeaders: true, legacyHeaders: false }),
    async (_req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await readOperationalHealth()); });
app.use("/api/integrations/deskcomm", deskcommRoutes);
app.use("/api/integrations/olivraison", olivraisonRoutes);

// ─── Error Handler ───────────────────────────────────────────────────────────
app.use(errorMiddleware);

export default app;
