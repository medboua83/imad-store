import { test, expect } from "@playwright/test";

for (const width of [320, 390, 1440]) {
  for (const category of [false, true]) {
    test(`Harmonised ${category ? "category" : "catalogue"} puts merchandise first at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(
        `/shop?search=framed-fixture${category ? "&category=manteau-femme" : ""}&stats_test=1`,
      );
      const cards = page.locator(".catalog-card-framed");
      await expect(cards).toHaveCount(4);
      const first = cards.first();
      const layout = await first.evaluate((card) => {
        const price = card.querySelector(".product-current-price")!;
        const photo = card.querySelector(".catalog-card-image")!;
        const description = card.querySelector(".card-description")!;
        const action = card.querySelector(".card-bottom a")!;
        return {
          photoTop: photo.getBoundingClientRect().top,
          priceBottom: price.getBoundingClientRect().bottom,
          radius: getComputedStyle(photo).borderRadius,
          font: getComputedStyle(price).fontFamily,
          actionRadius: getComputedStyle(action).borderRadius,
          actionHeight: action.getBoundingClientRect().height,
          descriptionDisplay: getComputedStyle(description).display,
          overflow: document.documentElement.scrollWidth > innerWidth,
        };
      });
      expect(layout.radius).toBe("10px");
      expect(layout.actionRadius).toBe("10px");
      expect(layout.font).toContain("DM Sans");
      expect(layout.actionHeight).toBeGreaterThanOrEqual(44);
      expect(layout.overflow).toBe(false);
      if (width < 768) {
        // Active search chips take an extra row; they must remain discoverable.
        expect(layout.photoTop).toBeLessThan(500);
        expect(layout.priceBottom).toBeLessThan(780);
        expect(layout.descriptionDisplay).toBe("none");
      }
      await expect(first.locator(".catalog-card-image img")).toHaveCSS("object-fit", "contain");
      await expect(first.locator(".product-current-price")).toHaveText("230,00 MAD");
      await expect(first.locator("del")).toHaveText("280,00 MAD");
    });
  }
}

for (const width of [320, 390]) {
  for (const category of [false, true]) {
    test(`Unfiltered ${category ? "category" : "catalogue"} reaches products before 350px at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(`/shop?${category ? "category=manteau-femme&" : ""}stats_test=1`);
      const top = await page
        .locator(".catalog-card-image")
        .first()
        .evaluate((e) => e.getBoundingClientRect().top);
      expect(top).toBeLessThan(350);
    });
  }
}

test("Hero holds the front card, rotates automatically, and never shows side captions", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.clock.install();
  await page.goto("/?stats_test=1");
  const hero = page.locator(".hero-collection");
  const stage = hero.locator(".hero-orbit-stage");
  await expect(hero).toHaveAttribute("data-rotation-state", "playing");
  await expect(hero.locator(".hero-supporting-caption")).toHaveCount(0);
  const initial = await hero.locator(".is-central").getAttribute("data-product-id");
  await page.clock.runFor(4500);
  expect(Number(await stage.getAttribute("data-position"))).toBe(0);
  await page.clock.runFor(4000);
  expect(Number(await stage.getAttribute("data-position"))).toBeCloseTo(1, 2);
  expect(await hero.locator(".is-central").getAttribute("data-product-id")).not.toBe(initial);
  await expect(hero.locator(".hero-product-link")).toHaveCount(1);
  const href = await hero.locator(".hero-product-link").getAttribute("href");
  await hero.locator(".hero-product-link").focus();
  const paused = await stage.getAttribute("data-position");
  await page.clock.runFor(10000);
  expect(await stage.getAttribute("data-position")).toBe(paused);
  await hero.locator(".hero-product-link").press("Enter");
  await expect(page).toHaveURL(new RegExp(href!));
});
