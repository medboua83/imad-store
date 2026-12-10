import { expect, test, type Page } from "@playwright/test";

async function fixture(page: Page, options: { failed?: boolean; populated?: boolean; arabic?: boolean } = {}) {
    const category = { id: "111111111111111111111111", slug: "premiere-collection", nameFr: "Première collection", nameAr: "أول مجموعة", nameEn: "First collection" };
    let categories = options.populated ? [category] : [];
    const writes: string[] = [];
    await page.addInitScript(arabic => {
        localStorage.setItem("adminToken", "isolated-first-category");
        localStorage.setItem("imad-admin-language", arabic ? "ar" : "fr");
    }, options.arabic === true);
    await page.route("**/api/**", async route => {
        const request = route.request(), path = new URL(request.url()).pathname;
        if (request.method() !== "GET") {
            writes.push(path);
            if (path !== "/api/categories" || request.method() !== "POST") return route.fulfill({ status: 405 });
            categories = [{ ...category, ...request.postDataJSON() }];
            return route.fulfill({ json: { success: true, data: categories[0] } });
        }
        if (path === "/api/categories" && options.failed) return route.fulfill({ status: 503 });
        const data = path === "/api/categories" ? categories : [];
        return route.fulfill({ json: { success: true, data, total: 0, unread: 0 } });
    });
    return writes;
}
for (const width of [320, 390, 768, 1440]) {
    test(`First category journey retains unsaved product at ${width}px`, async ({ page }, info) => {
        await page.setViewportSize({ width, height: 900 });
        const writes = await fixture(page);
        await page.goto("/admin?tab=products");
        await page.getByRole("button", { name: "Ajouter un produit", exact: true }).first().click();
        await page.locator(".product-editor").getByLabel("Nom français", { exact: true }).fill("Ma veste à conserver");
        await page.locator(".product-editor").getByLabel("Nom arabe", { exact: true }).fill("سترة للاختبار");
        await expect(page.getByRole("note")).toContainText("Commencez par une catégorie");
        await page.getByRole("note").screenshot({ path: info.outputPath(`first-category-help-${width}.png`) });
        await page.getByRole("button", { name: "Créer ma première catégorie", exact: true }).click();
        await expect(page).toHaveURL(/tab=categories/);
        expect(writes).toEqual([]);
        await page.locator(".admin-category-form").getByLabel("Nom français", { exact: true }).fill("Première collection");
        await page.locator(".admin-category-form").getByLabel("Nom arabe", { exact: true }).fill("أول مجموعة");
        await page.locator(".admin-category-form").getByLabel("Nom anglais", { exact: true }).fill("First collection");
        await page.getByRole("button", { name: "Créer la catégorie", exact: true }).click();
        await expect(page.getByText("Catégorie ajoutée.", { exact: true })).toBeVisible();
        await page.getByRole("button", { name: "Revenir au produit en cours", exact: true }).click();
        await expect(page.locator(".product-editor").getByLabel("Nom français", { exact: true })).toHaveValue("Ma veste à conserver");
        await expect(page.locator(".product-editor").getByLabel("Nom arabe", { exact: true })).toHaveValue("سترة للاختبار");
        await page.getByRole("combobox", { name: "Catégorie du produit", exact: true }).selectOption("111111111111111111111111");
        await expect(page.getByRole("note")).toHaveCount(0);
        expect(writes).toEqual(["/api/categories"]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        await page.screenshot({ path: info.outputPath(`first-category-${width}.png`) });
    });
}
test("A failed category read does not claim that the catalogue is empty", async ({ page }) => {
    await fixture(page, { failed: true });
    await page.goto("/admin?tab=products");
    await page.getByRole("button", { name: "Ajouter un produit", exact: true }).first().click();
    await expect(page.getByRole("alert").filter({ hasText: "Certaines données n’ont pas pu être actualisées." })).toBeVisible();
    await expect(page.getByRole("button", { name: "Créer ma première catégorie", exact: true })).toHaveCount(0);
});
test("Existing categories do not show the first category message", async ({ page }) => {
    await fixture(page, { populated: true });
    await page.goto("/admin?tab=products");
    await page.getByRole("button", { name: "Ajouter un produit", exact: true }).first().click();
    await expect(page.getByRole("combobox", { name: "Catégorie du produit", exact: true }).locator("option")).toHaveCount(2);
    await expect(page.getByRole("button", { name: "Créer ma première catégorie", exact: true })).toHaveCount(0);
});
test("First category guidance and return are translated in Arabic", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const writes = await fixture(page, { arabic: true });
    await page.goto("/admin?tab=products");
    await page.getByRole("button", { name: "إضافة منتج", exact: true }).first().click();
    await expect(page.getByRole("note")).toContainText("ابدؤوا بإنشاء فئة");
    await page.getByRole("button", { name: "إنشاء أول فئة", exact: true }).click();
    await page.getByRole("button", { name: "العودة إلى المنتج الجاري", exact: true }).click();
    await expect(page.getByRole("note")).toBeVisible();
    expect(writes).toEqual([]);
});
