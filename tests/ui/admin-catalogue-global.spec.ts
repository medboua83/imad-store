import { expect, test, type Page } from "@playwright/test";
import { catalogueOperationsRead } from "./catalogue-operations-fixture";
const category = {
  id: "111111111111111111111111",
  slug: "global-fixture",
  nameFr: "Accessoires",
  nameAr: "إكسسوارات",
  nameEn: "Accessories",
};
function products() {
  return Array.from({ length: 151 }, (_, n) => {
    const i = 150 - n;
    return {
      id: (i + 500).toString(16).padStart(24, "0"),
      reference: "P-" + String(i + 1).padStart(6, "0"),
      slug: "global-fixture-" + i,
      nameFr: "Article " + String(i).padStart(3, "0"),
      nameAr: "منتج " + i,
      nameEn: "Product " + i,
      descriptionFr: "Recette isolée",
      descriptionAr: "تجريبي",
      descriptionEn: "Fixture",
      price: 200,
      status: i === 149 ? "DRAFT" : "ACTIVE",
      category,
      images: ["/images/catalogue-test/chale.webp"],
      variants: [
        {
          id: (i + 1000).toString(16).padStart(24, "0"),
          sku: "GLOBAL-" + String(i).padStart(3, "0"),
          color: "#000000",
          colorNameFr: "Noir",
          colorNameAr: "أسود",
          colorNameEn: "Black",
          size: "M",
          stock: i === 0 ? 0 : 5,
        },
      ],
    };
  });
}
async function fixture(page: Page, complete = false) {
  const rows = complete ? products().slice(-30) : products(),
    writes: string[] = [],
    searches: string[] = [];
  const state = { fail: false, invalid: false, slow: false };
  await page.addInitScript(() => {
    localStorage.setItem("adminToken", "isolated-global-catalogue");
    localStorage.setItem("imad-admin-language", "fr");
  });
  await page.route("**/api/**", async (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (req.method() !== "GET") {
      writes.push(url.pathname);
      return route.fulfill({ status: 405 });
    }
    if (url.pathname === "/api/products/admin/search") {
      searches.push(url.searchParams.get("search") ?? "");
      if (state.fail) return route.fulfill({ status: 503, json: { success: false } });
      if (state.invalid)
        return route.fulfill({
          json: {
            success: true,
            data: [],
            total: 151,
            totalPages: 7,
            page: 1,
            pageSize: 24,
            summary: { active: 150, units: 745, low: 1 },
          },
        });
      if (state.slow && url.searchParams.get("search") === "GLOBAL-000")
        await new Promise((r) => setTimeout(r, 450));
    }
    if (await catalogueOperationsRead(route, rows)) return;
    const data =
      url.pathname === "/api/products/admin/catalog"
        ? rows.slice(0, 100)
        : url.pathname === "/api/categories"
          ? [category]
          : [];
    return route.fulfill({
      json: {
        success: true,
        data,
        total: url.pathname === "/api/products/admin/catalog" ? rows.length : data.length,
        unread: 0,
      },
    });
  });
  return { rows, writes, searches, state };
}
for (const width of [320, 390, 1440])
  test(`Global product search, pagination and drafts work at ${width}px`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width, height: 900 });
    const f = await fixture(page);
    await page.goto("/admin?tab=products");
    const count = page.locator(".admin-catalogue-results"),
      list = page.locator(".admin-product-list"),
      search = page.getByRole("searchbox", { name: "Rechercher un produit", exact: true });
    await expect(count).toContainText("151 résultats");
    await expect(list.locator(":scope > article")).toHaveCount(24);
    await expect(page.locator(".product-stock-summary > div").first().locator("strong")).toHaveText(
      "150",
    );
    const pager = page.getByRole("navigation", {
      name: "Navigation des produits, début",
      exact: true,
    });
    await pager.getByRole("button", { name: "Page suivante", exact: true }).click();
    await expect(pager).toContainText("Page 2 sur 7");
    await expect(count).toBeFocused();
    expect(await count.evaluate((el) => el.getBoundingClientRect().top)).toBeLessThan(150);
    await search.fill("GLOBAL-000");
    await expect(list.locator(":scope > article")).toHaveCount(1);
    await expect(list).toContainText("Article 000");
    await list.getByRole("button", { name: "Modifier Article 000", exact: true }).click();
    const name = page.getByLabel("Nom français", { exact: true });
    await name.fill("Brouillon conservé");
    f.rows.find((p) => p.slug === "global-fixture-0")!.nameFr = "Article ancien actualisé";
    await page.getByRole("button", { name: "Actualiser", exact: true }).click();
    await expect(name).toHaveValue("Brouillon conservé");
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Recharger cette fiche", exact: true }).click();
    await expect(name).toHaveValue("Article ancien actualisé");
    await page.getByRole("button", { name: "Fermer la fiche", exact: true }).click();
    // Closing restores focus on the next animation frame. Wait for that handoff
    // before fill("") sends Delete, otherwise it can target the heading instead.
    await expect(page.getByRole("heading", { name: "Produits et stocks", exact: true })).toBeFocused();
    await search.fill("");
    await expect(search).toHaveValue("");
    await page.getByRole("combobox", { name: "Publication", exact: true }).selectOption("DRAFT");
    await expect(count).toContainText("1 résultat");
    await expect(list).toContainText("Article 149");
    await page.getByRole("combobox", { name: "Publication", exact: true }).selectOption("ALL");
    await page.getByRole("combobox", { name: "Stock", exact: true }).selectOption("OUT");
    await expect(list).toContainText("Article ancien actualisé");
    expect(f.searches).toContain("GLOBAL-000");
    expect(f.writes).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({ path: info.outputPath(`global-products-${width}.png`) });
  });
