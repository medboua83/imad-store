import { test, expect } from "@playwright/test";
import { defaultSiteContent, MAX_HERO_PRODUCTS } from "@imad-store/shared";

for (const count of [1, 2, 4, 8]) {
  test(`Private preview preserves ${count} selected products without cloning or writes`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(() => localStorage.setItem("adminToken", "isolated-collection"));
    const products = Array.from({ length: count }, (_, i) => ({
      id: `22222222222222222222222${i}`,
      slug: `ring-${i}`,
      nameAr: `قطعة ${i + 1}`,
      nameFr: `Article ${i + 1}`,
      price: 100 + i * 10,
      images: ["/images/catalogue-test/abaya.webp"],
      status: "ACTIVE",
      variants: [{ id: `v-${i}`, color: "#000000", size: "M", stock: 2 }],
    }));
    const content = {
      ...defaultSiteContent,
      heroProductMode: "manual",
      heroProductIds: products.map((p) => p.id),
    };
    const writes: string[] = [];
    await page.route("**/api/**", (route) => {
      const path = new URL(route.request().url()).pathname;
      if (route.request().method() !== "GET") {
        writes.push(path);
        return route.fulfill({ status: 405 });
      }
      const data =
        path === "/api/content/admin"
          ? { draft: content, published: content, revision: 0, canRollback: false }
          : path.includes("products")
            ? products
            : [];
      return route.fulfill({
        json: { success: true, data, total: Array.isArray(data) ? data.length : 0, unread: 0 },
      });
    });
    await page.goto("/admin?tab=content");
    await page.getByRole("button", { name: "Aperçu du brouillon", exact: true }).click();
    const hero = page.locator(".home-hero-carousel");
    const visible = Math.min(count, MAX_HERO_PRODUCTS);
    await expect(hero.locator(".hero-orbit-card")).toHaveCount(visible);
    const ids = await hero
      .locator(".hero-orbit-card")
      .evaluateAll((cards) => cards.map((c) => c.getAttribute("data-product-id")));
    expect(new Set(ids).size).toBe(visible);
    expect(ids).toEqual(products.slice(0, visible).map((p) => p.id));
    if (visible > 1)
      await hero
        .getByRole("button", { name: `عرض المنتج ${visible} من ${visible}`, exact: true })
        .press("Enter");
    await expect(hero.locator(".hero-product-link")).toHaveAttribute(
      "href",
      `/products/ring-${visible - 1}`,
    );
    await expect(hero.locator(".hero-product-price")).toContainText(
      String(100 + (visible - 1) * 10),
    );
    expect(writes).toEqual([]);
  });
}

for (const width of [390, 1440])
  test(`Dragging the original photograph selects one product and stops autoplay at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/?stats_test=1");
    const hero = page.locator(".home-hero-carousel"),
      stage = hero.locator(".hero-orbit-stage");
    await expect(hero).toHaveAttribute("data-rotation-state", "playing");
    const first = await hero.locator(".is-central").getAttribute("data-product-id");
    const photo = (await hero.locator(".hero-visual").boundingBox())!;
    const x = photo.x + photo.width / 2,
      y = photo.y + Math.min(photo.height / 2, 100);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - (width < 640 ? 160 : 320), y, { steps: 12 });
    await page.mouse.up();
    await expect(hero).toHaveAttribute("data-rotation-state", "paused");
    await expect
      .poll(async () =>
        Math.abs(
          Number(await stage.getAttribute("data-position")) -
            Math.round(Number(await stage.getAttribute("data-position"))),
        ),
      )
      .toBeLessThan(0.002);
    const chosen = await hero.locator(".is-central").getAttribute("data-product-id");
    expect(chosen).not.toBe(first);
    await expect(hero.locator(".hero-orbit-card")).toHaveCount(3);
    const title = await hero.locator("h1").getAttribute("aria-label");
    await expect(hero.locator(".hero-photo")).toHaveAttribute("alt", title!);
  });
