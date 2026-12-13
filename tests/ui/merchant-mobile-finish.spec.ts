import { expect, test, type Page } from "@playwright/test";
import { defaultStoreBranding } from "@imad-store/shared";
import { catalogueOperationsRead } from "./catalogue-operations-fixture";
import { writeFile } from "node:fs/promises";

test.setTimeout(60_000);
test.use({ isMobile: true, hasTouch: true, deviceScaleFactor: 1 });

const formats = [
    { name: "iphone-portrait", width: 390, height: 844 },
    { name: "iphone-landscape", width: 844, height: 390 },
    { name: "android-portrait", width: 412, height: 915 },
    { name: "android-landscape", width: 915, height: 412 },
];
const merchants = ["Atelier Démonstration", "دار الأناقة"];
async function fixture(page: Page, brand: string) {
    const writes: string[] = [];
    const key = brand === merchants[0] ? "atelier" : brand === merchants[1] ? "dar" : "imad";
    expect((await page.request.post(`http://127.0.0.1:4000/__fixture/brand/${key}`)).status()).toBe(204);
    await page.addInitScript(() => {
        localStorage.setItem("adminToken", "isolated-merchant-mobile-test");
        localStorage.setItem("imad-admin-language", "fr");
    });
    await page.route("**/api/**", async route => {
        const req = route.request(), path = new URL(req.url()).pathname;
        if (req.method() !== "GET") {
            writes.push(`${req.method()} ${path}`);
            return route.fulfill({ status: 405 });
        }
        if (path.startsWith("/api/auth/")) return route.fulfill({ json: { success: true, data: {
            mode: "cookie", identity: { id: "a".repeat(24), role: "ADMIN", authVersion: 0, permissions: [] },
        } } });
        if (path === "/api/settings") return route.fulfill({ json: { success: true, data: {
            shippingCost: 40, freeShippingMin: 500, codEnabled: true, metaPixelEnabled: false,
            branding: { ...defaultStoreBranding, name: brand,
                ...(brand === merchants[1] ? { primaryColor: "#163c31", accentColor: "#f5dd95" } : {}) },
        } } });
        if (["/api/content", "/api/categories", "/api/products"].includes(path)) return route.fallback();
        const orders = [{ id: "4".repeat(24), customerName: "Client fictif", customerPhone: "+212600000099",
            city: "Rabat", status: "CONFIRMED", paymentMethod: "COD", paymentStatus: "PENDING",
            totalAmount: 230, createdAt: new Date().toISOString(), items: [] }];
        if (await catalogueOperationsRead(route, [], orders)) return;
        const data = path === "/api/orders" ? orders : [];
        return route.fulfill({ json: { success: true, data, total: data.length, unread: 0, totalPages: 1 } });
    });
    return writes;
}
test.afterEach(async ({ request }) => {
    expect((await request.post("http://127.0.0.1:4000/__fixture/brand/imad")).status()).toBe(204);
});
async function noOverflow(page: Page) {
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
}
async function targetSize(page: Page, selector: string) {
    for (const button of await page.locator(selector).all()) {
        if (!await button.isVisible()) continue;
        const box = (await button.boundingBox())!;
        expect(box.width, selector).toBeGreaterThanOrEqual(44);
        expect(box.height, selector).toBeGreaterThanOrEqual(44);
    }
}
for (const format of formats) for (const brand of merchants) {
    test(`${format.name}: merchant ${brand}, navigation and order statuses FR/AR`, async ({ page }, info) => {
        await page.setViewportSize(format);
        const writes = await fixture(page, brand);
        await page.goto("/shop");
        if (process.env.IMAD_DEMO_MODE === "true") await expect(page.locator(".store-demo-notice")).toBeVisible();
        await expect(page.locator(".site-header .brand-text-logo")).toHaveText(brand);
        if (brand === merchants[1]) await expect(page.locator(".brand-theme")).toHaveAttribute("data-custom-primary", "true");
        await expect(page.locator("main")).toContainText(brand);
        await expect(page.locator("body")).not.toContainText("THE IMAD EDIT");
        const measurements = { format, brand, storeHeaderHeight: (await page.locator(".site-header").boundingBox())!.height,
            admin: [] as unknown[] };
        await noOverflow(page);
        await targetSize(page, ".site-header .action");
        const landscape = format.width > format.height;
        if (landscape) {
            expect((await page.locator(".site-header").boundingBox())!.height).toBeLessThanOrEqual(100);
            await expect(page.locator(".desktop-navigation")).toBeVisible();
            await expect(page.locator(".desktop-navigation a")).toHaveCount(5);
        } else {
            await page.getByRole("button", { name: "فتح القائمة", exact: true }).click();
            await expect(page.locator(".menu-eyebrow")).toHaveText(brand);
            await page.screenshot({ animations: "disabled", path: info.outputPath("store-menu.png") });
            await page.keyboard.press("Escape");
        }
        await page.screenshot({ animations: "disabled", path: info.outputPath("store.png") });
        await page.goto("/admin?tab=orders");
        await expect(page.locator(".admin-sidebar .brand-text-logo")).toHaveText(brand);
        expect(await page.locator(".admin-sidebar .brand-text-logo").evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(18);
        await expect(page.locator(".admin-order-card")).toHaveCount(1);
        for (const lang of ["fr", "ar"]) {
            await page.locator(".admin-language-select select").selectOption(lang);
            await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: "instant" }));
            await noOverflow(page);
            await targetSize(page, ".admin-icon-button, .admin-language-select select, .admin-mobile-menu, .order-filter, .daily-controls button, .order-period-filter");
            const hint = page.locator(".order-status-scroll-hint");
            const row = page.locator(".order-quick-filters");
            if (!landscape) {
                await expect(hint).toBeVisible();
                await expect(hint).toContainText(lang === "fr" ? "Faites défiler" : "مرروا أفقياً");
                await expect(row).toHaveAttribute("aria-describedby", await hint.getAttribute("id") as string);
                await row.focus();
                await page.keyboard.press(lang === "fr" ? "End" : "Home");
                // Bringing the final status into view must scroll this row, not the document.
                await row.getByRole("button").last().scrollIntoViewIfNeeded();
                await expect(row.getByRole("button").last()).toBeInViewport();
                await row.getByRole("button").last().click();
                await expect(row.getByRole("button").last()).toHaveAttribute("aria-pressed", "true");
                await row.getByRole("button").first().click();
            } else {
                expect((await page.locator(".admin-sidebar").boundingBox())!.height).toBeLessThanOrEqual(70);
                // Preserve most of the short viewport for content, allowing
                // bilingual notice/font wrapping to vary between devices.
                expect((await page.locator(".admin-main").boundingBox())!.y).toBeLessThan(format.height * 0.45);
                await expect(hint).toBeHidden();
            }
            await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: "instant" }));
            measurements.admin.push({ language: lang, sidebarHeight: (await page.locator(".admin-sidebar").boundingBox())!.height,
                mainY: (await page.locator(".admin-main").boundingBox())!.y,
                statusRow: await row.evaluate(el => ({ width: el.clientWidth, contentWidth: el.scrollWidth })),
                scrollHint: await hint.isVisible() });
            await page.screenshot({ animations: "disabled", path: info.outputPath(`admin-${lang}.png`) });
            await page.locator(".admin-order-card").getByRole("button", { name: lang === "fr" ? "Voir les détails" : "عرض التفاصيل" }).click();
            await expect(page.locator(".order-detail-dialog")).toBeVisible();
            await targetSize(page, ".order-detail-dialog .admin-icon-button");
            await page.keyboard.press("Escape");
            await expect(page.locator(".order-detail-dialog")).toBeHidden();
        }
        await page.locator(".admin-mobile-menu").click();
        await expect(page.locator("#admin-navigation")).toBeVisible();
        await page.locator("#admin-navigation button").last().scrollIntoViewIfNeeded();
        await expect(page.locator("#admin-navigation button").last()).toBeInViewport();
        await page.locator(".admin-mobile-menu").click();
        if (!landscape) {
            await page.setViewportSize({ width: 1440, height: 900 });
            await expect(page.locator(".order-status-scroll-hint")).toBeHidden();
            await expect(page.locator(".order-quick-filters")).not.toHaveAttribute("tabindex", "0");
        }
        expect(writes).toEqual([]);
        await writeFile(info.outputPath("measurements.json"), JSON.stringify(measurements, null, 2));
    });
}

test("Default IMAD artwork and preparation refresh stay usable", async ({ page }, info) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const writes = await fixture(page, defaultStoreBranding.name);
    await page.goto("/shop");
    await expect(page.locator(".site-header .brand-logo")).toBeVisible();
    await expect(page.locator(".site-header .brand-text-logo")).toHaveCount(0);
    await page.screenshot({ animations: "disabled", path: info.outputPath("default-imad.png") });
    await page.goto("/admin?tab=setup");
    await expect(page.locator(".admin-compact-button")).toBeVisible();
    await targetSize(page, ".admin-compact-button");
    await noOverflow(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/admin?tab=orders");
    await expect(page.locator(".admin-order-card")).toHaveCount(1);
    await expect(page.locator(".order-status-scroll-hint")).toBeHidden();
    await noOverflow(page);
    await page.screenshot({ animations: "disabled", path: info.outputPath("desktop-admin.png") });
    await page.goto("/shop");
    await expect(page.locator(".site-header .brand-logo")).toBeVisible();
    await noOverflow(page);
    await page.screenshot({ animations: "disabled", path: info.outputPath("desktop-store.png") });
    expect(writes).toEqual([]);
});
