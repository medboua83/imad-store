import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { defaultStoreBranding } from "@imad-store/shared";
import { catalogueOperationsRead } from "./catalogue-operations-fixture";
test.setTimeout(60_000);
test.use({ hasTouch: true, deviceScaleFactor: 1 });
const id = "a".repeat(24),
  firstId = "b".repeat(24),
  secondId = "c".repeat(24);
const firstPresentation = "d".repeat(24),
  secondPresentation = "e".repeat(24);
function product(productId: string, name: string, price: number) {
  return {
    id: productId,
    slug: `live-${productId[0]}`,
    reference: productId === firstId ? "P-000101" : "P-000102",
    nameAr: name,
    nameFr: productId === firstId ? "Article A" : "Article B",
    nameEn: name,
    price,
    descriptionAr: "",
    descriptionFr: "",
    descriptionEn: "",
    freeShipping: false,
    status: "ACTIVE",
    category: {},
    images: ["/images/catalogue-test/abaya.webp"],
    variants: [
      {
        id: productId.slice(0, 23) + "1",
        color: "#000000",
        colorNameAr: "أسود",
        colorNameFr: "Noir",
        colorNameEn: "Black",
        size: "M",
        stock: 5,
        sku: name,
      },
    ],
  };
}
const a = product(firstId, "عباية تجريبية أ", 100),
  b = product(secondId, "معطف تجريبي ب", 200);
