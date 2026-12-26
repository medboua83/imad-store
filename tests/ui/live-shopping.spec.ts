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
    category: {
      id: "1".repeat(24),
      slug: "test-live",
      nameFr: "Collection",
      nameAr: "مجموعة",
      nameEn: "Collection",
    },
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
    videoProvider: "YOUTUBE" as "YOUTUBE" | "MEDIAMTX",
    mediaPlayerUrl: null as string | null,
    mediaEnabled: false,
    adaptive: false,
    videoViewers: null as number | null,
    videoSignal: null as boolean | null,
    keyVersion: "1".repeat(64),
    keyCalls: [] as { action: string; body: Record<string, unknown> }[],
    orderWrites: [] as Record<string, unknown>[],
    orderKeys: [] as string[],
    presence: 0,
    external: [] as string[],
    failLive: false,
    soldOut: false,
    loseOrderResponse: false,
    catalogueProducts: [a, b],
    catalogueReads: [] as string[],
    liveDefinitions: [] as { productIds: string[] }[],
    writePaths: [] as string[],
  };
  const current = () => ({
    id,
    title: "Live de démonstration",
    status: state.status,
    videoId: "abc123XYZ_0",
    videoProvider: state.videoProvider,
    mediaPlayerUrl: state.mediaPlayerUrl,
    videoViewers: state.videoViewers,
    videoSignal: state.videoSignal,
    adaptive: state.adaptive,
    scheduledAt: null,
    startedAt: "2026-12-12T10:00:00Z",
    endedAt: null,
    revision: state.revision,
    presentationId: state.index ? secondPresentation : firstPresentation,
    product: state.soldOut
      ? {
          ...(state.index ? b : a),
          variants: (state.index ? b : a).variants.map((v) => ({ ...v, stock: 0 })),
        }
      : state.index
        ? b
        : a,
  });
  const session = () => ({
    ...current(),
    currentIndex: state.index,
    productIds: [firstId, secondId],
    productLabels: [a, b].map((p) => ({
      id: p.id,
      nameFr: p.nameFr,
      reference: p.reference,
      image: p.images[0],
      price: p.price,
    })),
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
    if (req.method() !== "GET") state.writePaths.push(path);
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
    if (path === "/api/live/video/key")
      return reply({
        canManage: true,
        configured: true,
        mfaEnabled: true,
        revision: state.keyVersion,
        rotatedAt: null,
      });
    if (path.startsWith("/api/live/video/key/")) {
      const action = path.endsWith("/rotate") ? "rotate" : "reveal";
      const body = req.postDataJSON();
      state.keyCalls.push({ action, body });
      if (action === "rotate") {
        state.keyVersion = "2".repeat(64);
        return reply({ revision: state.keyVersion, rotatedAt: new Date().toISOString() });
      }
      return reply({
        revision: state.keyVersion,
        rotatedAt: null,
        token: "fixture-store:" + "a".repeat(64),
      });
    }
    if (path === "/api/live/video")
      return reply({
        mediamtxAvailable: state.mediaEnabled,
        playerUrl: state.mediaEnabled ? "/media-live/webrtc/fixture-store" : null,
        whipUrl: state.mediaEnabled ? "/media-live/webrtc/fixture-store/whip" : null,
      });
    if (path === "/api/live/sessions") {
      if (req.method() === "POST") {
        state.liveDefinitions.push(req.postDataJSON());
        return reply({ ...session(), status: "DRAFT" }, 201);
      }
      return reply([session()]);
    }
    if (path.endsWith("/action") && path.startsWith("/api/live/")) {
      const body = req.postDataJSON();
      if (body.expectedRevision !== state.revision)
        return route.fulfill({ status: 409, json: { error: "La régie a changé." } });
      state.index =
        body.action === "SELECT"
          ? body.productId === b.id
            ? 1
            : 0
          : body.action === "NEXT"
            ? 1
            : 0;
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
    if (path === "/api/products/admin/search") state.catalogueReads.push(req.url());
    if (await catalogueOperationsRead(route, state.catalogueProducts, [])) return;
    // Combined builds use Express rather than Next rewrites. Both builds use the
    // same local catalogue fixture when the web server runs alone in Playwright.
    if (["/api/content", "/api/categories"].includes(path)) {
      const response = await route.fetch({ url: "http://127.0.0.1:4000" + path });
      return route.fulfill({ response });
    }
    return route.fulfill({ json: { success: true, data: [], total: 0, unread: 0, totalPages: 1 } });
  });
  return state;
}
async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
  if (new URL(page.url()).pathname === "/live")
    expect(
      await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1),
    ).toBe(true);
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
    await expect(page.locator(".site-header, footer, .mobile-dock")).toHaveCount(0);
    await expect(page.locator(".live-availability")).toBeInViewport();
    const frame = (await page.locator(".live-video").boundingBox())!;
    expect(frame.width / frame.height).toBeCloseTo(9 / 16, 2);
    // Buying remains reachable without covering the foreground picture.
    const productCard = (await page.locator(".live-product").boundingBox())!;
    expect(
      productCard.x + productCard.width <= frame.x + 1 ||
        frame.x + frame.width <= productCard.x + 1 ||
        productCard.y >= frame.y + frame.height - 1,
    ).toBe(true);
    if (productCard.x + productCard.width <= frame.x + 1) {
      expect(frame.x - productCard.x - productCard.width).toBeLessThanOrEqual(74);
    }
    expect((await page.locator(".live-stage").boundingBox())!.width).toBe(size.width);
    const shell = (await page.locator(".live-shell").boundingBox())!;
    expect(shell.height).toBe(size.height);
    await expect(
      page.getByRole("button", { name: "أطلب هذا المنتج", exact: true }),
    ).toBeInViewport();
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
    await expect(page.locator(".studio-hero")).toContainText(a.reference);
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
    await page.getByRole("button", { name: "Préparer", exact: true }).click();
    await expect(page.locator(".admin-live-picker button")).toHaveCount(2);
    await page.locator(".admin-live-picker button").first().click();
    await noOverflow(page);
    await page.screenshot({ path: info.outputPath("prepare.png"), fullPage: true });
    expect(state.orderWrites).toHaveLength(0);
  });
}
test("The public product companion follows availability and never offers an out-of-stock order", async ({
  page,
  context,
}) => {
  const state = await fixture(context);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`/live?session=${id}`);
  await expect(page.locator(".live-availability")).toHaveText("متوفر للطلب");
  await expect(page.getByRole("list", { name: "الألوان المتوفرة" })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(page.getByRole("button", { name: "أطلب هذا المنتج", exact: true })).toBeInViewport();
  await noOverflow(page);
  state.soldOut = true;
  await expect(page.locator(".live-availability")).toHaveText("نفد المخزون");
  await expect(page.getByRole("button", { name: "نفد المخزون", exact: true })).toBeDisabled();
  await expect(page.getByRole("list", { name: "الألوان المتوفرة" })).toHaveCount(0);
  expect(state.orderWrites).toHaveLength(0);
  expect(state.writePaths).toHaveLength(0);
});
test("Desktop buying companion opens the pinned form without leaving or scrolling the video stage", async ({
  page,
  context,
}) => {
  const state = await fixture(context);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`/live?session=${id}`);
  await page.getByRole("button", { name: "أطلب هذا المنتج", exact: true }).click();
  await expect(page.getByRole("button", { name: "إغلاق الطلب", exact: true })).toBeInViewport();
  await expect(page.getByLabel("الاسم الكامل", { exact: true })).toBeInViewport();
  await expect(page.locator(".live-product")).toHaveAttribute("inert", "");
  await expect(page.locator(".live-product")).toBeHidden();
  expect((await page.locator(".live-stage").boundingBox())!.y).toBeGreaterThanOrEqual(0);
  await noOverflow(page);
  await page.getByRole("button", { name: "إغلاق الطلب", exact: true }).click();
  await expect(page.locator("#live-checkout")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "أطلب هذا المنتج", exact: true })).toBeInViewport();
  expect(state.orderWrites).toHaveLength(0);
});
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
  await expect(page.locator(".admin-live-regie-playlist li[aria-current=true]")).toContainText(
    b.nameFr,
  );
  await page.getByRole("button", { name: "Présenter Article A", exact: true }).click();
  await expect(viewer.locator(".live-product h2")).toHaveText(a.nameAr);
  await expect(second.locator(".live-product h2")).toHaveText(a.nameAr);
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
  await page.keyboard.press("Escape");
  await expect(checkout).toBeVisible();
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
  await page.locator(".live-video-options summary").click();
  await page.locator(".live-counting input").check();
  await expect.poll(() => state.presence).toBe(1);
  await page.locator(".live-counting input").uncheck();
  await expect.poll(() => state.presence).toBe(2);
  expect(state.external).toHaveLength(0);
  expect(state.orderWrites).toHaveLength(0);
});

