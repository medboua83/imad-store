import { expect, test } from "@playwright/test";
const demonstration = process.env.IMAD_DEMO_MODE === "true";
for (const width of [320, 390, 768, 1440]) {
    test(`Demonstration signal and checkout at ${width}px (enabled=${demonstration})`, async ({ page }, info) => {
        await page.setViewportSize({ width, height: 900 });
        const trackingRequests: string[] = [];
        await page.route("**/api/analytics/events", async route => {
            trackingRequests.push(route.request().url());
            return route.fulfill({ json: { success: true } });
        });
        await page.route(/https:\/\/(?:connect\.facebook\.net|www\.facebook\.com)\//, async route => {
            trackingRequests.push(route.request().url());
            return route.abort();
        });
        await page.goto("/shop?demo=true");
        const notice = page.getByRole("complementary", { name: "Démonstration / نسخة تجريبية", exact: true });
        if (demonstration) {
            await expect(notice).toContainText("N’utilisez pas de données personnelles réelles.");
            await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
        } else {
            await expect(notice).toHaveCount(0);
            await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
        }
        await page.goto("/checkout");
        if (demonstration) await expect(notice).toContainText("Commande de test : utilisez uniquement des coordonnées fictives.");
        else await expect(notice).toHaveCount(0);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        await page.screenshot({ path: info.outputPath(`checkout-demo-${demonstration}-${width}.png`) });
        if (demonstration) {
            expect(trackingRequests).toEqual([]);
            await expect(page.locator(".store-whatsapp-float")).toHaveCount(0);
        }
        await page.goto("/admin");
        if (demonstration) await expect(notice).toBeVisible();
        else await expect(notice).toHaveCount(0);
    });
}
test("Robots uses runtime demonstration configuration", async ({ request }) => {
    const response = await request.get("/robots.txt");
    expect(response.status()).toBe(200);
    const text = await response.text();
    if (demonstration) {
        expect(text).toContain("Disallow: /\n");
        expect(text).not.toContain("Sitemap:");
    } else {
        expect(text).toContain("Allow: /");
        expect(text).toContain("Disallow: /admin");
        expect(text).toContain("Sitemap:");
    }
});
