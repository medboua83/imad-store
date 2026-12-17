import type { Request } from "express";
import { metaPurchaseId, metaServerNotice, purchaseUsdValue } from "@imad-store/shared";
import { hasAdminCookie } from "./admin-cookies";

type Settings = { metaPixelEnabled: boolean; metaPixelId: string | null; metaPixelMadPerUsd?: number | null };
type Receipt = { id: string; createdAt: Date; totalAmount: number };

// Separate credentials per deployment. Never fall back to the Media Buyer read token.
export function metaServerEnabled(settings: Settings | null) {
    const env = process.env;
    return Boolean(settings?.metaPixelEnabled && settings.metaPixelId &&
        /^\d{5,25}$/.test(settings.metaPixelId) && settings.metaPixelId === env.META_CAPI_PIXEL_ID &&
        purchaseUsdValue(1, settings.metaPixelMadPerUsd) !== null &&
        env.META_CAPI_ENABLED === "true" && env.META_CAPI_ACCESS_TOKEN?.trim() &&
        env.IMAD_DEMO_MODE !== "true" && env.INTEGRATION_TEST_MODE !== "true" &&
        env.SITE_URL && /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\/?$/i.test(env.SITE_URL));
}

function identifier(req: Request, name: string, format: RegExp) {
    const parts = (req.headers.cookie || "").split(";").map(c => c.trim()).filter(c => c.startsWith(name + "="));
    const value = parts.length === 1 ? parts[0].slice(name.length + 1) : "";
    return format.test(value) ? value : undefined;
}

// Only called for a newly committed website order, never on delivery or idempotent replay.
export async function sendMetaPurchase(req: Request, input: unknown, settings: Settings | null,
    order: Receipt, send: typeof fetch = fetch) {
    try {
        if (!settings || !metaServerEnabled(settings) || !input || typeof input !== "object") return;
        const consent = input as Record<string, unknown>;
        const origin = new URL(process.env.SITE_URL!).origin;
        const now = Date.now();
        const ua = req.header("User-Agent");
        if (consent.version !== metaServerNotice || consent.pixelId !== settings.metaPixelId ||
            typeof consent.at !== "number" || !Number.isSafeInteger(consent.at) ||
            consent.at > now || now - consent.at >= 180 * 86400_000 ||
            (consent.path !== "/checkout" && consent.path !== "/live") ||
            req.header("Origin") !== origin || req.header("Sec-Fetch-Site") !== "same-origin" ||
            req.headers.authorization || hasAdminCookie(req) || !ua || ua.length > 512 ||
            req.header("DNT") === "1" || req.header("Sec-GPC") === "1" ||
            req.header("X-Analytics-Test") === "1") return;
        const fbp = identifier(req, "_fbp", /^fb\.\d\.\d{13}\.\d{1,25}$/);
        const fbc = identifier(req, "_fbc", /^fb\.\d\.\d{13}\.[A-Za-z0-9_-]{8,512}$/);
        if (!fbp && !fbc) return;
        const value = purchaseUsdValue(order.totalAmount, settings.metaPixelMadPerUsd);
        if (value === null) return;
        const response = await send("https://graph.facebook.com/v26.0/" + settings.metaPixelId + "/events", {
            method: "POST", redirect: "error", signal: AbortSignal.timeout(3500),
            headers: { Authorization: "Bearer " + process.env.META_CAPI_ACCESS_TOKEN!.trim(), "Content-Type": "application/json" },
            body: JSON.stringify({ data: [{
                event_name: "Purchase", event_id: metaPurchaseId(order.id),
                event_time: Math.floor(order.createdAt.getTime() / 1000),
                action_source: "website", event_source_url: origin + consent.path,
                user_data: { client_user_agent: ua, fbp, fbc }, custom_data: { currency: "USD", value },
            }] }),
        });
        if (!response.ok || (await response.json() as { events_received?: number }).events_received !== 1)
            console.warn("Meta purchase not acknowledged", response.status);
    } catch {
        console.warn("Meta purchase unavailable");
    }
}