test.describe("Desktop native fullscreen", () => {
  test.use({ hasTouch: false });
  test("Fullscreen targets the entire room or explains a native browser denial, and handles a rejected request", async ({
    page,
    context,
  }) => {
    await fixture(context);
    await page.goto(`/live?session=${id}`);
    await expect(page.locator(".live-product h2")).toHaveText(a.nameAr);
    const button = page.getByRole("button", { name: "عرض بملء الشاشة", exact: true });
    await page.evaluate(() => {
      const original = HTMLElement.prototype.requestFullscreen;
      if (!original) return;
      HTMLElement.prototype.requestFullscreen = function (options) {
        (window as Window & { liveFullscreenAttempt?: string }).liveFullscreenAttempt =
          this.className;
        return original.call(this, options);
      };
    });
    await button.click();
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            Boolean(document.fullscreenElement) ||
            Boolean(document.querySelector(".live-notice")?.textContent),
        ),
      )
      .toBe(true);
    const native = await page.evaluate(() => ({
      entered: document.fullscreenElement?.className ?? null,
      enabled: document.fullscreenEnabled,
      attemptedTarget:
        (window as Window & { liveFullscreenAttempt?: string }).liveFullscreenAttempt ?? null,
    }));
    await test.info().attach("native-fullscreen-result", {
      body: JSON.stringify(native),
      contentType: "application/json",
    });
    if (native.enabled) expect(native.attemptedTarget).toBe("live-shell");
    if (native.entered) {
      expect(native.entered).toBe("live-shell");
      await expect(
        page.getByRole("button", { name: "الخروج من ملء الشاشة", exact: true }),
      ).toHaveAttribute("aria-pressed", "true");
      await page.getByRole("button", { name: "الخروج من ملء الشاشة", exact: true }).click();
      await expect.poll(() => page.evaluate(() => document.fullscreenElement === null)).toBe(true);
    } else {
      await expect(page.locator(".live-notice")).toContainText("المتصفح لا يسمح");
      await noOverflow(page);
    }
    await page.evaluate(() => {
      HTMLElement.prototype.requestFullscreen = async () => {
        throw new Error("Test denied");
      };
    });
    await page.getByRole("button", { name: "عرض بملء الشاشة", exact: true }).click();
    await expect(page.locator(".live-notice")).toContainText("المتصفح لا يسمح");
    await expect(page.locator(".live-shell")).toBeVisible();
    await expect(page.locator(".live-product h2")).toHaveText(a.nameAr);
  });
});

