import { test, expect } from "@playwright/test";

test("Continuous 3D rotation advances real products and quick keyboard reversals settle correctly", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.clock.install();
  await page.goto("/?stats_test=1");
  const hero = page.locator(".home-hero-carousel"),
    stage = hero.locator(".hero-orbit-stage");
  await expect(hero).toHaveAttribute("data-rotation-state", "playing");
  await page.clock.runFor(1000);
  const start = Number(await stage.getAttribute("data-position"));
  await page.clock.runFor(8000);
  expect(Number(await stage.getAttribute("data-position"))).toBeGreaterThan(start + 0.9);
  await expect(hero.locator(".hero-product-link")).toHaveAttribute(
    "href",
    "/products/fixture-premium",
  );
  await hero.getByRole("button", { name: "المنتج التالي", exact: true }).press("Enter");
  await hero.getByRole("button", { name: "المنتج السابق", exact: true }).press("Enter");
  await page.clock.runFor(2500);
  await expect(hero.locator(".hero-slide-count")).toHaveText("2 / 3");
  await expect(hero.locator(".hero-orbit-card")).toHaveCount(3);
  await expect(stage).toHaveAttribute("data-motion", "collection-3d");
});

for (const width of [320, 390, 768, 1440]) {
  test(`Three original photos fill the orbit and the central caption stays attached at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1200 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/?stats_test=1");
    const hero = page.locator(".home-hero-carousel");
    await expect(hero.locator(".hero-orbit-card")).toHaveCount(3);
    for (let index = 1; index <= 3; index++) {
      const button = hero.getByRole("button", { name: `عرض المنتج ${index} من 3`, exact: true });
      await button.focus();
      await button.press("Enter");
      await expect(hero.locator(".is-central")).toHaveAttribute("data-distance", "0.0000");
      const geometry = await hero.evaluate((el) => {
        const stage = el.querySelector(".hero-orbit-stage")!.getBoundingClientRect();
        const centre = el.querySelector(".is-central")!.getBoundingClientRect();
        const photo = el.querySelector(".hero-visual")!.getBoundingClientRect();
        const caption = el.querySelector(".hero-copy")!.getBoundingClientRect();
        const cards = Array.from(el.querySelectorAll(".hero-orbit-card"), (e) =>
          e.getBoundingClientRect(),
        );
        const link = el.querySelector(".hero-product-link")!.getBoundingClientRect();
        return {
          captionGap: Math.abs(caption.top - photo.bottom),
          centred: Math.abs((centre.left + centre.right - stage.left - stage.right) / 2),
          leftGap: Math.min(...cards.map((c) => c.left)) - stage.left,
          rightGap: stage.right - Math.max(...cards.map((c) => c.right)),
          sideCentresClear: cards
            .filter((c) => Math.abs(c.left - centre.left) > 1)
            .every((c) => {
              const x = (c.left + c.right) / 2;
              return x < centre.left - 8 || x > centre.right + 8;
            }),
          captionWithin:
            caption.left >= centre.left &&
            caption.right <= centre.right &&
            caption.bottom <= centre.bottom,
          linkHeight: link.height,
          overflow: document.documentElement.scrollWidth > innerWidth,
        };
      });
      expect(geometry.captionGap).toBeLessThan(2);
      expect(geometry.centred).toBeLessThan(1);
      expect(geometry.leftGap).toBeGreaterThanOrEqual(-width * 0.2);
      expect(geometry.rightGap).toBeGreaterThanOrEqual(-width * 0.2);
      expect(geometry.leftGap).toBeLessThan(width * 0.2);
      expect(geometry.rightGap).toBeLessThan(width * 0.2);
      expect(geometry.sideCentresClear).toBe(true);
      expect(geometry.captionWithin).toBe(true);
      expect(geometry.linkHeight).toBeGreaterThanOrEqual(44);
      expect(geometry.overflow).toBe(false);
    }
  });
}
