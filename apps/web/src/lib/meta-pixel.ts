import { purchaseUsdValue, metaPurchaseId, metaServerNotice } from "@imad-store/shared";
import { campaignConsent, campaignAllowed } from "./campaign-attribution";
export { purchaseUsdValue };

type Pixel = ((...args: unknown[]) => void) & {
    callMethod?: (...args: unknown[]) => void;
    queue: unknown[][];
    push?: Pixel;
    loaded: boolean;
    version: string;
    disablePushState?: boolean;
};
declare global {
    interface Window {
        fbq?: Pixel;
        _fbq?: Pixel;
    }
}
let config: { enabled: boolean; id: string; madPerUsd?: number | null } = { enabled: false, id: "" };
const initialized = new Set<string>();
const purchases = new Set<string>();
let lastPage = "";
export function pixelExcluded() {
    return !campaignAllowed();
}
function consentKey() {
    return `imad-meta-consent:${config.id}`;
}
export function pixelConsent(): string | null {
    try {
        return localStorage.getItem(consentKey());
    } catch {
        return null;
    }
}
export function configurePixel(enabled: boolean, id: string, madPerUsd?: number | null) {
    if (config.id !== id || config.enabled !== enabled) {
        try { window.fbq?.("consent", "revoke"); } catch { /* SDK blocked */ }
        lastPage = "";
    }
    config = { enabled, id, madPerUsd };
}
export function metaOrderConsent() {
    try {
        const choice = campaignConsent();
        if (!config.enabled || pixelExcluded() || pixelConsent() !== "granted" || !choice?.allowed ||
            localStorage.getItem(consentKey() + ":server") !== String(choice.at)) return;
        return { version: metaServerNotice, at: choice.at, pixelId: config.id,
            path: window.location.pathname === "/live" ? "/live" : "/checkout" };
    } catch { return; }
}
function ready() {
    if (
        !config.enabled ||
        !/^[0-9]{5,25}$/.test(config.id) ||
        pixelExcluded() ||
        pixelConsent() !== "granted" || !campaignConsent()?.allowed
    )
        return false;
    if (!window.fbq) {
        const pixel: Pixel = Object.assign(
            (...args: unknown[]) => {
                if (pixel.callMethod) pixel.callMethod(...args);
                else pixel.queue.push(args);
            },
            // The pathname effect owns page views; disable SDK history tracking before loading it.
            { queue: [] as unknown[][], loaded: true, version: "2.0", disablePushState: true },
        );
        pixel.push = pixel;
        window.fbq = pixel;
        window._fbq = pixel;
        const script = document.createElement("script");
        script.async = true;
        script.src = "https://connect.facebook.net/en_US/fbevents.js";
        document.head.appendChild(script);
    }
    window.fbq("consent", "grant");
    if (!initialized.has(config.id)) {
        window.fbq("set", "autoConfig", false, config.id);
        window.fbq("init", config.id);
        initialized.add(config.id);
    }
    return true;
}
export function choosePixelConsent(allowed: boolean, server = false) {
    if (!allowed) {
        try { window.fbq?.("consent", "revoke"); } catch { /* SDK blocked */ }
        lastPage = "";
    }
    try {
        localStorage.setItem(consentKey(), allowed ? "granted" : "denied");
        const at = campaignConsent()?.at;
        if (allowed && server && at) localStorage.setItem(consentKey() + ":server", String(at));
        else localStorage.removeItem(consentKey() + ":server");
    } catch { /* Storage unavailable. */ }
}
type ViewedProduct = { slug: string; name: string; price: number };
let currentProduct: ViewedProduct | undefined;
let viewed = "";
function viewProduct() {
    const p = currentProduct;
    if (!p || viewed === lastPage || lastPage !== "/products/" + p.slug ||
        window.location.pathname !== lastPage || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug) ||
        !Number.isFinite(p.price) || p.price < 0 || !ready()) return;
    const usd = purchaseUsdValue(p.price, config.madPerUsd);
    window.fbq!("trackSingle", config.id, "ViewContent", {
        content_ids: [p.slug], content_type: "product", content_name: p.name.slice(0, 150),
        value: usd ?? p.price, currency: usd === null ? "MAD" : "USD",
    });
    viewed = lastPage;
}
// Either the product or the layout can hydrate first. Only the matching mounted product may fire.
export function registerMetaProduct(product: ViewedProduct) {
    currentProduct = product;
    try { viewProduct(); } catch { /* Optional SDK */ }
    return () => { if (currentProduct === product) currentProduct = undefined; };
}
export function metaPage(path: string) {
    try {
        if (!ready() || path === lastPage) return;
        lastPage = path;
        window.fbq!("trackSingle", config.id, "PageView");
        viewed = "";
        viewProduct();
        if (path === "/checkout") window.fbq!("trackSingle", config.id, "InitiateCheckout");
    } catch {
        /* A blocked advertising script must not affect the store. */
    }
}
export function metaAddToCart(slug: string, quantity: number, totalMad: number) {
    try {
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
            !Number.isSafeInteger(quantity) || quantity < 1 ||
            !Number.isFinite(totalMad) || totalMad < 0 || !ready()) return;
        const usd = purchaseUsdValue(totalMad, config.madPerUsd);
        const value = usd ?? Math.round(totalMad * 100) / 100;
        window.fbq!("trackSingle", config.id, "AddToCart", {
            content_type: "product",
            contents: [{ id: slug, quantity, item_price: Math.round(value * 100 / quantity) / 100 }],
            currency: usd === null ? "MAD" : "USD",
            value,
        });
    } catch {
        // An unavailable advertising SDK must never interrupt the cart.
    }
}

export function metaPurchase(orderId: string, value: number) {
    try {
        const key = `imad-meta-purchase:${config.id}:${orderId}`;
        const usdValue = purchaseUsdValue(value, config.madPerUsd);
        if (
            !orderId ||
            usdValue === null ||
            !ready() ||
            purchases.has(key) ||
            localStorage.getItem(key) ||
            sessionStorage.getItem(key)
        )
            return;
        window.fbq!(
            "trackSingle",
            config.id,
            "Purchase",
            { currency: "USD", value: usdValue },
            { eventID: metaPurchaseId(orderId) },
        );
        purchases.add(key);
        localStorage.setItem(key, "1");
        sessionStorage.setItem(key, "1");
    } catch {
        /* Advertising must never interrupt a successful order. */
    }
}