test("Existing catalogue selection spans pages, searches by reference and sends product IDs without making copies", async ({
  page,
  context,
}) => {
  const state = await fixture(context, true);
  const extra = Array.from({ length: 26 }, (_, i) => ({
    ...product((100 + i).toString(16).padStart(24, "0"), `Article ${103 + i}`, 80),
    reference: `P-${String(103 + i).padStart(6, "0")}`,
    nameFr: `Article du catalogue ${103 + i}`,
  }));
  state.catalogueProducts.push(...extra);
  state.catalogueProducts.push({
    ...product("f".repeat(24), "Brouillon masqué", 80),
    status: "DRAFT",
    reference: "P-999999",
  });
  await page.goto("/admin?tab=live");
  await page.getByRole("button", { name: "Préparer", exact: true }).click();
  await expect(page.locator(".admin-live-picker button")).toHaveCount(24);
  await page.getByRole("button", { name: "Page suivante", exact: true }).click();
  await expect(page.locator(".admin-live-picker button")).toHaveCount(4);
  await expect(page.locator(".admin-live-catalogue-pages")).toContainText("2/2");
  const target = extra.at(-1)!;
  await page
    .getByLabel("Chercher un produit ou une référence", { exact: true })
    .fill(target.reference);
  await expect(page.locator(".admin-live-picker button")).toHaveCount(1);
  const selected = page.locator(".admin-live-picker button").filter({ hasText: target.reference });
  await selected.click();
  await expect(selected).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".admin-live-playlist li")).toHaveCount(1);
  await page.getByLabel("Titre du live", { exact: true }).fill("Sélection depuis le catalogue");
  await page.getByRole("button", { name: "Créer le live", exact: true }).click();
  await expect.poll(() => state.liveDefinitions.length).toBe(1);
  expect(state.liveDefinitions[0].productIds).toEqual([target.id]);
  expect(state.writePaths).toEqual(["/api/live/sessions"]);
  expect(state.catalogueReads.some((url) => new URL(url).searchParams.get("page") === "2")).toBe(
    true,
  );
  expect(
    state.catalogueReads.every((url) => new URL(url).searchParams.get("publication") === "ACTIVE"),
  ).toBe(true);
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

