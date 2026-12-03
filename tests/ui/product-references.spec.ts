import { test, expect } from "@playwright/test";
for (const width of [390, 1440])
  test(`Stable product reference links and cards at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/shop?search=reference-fixture&stats_test=1");
    await expect(page.locator(".catalog-card .product-reference")).toHaveText("P-000001");
    await page.goto("/p/p000001?utm_source=instagram&utm_id=fixture&stats_test=1");
    await expect(page).toHaveURL(
      (url) =>
        url.pathname === "/products/fixture-reference" &&
        url.searchParams.get("utm_source") === "instagram" &&
        url.searchParams.get("utm_id") === "fixture" &&
        url.searchParams.get("stats_test") === "1",
    );
    await expect(page.locator("main .product-reference")).toContainText("P-000001");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    const response = await page.goto("/p/P-999999?stats_test=1");
    expect(response?.status()).toBe(404);
  });
