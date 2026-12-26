import { test, expect, type Page } from "@playwright/test";
import { defaultSiteContent } from "@imad-store/shared";

async function prepare(page: Page) {
  await page.addInitScript(() => localStorage.setItem("adminToken", "isolated-couture"));
  const products = Array.from({ length: 4 }, (_, i) => ({
    id: "2".repeat(23) + (i + 1),
    slug: `couture-${i + 1}`,
    nameAr: `قطعة ${i + 1}`,
    nameFr: `Article ${i + 1}`,
    price: 150 + i * 10,
    status: "ACTIVE",
    images: ["/images/catalogue-test/abaya.webp"],
    variants: [{ id: "v" + i, color: "#111111", size: "M", stock: 3 }],
  }));
  const originals = JSON.stringify(products.map((p) => p.images));
  let content = {
    ...defaultSiteContent,
    heroLayout: "couture" as const,
    heroProductMode: "manual" as const,
    heroProductIds: products.map((p) => p.id),
    heroProductVisuals: [{ productId: products[0].id, image: "/images/couture/studio.jpg" }],
  };
  let revision = 0;
  const writes: string[] = [];
  await page.route("**/api/**", async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      path = url.pathname;
    if (req.method() !== "GET") {
      writes.push(path);
      if (path === "/api/uploads")
        return route.fulfill({
          json: { success: true, data: { url: "/uploads/" + "c".repeat(64) + ".webp" } },
        });
      if (path === "/api/content/draft") {
        content = req.postDataJSON().content;
        revision++;
        return route.fulfill({ json: { success: true } });
      }
      return route.fulfill({ status: 405 });
    }
    const data =
      path === "/api/content/admin"
        ? { draft: content, published: defaultSiteContent, revision, canRollback: false }
        : path.includes("products")
          ? products
          : [];
    return route.fulfill({
      json: {
        success: true,
        data,
        total: Array.isArray(data) ? data.length : 0,
        totalPages: 1,
        page: 1,
        unread: 0,
      },
    });
  });
  await page.goto("/admin?tab=content");
  return {
    products,
    originals,
    writes,
    get content() {
      return content;
    },
  };
}
for (const width of [390, 1440]) {
  test(`Clean silhouettes share a stable baseline and keyboard focus never scrolls inside the hero at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const fixture = await prepare(page);
    fixture.content.heroProductVisuals = fixture.products.map((p) => ({
      productId: p.id,
      image: "/images/couture/studio.jpg",
    }));
    await page.reload();
    await page.getByRole("button", { name: "Aperçu du brouillon", exact: true }).click();
    const hero = page.locator(".couture-hero");
    for (let position = 1; position <= 4; position++) {
      await hero
        .getByRole("button", { name: `عرض المنتج ${position} من 4`, exact: true })
        .press("Enter");
      const layout = await hero.evaluate((element) => {
        const central = element
          .querySelector('.couture-figure[data-slot="0"]')!
          .getBoundingClientRect();
        const sides = [
          ...element.querySelectorAll(
            '.couture-figure[data-slot="-1"], .couture-figure[data-slot="1"]',
          ),
        ].map((e) => e.getBoundingClientRect());
        return {
          internalScroll: element.scrollTop,
          heroTop: element.getBoundingClientRect().top,
          headingTop: element.querySelector(".couture-heading")!.getBoundingClientRect().top,
          central: { top: central.top, bottom: central.bottom, height: central.height },
          sides: sides.map((r) => ({ top: r.top, bottom: r.bottom })),
        };
      });
      expect(layout.internalScroll).toBe(0);
      expect(layout.headingTop).toBeGreaterThanOrEqual(layout.heroTop);
      for (const side of layout.sides) {
        expect(Math.abs(side.bottom - layout.central.bottom)).toBeLessThan(1);
        expect(Math.abs(side.top - layout.central.top)).toBeLessThan(layout.central.height * 0.055);
      }
    }
    expect(fixture.writes).toEqual([]);
    expect(JSON.stringify(fixture.products.map((p) => p.images))).toBe(fixture.originals);
  });
  test(`Automatic cutouts prepare only missing visuals in the draft at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const fixture = await prepare(page);
    const unselectedVisual = { productId: "9".repeat(24), image: "/images/couture/studio.jpg" };
    fixture.content.heroProductVisuals.push(unselectedVisual);
    const started: string[] = [];
    await page.route("**/api/uploads/cutout/config", (route) =>
      route.fulfill({
        json: {
          success: true,
          data: { available: true, local: true, busy: false, engine: "Isolated masker" },
        },
      }),
    );
    await page.route("**/api/uploads/cutout", (route) => {
      const id = route.request().postDataJSON().productId;
      started.push(id);
      return route.fulfill({
        status: 202,
        json: { success: true, data: { jobId: id.padEnd(64, "a"), state: "processing" } },
      });
    });
    await page.route(/\/api\/uploads\/cutout\/[a-f0-9]{64}\?/, (route) => {
      const id = new URL(route.request().url()).searchParams.get("productId")!;
      return route.fulfill({
        json: {
          success: true,
          data: {
            jobId: id.padEnd(64, "a"),
            state: "ready",
            url: "/uploads/" + id.padEnd(64, "b") + ".webp",
          },
        },
      });
    });
    await page.reload();
    await page
      .getByRole("checkbox", {
        name: "Détourer automatiquement les produits choisis pour le bandeau",
        exact: true,
      })
      .check();
    await expect.poll(() => started.length, { timeout: 20_000 }).toBe(3);
    await expect(
      page.getByRole("button", { name: "Enregistrer le brouillon", exact: true }),
    ).toBeEnabled({ timeout: 10_000 });
    await page.getByRole("button", { name: "Enregistrer le brouillon", exact: true }).click();
    await expect(
      page.getByText("Brouillon enregistré. Les visiteurs ne le voient pas.", { exact: true }),
    ).toBeVisible();
    expect(fixture.content.heroAutoCutout).toBe(true);
    expect(fixture.content.heroProductVisuals).toHaveLength(5);
    expect(fixture.content.heroProductVisuals).toContainEqual(unselectedVisual);
    expect(fixture.content.heroProductVisuals[0]).toEqual({
      productId: fixture.products[0].id,
      image: "/images/couture/studio.jpg",
    });
    for (const product of fixture.products.slice(1)) {
      expect(fixture.content.heroProductVisuals).toContainEqual(expect.objectContaining({
        productId: product.id, sourceImage: product.images[0],
      }));
    }
    expect(started).toEqual(fixture.products.slice(1).map((p) => p.id));
    expect(fixture.writes).toEqual(["/api/content/draft"]);
    expect(JSON.stringify(fixture.products.map((p) => p.images))).toBe(fixture.originals);
  });

  test(`Couture resumes after pointer selection but keeps an explicit pause at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const fixture = await prepare(page);
    await page.clock.install();
    await page.getByRole("button", { name: "Aperçu du brouillon", exact: true }).click();
    const hero = page.locator(".couture-hero");
    await hero.scrollIntoViewIfNeeded();
    await hero.getByRole("button", { name: "تشغيل العرض التلقائي", exact: true }).click();
    await page.mouse.move(1, 1);
    await expect(hero).toHaveAttribute("data-rotation-state", "playing");
    await hero.getByRole("button", { name: "عرض المنتج 2 من 4", exact: true }).click();
    await expect(hero).toHaveAttribute("data-active", fixture.products[1].id);
    await expect(hero).toHaveAttribute("data-rotation-state", "paused");
    await expect(
      hero.getByRole("button", { name: "إيقاف العرض التلقائي", exact: true }),
    ).toBeVisible();
    await page.clock.fastForward(10_100);
    await expect(hero).toHaveAttribute("data-rotation-state", "playing");
    await page.clock.fastForward(6_600);
    await expect(hero).toHaveAttribute("data-active", fixture.products[2].id);
    // Reveal the deliberately transient control before requesting a persistent pause.
    await hero.getByRole("button", { name: "عرض المنتج 3 من 4", exact: true }).click();
    await hero.getByRole("button", { name: "إيقاف العرض التلقائي", exact: true }).click();
    await page.mouse.move(1, 1);
    await page.clock.fastForward(20_000);
    await expect(hero).toHaveAttribute("data-active", fixture.products[2].id);
    await expect(hero).toHaveAttribute("data-rotation-state", "paused");
    await hero.getByRole("button", { name: "تشغيل العرض التلقائي", exact: true }).click();
    await page.mouse.move(1, 1);
    await expect(hero).toHaveAttribute("data-rotation-state", "playing");
    await expect(hero.locator(".couture-colors-label")).toHaveText("الألوان المتوفرة");
    expect(fixture.writes).toEqual([]);
  });
  test(`Couture shows a newly selected fourth product with its own metadata at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const fixture = await prepare(page);
    await page.getByRole("button", { name: "Aperçu du brouillon", exact: true }).click();
    const hero = page.locator(".couture-hero");
    await expect(hero).toHaveAttribute("data-count", "4");
    await expect(hero.locator(".couture-figure")).toHaveCount(4);
    await hero.getByRole("button", { name: "عرض المنتج 4 من 4", exact: true }).press("Enter");
    await expect(hero.locator(".couture-info h2")).toHaveAttribute("aria-label", "قطعة 4");
    await expect(hero.locator(".couture-price-row strong")).toContainText("180");
    await expect(hero.locator(".couture-discover")).toHaveAttribute("href", "/products/couture-4");
    const framing = await hero.evaluate((element) => ({
      hero: element.getBoundingClientRect().toJSON(),
      image: element
        .querySelector('.couture-figure[data-slot="0"] img')!
        .getBoundingClientRect()
        .toJSON(),
    }));
    expect(framing.image.top).toBeGreaterThanOrEqual(framing.hero.top);
    expect(framing.image.bottom).toBeLessThanOrEqual(framing.hero.bottom + 1);
    const ids = await hero
      .locator(".couture-figure")
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("data-product-id")));
    expect(new Set(ids).size).toBe(4);
    expect(fixture.writes).toEqual([]);
    expect(JSON.stringify(fixture.products.map((p) => p.images))).toBe(fixture.originals);
  });
  test(`A dedicated hero upload changes only its matching product at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const fixture = await prepare(page);
    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+kFqoAAAAASUVORK5CYII=",
      "base64",
    );
    await page
      .getByLabel("Photo dédiée au bandeau · Article 4", { exact: true })
      .setInputFiles({ name: "silhouette.png", mimeType: "image/png", buffer: png });
    await expect(
      page.getByText("Photo ajoutée au brouillon. Vérifiez l’aperçu avant de publier.", {
        exact: true,
      }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Enregistrer le brouillon", exact: true }).click();
    await expect(
      page.getByText("Brouillon enregistré. Les visiteurs ne le voient pas.", { exact: true }),
    ).toBeVisible();
    expect(fixture.content.heroProductVisuals).toEqual([
      { productId: fixture.products[0].id, image: "/images/couture/studio.jpg" },
      { productId: fixture.products[3].id, image: "/uploads/" + "c".repeat(64) + ".webp", sourceImage: null },
    ]);
    expect(fixture.writes).toEqual(["/api/uploads", "/api/content/draft"]);
    expect(JSON.stringify(fixture.products.map((p) => p.images))).toBe(fixture.originals);
  });
}