test("The immersive live shell does not remove navigation from shop or ordinary checkout", async ({
  page,
  context,
}) => {
  await fixture(context);
  for (const path of ["/shop", "/checkout"]) {
    await page.goto(path);
    await expect(page.locator(".site-header")).toBeVisible();
    await expect(page.locator("footer")).toHaveCount(1);
    await expect(page.locator(".live-shell")).toHaveCount(0);
  }
});

for (const size of [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
]) {
  test(`MediaMTX remains mounted on product changes and stops at end ${size.width}x${size.height}`, async ({
    page,
    context,
  }) => {
    await page.setViewportSize(size);
    const state = await fixture(context);
    state.videoProvider = "MEDIAMTX";
    state.mediaPlayerUrl = "/media-live/webrtc/fixture-store";
    state.videoViewers = 0;
    let playerReads = 0;
    await context.route("**/media-live/webrtc/**", (route) => {
      playerReads++;
      return route.fulfill({
        contentType: "text/html",
        body: '<html><body><video id="video" muted controls playsinline aria-label="FICTITIOUS STREAM"></video><div id="message"></div></body></html>',
      });
    });
    await page.goto(`/live?session=${id}`);
    await expect(page.locator(".live-product h2")).toHaveText(a.nameAr);
    await expect(page.locator(".live-viewers bdi")).toHaveText("0");
    await expect(page.getByRole("button", { name: "تشغيل الفيديو", exact: true })).toHaveCount(0);
    await expect(page.locator(".live-video iframe")).toHaveAttribute(
      "src",
      "/media-live/webrtc/fixture-store/?autoplay=true&muted=true&playsInline=true",
    );
    await expect.poll(() => playerReads).toBe(1);
    await expect(page.locator(".live-video")).toHaveClass(/live-video--media/);
    const canvas = (await page.locator(".live-canvas").boundingBox())!,
      player = (await page.locator(".live-video").boundingBox())!;
    expect(Math.abs(canvas.width - player.width)).toBeLessThan(2);
    expect(Math.abs(canvas.height - player.height)).toBeLessThan(2);
    // Leave native controls accessible, including at the sides of the blurred stream.
    const privacy = (await page.locator(".live-video-options").boundingBox())!;
    expect(privacy.y + privacy.height).toBeLessThanOrEqual(player.y + player.height - 64);
    const fit = (await page.locator(".live-fit").boundingBox())!;
    expect(fit.y + fit.height).toBeLessThanOrEqual(player.y + 1);
    await expect(page.locator(".live-fit")).toBeInViewport();
    await page.locator(".live-video-options summary").click();
    await expect(page.locator(".live-counting input")).toBeInViewport();
    await page.locator(".live-video-options summary").click();
    const card = (await page.locator(".live-product").boundingBox())!;
    expect(card.x + card.width <= player.x + 1 || card.y >= player.y + player.height - 1).toBe(
      true,
    );
    await expect(page.frameLocator("iframe").locator("#video")).toHaveCSS("object-fit", "contain");
    await expect(page.frameLocator("iframe").locator("video[data-live-background]")).toHaveCount(1);
    await page.getByRole("button", { name: "ملء الإطار", exact: true }).click();
    await expect(page.frameLocator("iframe").locator("#video")).toHaveCSS("object-fit", "cover");
    await page.getByRole("button", { name: "عرض الفيديو كاملاً", exact: true }).click();
    await expect(page.frameLocator("iframe").locator("#video")).toHaveCSS("object-fit", "contain");
    state.index = 1;
    state.revision++;
    state.videoViewers = 12;
    await expect(page.locator(".live-product h2")).toHaveText(b.nameAr);
    await expect(page.locator(".live-viewers bdi")).toHaveText("12");
    await expect(page.locator(".live-viewers")).toBeInViewport();
    expect(playerReads).toBe(1);
    expect(state.external).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    state.status = "ENDED";
    state.revision++;
    await expect(page.locator(".live-video iframe")).toHaveCount(0);
    await expect(page.locator(".live-viewers")).toHaveCount(0);
    expect(state.orderWrites).toHaveLength(0);
  });
}