async function fixture(context: BrowserContext, admin = false) {
  if (admin)
    await context.addInitScript(() => {
      localStorage.setItem("adminToken", "isolated-live-shopping-fixture");
      localStorage.setItem("imad-admin-language", "fr");
    });
  const state = {
    index: 0,
    revision: 1,
    status: "LIVE",
    orderWrites: [] as Record<string, unknown>[],
    orderKeys: [] as string[],
    presence: 0,
    external: [] as string[],
    failLive: false,
    loseOrderResponse: false,
  };
  const current = () => ({
    id,
    title: "Live de démonstration",
    status: state.status,
    videoId: "abc123XYZ_0",
    scheduledAt: null,
    startedAt: "2026-12-12T10:00:00Z",
    endedAt: null,
    revision: state.revision,
    presentationId: state.index ? secondPresentation : firstPresentation,
    product: state.index ? b : a,
  });
  const session = () => ({
    ...current(),
    currentIndex: state.index,
    productIds: [firstId, secondId],
    productLabels: [a, b].map((p) => ({ id: p.id, nameFr: p.nameFr, reference: p.reference })),
    presentations: [
      {
        id: firstPresentation,
        productId: firstId,
        productName: a.nameFr,
        productReference: a.reference,
        revision: 1,
        createdAt: "2026-12-12T10:00:00Z",
      },
    ],
    audience: { optedInPages: 0, measuredAt: "2026-12-12T10:00:00Z" },
    stats: { orders: 0, delivered: 0, cancelled: 0, orderedAmount: 0, paidAmount: 0 },
  });
  await context.route(/youtube|googlevideo|ytimg|connect\.facebook|facebook\.com\/tr/, (route) => {
    state.external.push(route.request().url());
    return route.abort();
  });
  await context.route("**/api/**", async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      path = url.pathname;
    const reply = (data: unknown, status = 200) =>
      route.fulfill({ status, json: { success: status < 400, data } });
    if (path === "/api/settings")
      return reply({
        id: "store",
        shippingCost: 30,
        freeShippingMin: 500,
        directSiteConfirmation: true,
        codEnabled: true,
        metaPixelEnabled: false,
        branding: { ...defaultStoreBranding, name: "Atelier Démonstration" },
      });
    if (path === "/api/live/sessions") return reply([session()]);
    if (path.endsWith("/action") && path.startsWith("/api/live/")) {
      const body = req.postDataJSON();
      if (body.expectedRevision !== state.revision)
        return route.fulfill({ status: 409, json: { error: "La régie a changé." } });
      state.index = body.action === "NEXT" ? 1 : 0;
      state.revision++;
      return reply(session());
    }
    if (path.endsWith("/checkout") && path.startsWith("/api/live/"))
      return reply({
        token: "fictitious-pin-a-only",
        expiresAt: new Date(Date.now() + 1200000).toISOString(),
        product: current().product,
      });
    if (path.endsWith("/presence") && path.startsWith("/api/live/")) {
      state.presence++;
      return route.fulfill({ status: 204 });
    }
    if (path.startsWith("/api/live/")) return state.failLive ? reply(null, 503) : reply(current());
    if (path === "/api/products")
      return route.fulfill({
        json: { success: true, data: [a, b], total: 2, page: 1, totalPages: 1 },
      });
    if (path.startsWith("/api/products/live-")) return reply(path.endsWith("live-b") ? a : b);
    if (path === "/api/orders" && req.method() === "POST") {
      const body = req.postDataJSON();
      state.orderWrites.push(body);
      state.orderKeys.push(req.headers()["idempotency-key"]);
      if (state.loseOrderResponse) {
        state.loseOrderResponse = false;
        return route.abort("failed");
      }
      return reply(
        {
          id: "f".repeat(24),
          status: "CONFIRMED",
          confirmationMethod: "SITE",
          paymentStatus: "PENDING",
          paymentMethod: "COD",
          totalAmount: 130,
          shippingCost: 30,
          createdAt: new Date().toISOString(),
          fullName: "Client fictif",
          customerName: "Client fictif",
          phone: "+212600000099",
          city: "rabat",
          street: "Adresse de test fictive",
          items: [
            { id: "g".repeat(24), quantity: 1, unitPrice: 100, product: a, variant: a.variants[0] },
          ],
        },
        201,
      );
    }
    if (path.startsWith("/api/auth/"))
      return reply({
        mode: "cookie",
        identity: { id: "a".repeat(24), role: "ADMIN", authVersion: 0, permissions: [] },
      });
    if (await catalogueOperationsRead(route, [a, b], [])) return;
    if (["/api/content", "/api/categories"].includes(path)) return route.fallback();
    return route.fulfill({ json: { success: true, data: [], total: 0, unread: 0, totalPages: 1 } });
  });
  return state;
}
async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
}
const formats = [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];
for (const size of formats) {
  test(`Live public and regie at ${size.width}×${size.height}`, async ({ page, context }, info) => {
    await page.setViewportSize(size);
    const state = await fixture(context, true);
    await page.goto(`/live?session=${id}`);
    await expect(
      page.getByRole("heading", { name: "Live de démonstration", exact: true }),
    ).toBeVisible();
    await expect(page.locator(".live-product h2")).toHaveText(a.nameAr);
    await expect(page.locator(".live-price")).toContainText("100");
    await expect(page.locator(".live-product-photo img")).toBeVisible();
    await expect
      .poll(() =>
        page
          .locator(".live-product-photo img")
          .evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0),
      )
      .toBe(true);
    await expect(page.locator("iframe")).toHaveCount(0);
    expect(state.external).toHaveLength(0);
    expect(state.presence).toBe(0);
    await noOverflow(page);
    await page.screenshot({
      path: info.outputPath("live-public.png"),
      fullPage: true,
      animations: "disabled",
    });
    await page.goto("/admin?tab=live");
    await expect(page.locator(".admin-live-session")).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Suivant", exact: true })).toBeVisible();
    await noOverflow(page);
    for (const button of await page.locator(".admin-live .admin-button").all()) {
      if (!(await button.isVisible())) continue;
      const box = await button.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.width).toBeGreaterThanOrEqual(44);
    }
    await page.screenshot({
      path: info.outputPath("live-regie.png"),
      fullPage: true,
      animations: "disabled",
    });
    expect(state.orderWrites).toHaveLength(0);
  });
}
test("A regie change reaches two viewers without reloading the selected video", async ({
  context,
  page,
}) => {
  const state = await fixture(context, true);
  const viewer = await context.newPage(),
    second = await context.newPage();
  await viewer.goto(`/live?session=${id}`);
  await second.goto(`/live?session=${id}`);
  await viewer.getByRole("button", { name: "تشغيل الفيديو", exact: true }).click();
  await expect(viewer.locator("iframe")).toHaveCount(1);
  await viewer
    .locator("iframe")
    .evaluate((el) => el.setAttribute("data-player-instance", "original"));
  await page.goto("/admin?tab=live");
  await page.getByRole("button", { name: "Suivant", exact: true }).click();
  await expect(viewer.locator(".live-product h2")).toHaveText(b.nameAr);
  await expect(second.locator(".live-product h2")).toHaveText(b.nameAr);
  await expect(viewer.locator("iframe")).toHaveAttribute("data-player-instance", "original");
  expect(state.orderWrites).toHaveLength(0);
});
test("Phone checkout pins A across B, keeps the video area visible and retries an uncertain order with the same key", async ({
  page,
  context,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const state = await fixture(context);
  await page.goto(`/live?session=${id}`);
  await page.getByRole("button", { name: "أطلب هذا المنتج", exact: true }).click();
  await expect(page.locator("#live-order-title")).toContainText(a.nameAr);
  state.index = 1;
  state.revision++;
  await expect(page.locator(".live-product h2")).toHaveText(b.nameAr);
  const checkout = page.locator("#live-checkout");
  await checkout.getByLabel("اللون والمقاس", { exact: true }).selectOption(a.variants[0].id);
  await checkout.getByLabel("الاسم الكامل", { exact: true }).fill("Client fictif");
  await checkout.getByLabel("الهاتف", { exact: true }).fill("0600000099");
  await checkout.getByRole("combobox", { name: "المدينة", exact: true }).fill("Rabat");
  await checkout.locator("#checkout-city-options").getByRole("option").first().click();
  await checkout.getByLabel("العنوان الكامل", { exact: true }).fill("Adresse de test fictive");
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath("live-mobile-checkout.png"), fullPage: true });
  await checkout.getByRole("button", { name: "مراجعة طلبي", exact: true }).click();
  await expect(checkout.locator(".checkout-final-review")).toContainText(a.nameAr);
  await expect(checkout.locator(".checkout-final-review")).not.toContainText(b.nameAr);
  const stage = await page.locator(".live-stage").boundingBox();
  expect(stage!.y).toBeGreaterThanOrEqual(0);
  expect(stage!.y + stage!.height).toBeLessThan(844);
  state.loseOrderResponse = true;
  await checkout.getByRole("button", { name: "أؤكد طلبي", exact: true }).click();
  await expect(checkout.getByRole("button", { name: "إغلاق الطلب", exact: true })).toBeDisabled();
  await expect(checkout.getByLabel("الاسم الكامل", { exact: true })).toBeDisabled();
  await checkout.getByRole("button", { name: "التحقق من نفس الطلب", exact: true }).click();
  await expect(page.locator(".order-receipt-dialog")).toBeVisible();
  expect(state.orderWrites).toHaveLength(2);
  expect(state.orderKeys[0]).toBe(state.orderKeys[1]);
  expect(state.orderWrites[0]).toEqual(state.orderWrites[1]);
  expect(state.orderWrites[0]).toMatchObject({
    liveCheckoutToken: "fictitious-pin-a-only",
    expectedTotal: 130,
    items: [{ productId: firstId, variantId: a.variants[0].id, quantity: 1 }],
  });
});
test("Audience measurement starts only after opt-in and stops when withdrawn, without loading video", async ({
  page,
  context,
}) => {
  const state = await fixture(context);
  await page.goto(`/live?session=${id}&stats_test=1`);
  await expect(page.locator(".live-product h2")).toHaveText(a.nameAr);
  expect(state.presence).toBe(0);
  await page.locator(".live-counting input").check();
  await expect.poll(() => state.presence).toBe(1);
  await page.locator(".live-counting input").uncheck();
  await expect.poll(() => state.presence).toBe(2);
  expect(state.external).toHaveLength(0);
  expect(state.orderWrites).toHaveLength(0);
});
test("A lost public update preserves the previous product and prevents a stale new selection", async ({
  page,
  context,
}) => {
  const state = await fixture(context);
  await page.goto(`/live?session=${id}`);
  await expect(page.locator(".live-product h2")).toHaveText(a.nameAr);
  state.failLive = true;
  await expect(page.locator(".live-notice")).toBeVisible();
  await expect(page.locator(".live-product h2")).toHaveText(a.nameAr);
  await expect(page.getByRole("button", { name: "أطلب هذا المنتج", exact: true })).toBeDisabled();
  state.failLive = false;
  await expect(page.getByRole("button", { name: "أطلب هذا المنتج", exact: true })).toBeEnabled();
  expect(state.orderWrites).toHaveLength(0);
});