test("A delayed obsolete search cannot replace newer product results", async ({ page }) => {
  const f = await fixture(page);
  await page.goto("/admin?tab=products");
  await expect(page.locator(".admin-catalogue-results")).toContainText("151 résultats");
  f.state.slow = true;
  const search = page.getByRole("searchbox", { name: "Rechercher un produit", exact: true });
  await search.fill("GLOBAL-000");
  await expect.poll(() => f.searches.includes("GLOBAL-000")).toBe(true);
  await search.fill("GLOBAL-150");
  await expect(page.locator(".admin-product-list")).toContainText("Article 150");
  await page.waitForTimeout(550);
  await expect(page.locator(".admin-product-list")).not.toContainText("Article 000");
  expect(f.writes).toEqual([]);
});
test("Unavailable and malformed catalogue reads do not invent empty results", async ({ page }) => {
  const f = await fixture(page);
  f.state.invalid = true;
  await page.goto("/admin?tab=products");
  await expect(
    page.getByRole("alert").filter({ hasText: "Le catalogue n’a pas pu être actualisé" }),
  ).toBeVisible();
  await expect(page.locator(".admin-catalogue-results")).toContainText("—");
  await expect(
    page.getByRole("heading", { name: "Aucun produit trouvé", exact: true }),
  ).toHaveCount(0);
  f.state.invalid = false;
  await page.getByRole("button", { name: "Réessayer", exact: true }).click();
  await expect(page.locator(".admin-catalogue-results")).toContainText("151 résultats");
  f.state.fail = true;
  await page.getByRole("button", { name: "Actualiser", exact: true }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Le catalogue n’a pas pu être actualisé" }),
  ).toBeVisible();
  await expect(page.locator(".admin-catalogue-results")).toContainText("151 résultats");
  expect(f.writes).toEqual([]);
});
test("A complete small catalogue also paginates and accepts a reference without its hyphen", async ({
  page,
}) => {
  const f = await fixture(page, true);
  await page.goto("/admin?tab=products");
  await expect(page.locator(".admin-catalogue-results")).toContainText("30 résultats");
  await expect(page.locator(".admin-product-list > article")).toHaveCount(24);
  await page
    .getByRole("navigation", { name: "Navigation des produits, début", exact: true })
    .getByRole("button", { name: "Page suivante", exact: true })
    .click();
  await expect(page.locator(".admin-product-list > article")).toHaveCount(6);
  await page.getByRole("searchbox", { name: "Rechercher un produit", exact: true }).fill("p000001");
  await expect(page.locator(".admin-product-list > article")).toHaveCount(1);
  await expect(page.locator(".admin-product-list")).toContainText("Article 000");
  expect(f.searches).toEqual([]);
  expect(f.writes).toEqual([]);
});