test("MediaMTX never embeds an arbitrary URL from a malformed response", async ({
  page,
  context,
}) => {
  const state = await fixture(context);
  state.videoProvider = "MEDIAMTX";
  state.mediaPlayerUrl = "https://evil.invalid/player?token=private";
  await page.goto(`/live?session=${id}`);
  await expect(page.locator(".live-product h2")).toHaveText(a.nameAr);
  await expect(page.locator(".live-video iframe")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "تشغيل الفيديو", exact: true })).toHaveCount(0);
});

test("Regie offers only deployment-enabled MediaMTX and sends no stream credentials", async ({
  page,
  context,
}) => {
  const state = await fixture(context, true);
  state.mediaEnabled = true;
  await page.goto("/admin?tab=live");
  await page.getByRole("button", { name: "Préparer", exact: true }).click();
  await expect(page.getByLabel("Source vidéo", { exact: true })).toBeVisible();
  await page.getByLabel("Source vidéo", { exact: true }).selectOption("MEDIAMTX");
  await page.getByRole("button", { name: "Connexion OBS", exact: true }).click();
  await expect(page.getByLabel("Adresse du serveur OBS (WHIP)", { exact: true })).toHaveValue(
    "http://127.0.0.1:3131/media-live/webrtc/fixture-store/whip",
  );
  await page.getByRole("button", { name: "Préparer", exact: true }).click();
  await expect(
    page.getByLabel("Identifiant vidéo YouTube (facultatif)", { exact: true }),
  ).toHaveCount(0);
  await page.getByLabel("Titre du live", { exact: true }).fill("Recette serveur vidéo");
  await page.locator(".admin-live-picker button").first().click();
  await page.getByRole("button", { name: "Créer le live", exact: true }).click();
  await expect.poll(() => state.liveDefinitions.length).toBe(1);
  expect(state.liveDefinitions[0]).toMatchObject({ videoProvider: "MEDIAMTX", videoId: "" });
  expect(Object.keys(state.liveDefinitions[0]).some((k) => /token|key|password|url/i.test(k))).toBe(
    false,
  );
});

for (const size of [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
]) {
  test(`Private video key challenge and explicit rotation at ${size.width}x${size.height}`, async ({
    page,
    context,
  }, info) => {
    await page.setViewportSize(size);
    const state = await fixture(context, true);
    state.mediaEnabled = true;
    await page.goto("/admin?tab=live");
    await page.getByRole("button", { name: "Connexion OBS", exact: true }).click();
    const panel = page.getByRole("region", { name: "Connexion OBS et clé de diffusion" });
    const input = panel.getByLabel("Clé privée OBS", { exact: true });
    await expect(input).toHaveValue("");
    await expect(input).toBeDisabled();
    expect(state.keyCalls).toHaveLength(0);
    await page.screenshot({ path: info.outputPath("obs.png"), fullPage: true });
    await panel.getByRole("button", { name: "Afficher la clé", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByLabel("Mot de passe actuel", { exact: true }).fill("fake-password-only");
    await dialog
      .getByLabel("Code Authenticator ou code de secours", { exact: true })
      .fill("123456");
    await dialog.getByRole("button", { name: "Vérifier et afficher", exact: true }).click();
    await expect(input).toHaveValue("fixture-store:" + "a".repeat(64));
    await expect(dialog).not.toBeVisible();
    // Never write to the machine clipboard, including when simulating a denied permission.
    await page.evaluate((deny) => {
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (text: string) => {
            if (deny) throw new DOMException("Denied", "NotAllowedError");
            if (text !== "fixture-store:" + "a".repeat(64)) throw new Error("Incorrect token");
          },
        },
      });
    }, size.width === 390);
    await panel.getByRole("button", { name: "Copier la clé", exact: true }).click();
    if (size.width === 390) {
      await expect(panel).toContainText("Texte sélectionné");
      await expect(input).toBeFocused();
      expect(
        await input.evaluate(
          (el: HTMLInputElement) => el.selectionStart === 0 && el.selectionEnd === el.value.length,
        ),
      ).toBe(true);
    } else {
      await expect(panel).toContainText("Copié dans le presse-papiers.");
    }
    await panel.getByRole("button", { name: "Masquer", exact: true }).click();
    await expect(input).toHaveValue("");
    await expect(input).toBeDisabled();
    await panel.getByRole("button", { name: "Régénérer la clé", exact: true }).click();
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("L’ancienne clé cessera de fonctionner immédiatement.");
    await dialog.getByLabel("Mot de passe actuel", { exact: true }).fill("fake-password-only");
    await dialog
      .getByLabel("Code Authenticator ou code de secours", { exact: true })
      .fill("654321");
    await dialog.getByRole("checkbox").check();
    await dialog.getByRole("button", { name: "Confirmer la régénération", exact: true }).click();
    await expect(dialog).not.toBeVisible();
    await expect(panel).toContainText("Nouvelle clé créée.");
    await expect(input).toHaveValue("");
    await expect(input).toBeDisabled();
    expect(state.keyCalls.map((x) => x.action)).toEqual(["reveal", "rotate"]);
    expect(state.keyCalls[1].body).toMatchObject({
      confirm: true,
      expectedRevision: "1".repeat(64),
    });
    expect(state.orderWrites).toHaveLength(0);
    await noOverflow(page);
    await page.screenshot({ path: info.outputPath("video-key-panel.png"), fullPage: true });
  });
}

test("Audience counts match in the control room and public live and disappear on a failed reading", async ({
  page,
  context,
}, info) => {
  const state = await fixture(context, true);
  state.mediaEnabled = true;
  state.videoProvider = "MEDIAMTX";
  state.mediaPlayerUrl = "/media-live/webrtc/fixture-store";
  state.videoViewers = 3;
  const viewer = await context.newPage();
  await viewer.setViewportSize({ width: 320, height: 568 });
  await page.setViewportSize({ width: 390, height: 844 });
  await Promise.all([page.goto("/admin?tab=live"), viewer.goto("/live")]);
  const badge = viewer.locator(".live-viewers bdi"),
    dashboard = page.locator(".admin-live-viewers bdi");
  await expect(badge).toHaveText("3");
  await expect(dashboard).toHaveText("3");
  await expect(dashboard).toBeInViewport();
  await expect(badge).toBeInViewport();
  expect(state.presence).toBe(0);
  for (const tab of [viewer, page])
    expect(await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await viewer.screenshot({ path: info.outputPath("live-mobile.png") });
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(dashboard).toBeInViewport();
  await page.screenshot({ path: info.outputPath("regie.png") });
  state.videoViewers = 0;
  await expect(badge).toHaveText("0");
  await expect(dashboard).toHaveText("0");
  state.videoViewers = null;
  await expect(badge).toHaveCount(0);
  await expect(dashboard).toHaveText("—");
  state.videoViewers = 8;
  state.videoProvider = "YOUTUBE";
  await expect(dashboard).toHaveCount(0);
  await expect(badge).toHaveCount(0);
  expect(state.orderWrites).toHaveLength(0);
});

test("HLS fallback keeps the same public live and product", async ({ page, context }) => {
  const s = await fixture(context);
  Object.assign(s, {
    videoProvider: "MEDIAMTX",
    adaptive: true,
    mediaPlayerUrl: "/media-live/webrtc/imad-demo",
  });
  let hits = 0;
  await context.route("**/media-live/hls/**", (route) => {
    hits++;
    return route.fulfill({ status: 404, body: "" });
  });
  await context.route("**/media-live/webrtc/**", (route) =>
    route.fulfill({ contentType: "text/html", body: '<video id="video"></video>' }),
  );
  await page.goto("/live");
  await expect(page.locator(".live-video iframe")).toBeVisible({ timeout: 16000 });
  await expect(page.locator(".live-video iframe")).toHaveAttribute(
    "src",
    "/media-live/webrtc/imad-demo/?autoplay=true&muted=true&playsInline=true",
  );
  expect(hits).toBeGreaterThan(0);
  await expect(page.locator(".live-hls")).toHaveCount(0);
  s.status = "ENDED";
  await expect(page.locator(".live-video iframe")).toHaveCount(0);
  expect(s.orderWrites).toHaveLength(0);
});

test("HLS relay switches quality and pins a single player across products", async ({
  page,
  context,
}, info) => {
  test.skip(process.env.IMAD_HLS_FIXTURE !== "1", "Requires the isolated local relay");
  const s = await fixture(context);
  Object.assign(s, {
    videoProvider: "MEDIAMTX",
    adaptive: true,
    videoViewers: 1,
    mediaPlayerUrl: "/media-live/webrtc/imad-demo",
  });
  let masters = 0;
  await context.route("**/media-live/hls/imad-demo/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/auto.m3u8") && route.request().method() === "GET") masters++;
    const response = await route.fetch({ url: "http://127.0.0.1:18988" + path });
    await route.fulfill({ response });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/live");
  const video = page.locator("video.live-hls");
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 14000 })
    .toBeGreaterThan(0.5);
  await expect(video).toHaveJSProperty("muted", true);
  await expect(video).toHaveJSProperty("playsInline", true);
  await expect(page.locator(".live-sound")).toBeInViewport();
  const quality = page.locator(".live-quality");
  await expect(quality).toHaveValue("-1");
  const frames = () =>
    video.evaluate((v: HTMLVideoElement) => v.getVideoPlaybackQuality().totalVideoFrames);
  const before = await frames();
  await expect.poll(frames, { timeout: 10000 }).toBeGreaterThan(before + 35);
  await expect(page.locator(".live-viewers bdi")).toHaveText("1");
  await page.screenshot({ path: info.outputPath("phone.png") });
  await page.getByRole("button", { name: "تفعيل الصوت" }).click();
  await expect(video).toHaveJSProperty("muted", false);
  await expect(page.locator(".live-sound")).toHaveCount(0);
  for (const width of [360, 540]) {
    await quality.selectOption({ label: width + "p" });
    await expect
      .poll(() => video.evaluate((v: HTMLVideoElement) => v.videoWidth), { timeout: 12000 })
      .toBe(width);
  }
  await quality.selectOption("-1");
  s.index = 1;
  s.revision++;
  await expect(page.getByText(b.nameAr).first()).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 900 });
  const after = await frames();
  await expect.poll(frames, { timeout: 10000 }).toBeGreaterThan(after + 30);
  await page.screenshot({ path: info.outputPath("desktop.png") });
  await expect(video).toHaveJSProperty("muted", false);
  expect(masters).toBe(1);
  expect(s.orderWrites).toHaveLength(0);
  s.status = "ENDED";
  await expect(video).toHaveCount(0);
});

test("Public page waits for OBS, autoplays on arrival and reconnects after signal loss", async ({
  page,
  context,
}) => {
  const s = await fixture(context);
  Object.assign(s, {
    videoProvider: "MEDIAMTX",
    videoSignal: false,
    videoViewers: 0,
    mediaPlayerUrl: "/media-live/webrtc/imad-demo",
  });
  let reads = 0;
  await context.route("**/media-live/webrtc/**", (route) => {
    reads++;
    return route.fulfill({
      contentType: "text/html",
      body: '<video id="video" muted playsinline controls></video>',
    });
  });
  await page.goto("/live");
  const waiting = page.getByText(/في انتظار إشارة البث/);
  await expect(waiting).toBeVisible();
  expect(reads).toBe(0);
  s.videoSignal = true;
  await expect(page.locator(".live-video iframe")).toHaveAttribute("src", /muted=true/);
  await expect(page.locator(".live-sound")).toBeVisible();
  expect(reads).toBe(1);
  s.videoSignal = false;
  await expect(waiting).toBeVisible();
  await expect(page.locator(".live-video iframe")).toHaveCount(0);
  s.videoSignal = true;
  await expect.poll(() => reads).toBe(2);
  expect(s.orderWrites).toEqual([]);
  expect(s.presence).toBe(0);
});
test("Ending the session cancels pending HLS warm-up without loading WebRTC", async ({
  page,
  context,
}) => {
  const s = await fixture(context);
  Object.assign(s, {
    videoProvider: "MEDIAMTX",
    videoSignal: true,
    adaptive: true,
    mediaPlayerUrl: "/media-live/webrtc/imad-demo",
  });
  let probes = 0;
  await context.route("**/media-live/hls/**", (route) => {
    if (route.request().method() === "HEAD") probes++;
    return route.fulfill({ status: 404, body: "" });
  });
  await page.goto("/live");
  await expect.poll(() => probes).toBeGreaterThan(0);
  s.status = "ENDED";
  await expect(page.locator(".live-hls")).toHaveCount(0);
  await expect(page.locator(".live-video iframe")).toHaveCount(0);
  await expect(page.locator(".live-sound")).toHaveCount(0);
});

test("Studio separates video signal from zero audience and retains the playlist across views", async ({
  page,
  context,
}, info) => {
  const state = await fixture(context, true);
  state.videoProvider = "MEDIAMTX";
  state.mediaEnabled = true;
  state.videoSignal = true;
  state.videoViewers = 0;
  state.adaptive = true;
  await page.goto("/admin?tab=live");
  const signal = page.locator(".studio-signal");
  await expect(signal).toHaveText("Signal OBS reçu");
  await expect(page.getByText("Actualisation incomplète", { exact: true })).toHaveCount(0);
  await expect(page.locator(".admin-live-viewers bdi")).toHaveText("0");
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [320, 568],
    [844, 390],
    [768, 1024],
  ]) {
    await page.setViewportSize({ width, height });
    await noOverflow(page);
    if (height >= 844)
      await expect(page.getByRole("button", { name: "Suivant", exact: true })).toBeInViewport();
    await page.screenshot({ path: info.outputPath("studio-" + width + ".png"), fullPage: true });
  }
  state.videoSignal = false;
  await expect(signal).toHaveText("En attente du signal OBS", { timeout: 7500 });
  await page.getByRole("button", { name: "Préparer", exact: true }).click();
  await page.getByLabel("Titre du live", { exact: true }).fill("Collection du soir");
  await page.locator(".admin-live-picker button").first().click();
  await page.getByRole("button", { name: "Connexion OBS", exact: true }).click();
  await expect(page.getByLabel("Clé privée OBS", { exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Préparer", exact: true }).click();
  await expect(page.getByLabel("Titre du live", { exact: true })).toHaveValue("Collection du soir");
  await expect(page.locator(".admin-live-playlist li")).toHaveCount(1);
  await page.getByRole("button", { name: "Régie En direct", exact: true }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("#admin-language").selectOption("ar");
  await expect(page.locator(".admin-live")).toHaveAttribute("dir", "rtl");
  await expect(signal).toContainText("انتظار");
  for (const name of ["السابق", "التالي", "إنهاء البث"])
    await expect(page.getByRole("button", { name, exact: true })).toBeVisible();
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath("studio-ar.png"), fullPage: true });
  expect(state.writePaths).toEqual([]);
});
test("Studio lists upcoming sessions and keeps ended sessions in history", async ({
  page,
  context,
}, info) => {
  const state = await fixture(context, true);
  state.status = "DRAFT";
  state.mediaEnabled = true;
  await page.goto("/admin?tab=live");
  await expect(page.locator(".studio-upcoming")).toContainText("Brouillon");
  await page.screenshot({ path: info.outputPath("upcoming.png"), fullPage: true });
  await page.getByRole("button", { name: "Modifier", exact: true }).click();
  await expect(page.getByLabel("Titre du live", { exact: true })).toHaveValue(
    "Live de démonstration",
  );
  await page.getByRole("button", { name: "Annuler la modification" }).click();
  state.status = "ENDED";
  await page.getByRole("button", { name: "Historique", exact: true }).click();
  await page.locator(".studio-history summary").first().click();
  await expect(page.locator(".studio-history .admin-live-stats")).toBeVisible();
  await expect(page.getByRole("button", { name: "Démarrer", exact: true })).toHaveCount(0);
  expect(state.writePaths).toEqual([]);
});
