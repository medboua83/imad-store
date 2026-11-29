import { test, expect, type Page } from "@playwright/test";
const product = {
    id: "111111111111111111111111",
    slug: "test-product",
    status: "ACTIVE",
    categoryId: "333333333333333333333333",
    nameFr: "Produit fictif",
    nameAr: "منتج تجريبي",
    nameEn: "Test product",
    price: 100,
    images: [],
    variants: [
        {
            id: "222222222222222222222222",
            sku: "TEST-UI",
            stock: 10,
            color: "#000000",
            colorNameFr: "Noir",
            colorNameAr: "أسود",
            colorNameEn: "Black",
            size: "42",
        },
    ],
};
const cart = {
    productId: product.id,
    productSlug: product.slug,
    variantId: product.variants[0].id,
    nameFr: product.nameFr,
    nameAr: product.nameAr,
    nameEn: product.nameEn,
    image: "",
    images: [],
    colorNameFr: "Noir",
    colorNameAr: "أسود",
    colorNameEn: "Black",
    size: "42",
    price: 100,
    quantity: 1,
    stock: 10,
};
async function fixture(page: Page, direct = true, failOnce = false) {
    const settings = {
        id: "settings",
        directSiteConfirmation: direct,
        shippingCost: 30,
        freeShippingMin: 500,
        codEnabled: true,
        whatsappAssistanceAvailable: true,
    };
    const requests: { key: string | undefined; body: any }[] = [];
    await page.addInitScript((item) => {
        localStorage.setItem(
            "imad-store-cart",
            JSON.stringify({ state: { items: [item] }, version: 0 }),
        );
        localStorage.setItem("adminToken", "isolated-ui-fixture");
    }, cart);
    await page.route("**/api/**", async (route) => {
        const req = route.request(),
            path = new URL(req.url()).pathname;
        let result: any = { success: true, data: [], total: 0, unread: 0 };
        if (path === "/api/settings") {
            if (req.method() === "PUT") Object.assign(settings, req.postDataJSON());
            result = { success: true, data: settings };
        } else if (path === "/api/products/test-product") result.data = product;
        else if (path === "/api/orders" && req.method() === "POST") {
            const body = req.postDataJSON();
            requests.push({ key: req.headers()["idempotency-key"], body });
            if (failOnce && requests.length === 1) return route.abort("failed");
            await new Promise((resolve) => setTimeout(resolve, 150));
            result.data = {
                id: "444444444444444444444444",
                totalAmount: body.expectedTotal,
                shippingCost: settings.shippingCost,
                street: body.customer.street,
                city: body.customer.city,
                items: [{ id: "receipt-line", quantity: 1, unitPrice: 100,
                    product: { ...product, images: ["/images/catalogue-test/sac.webp", "/images/catalogue-test/abaya.webp"], colorPhotos: [{colorKey: "#000000|noir", image: "/images/catalogue-test/abaya.webp"}] },
                    variant: product.variants[0],
                }],
                status: direct ? "CONFIRMED" : "PENDING",
                confirmationMethod: direct ? "SITE" : null,
                confirmedAt: direct ? "2026-10-22T08:00:00.000Z" : null,
                aiServiceConsent: body.aiServiceConsent,
                aiServiceConsentVersion: body.aiServiceConsentVersion,
            };
        }
        await route.fulfill({ json: result });
    });
    return { settings, requests };
}
async function fillCheckout(page: Page, phone = "0600000099") {
    await page.goto("/checkout");
    await page.getByLabel("الاسم الكامل").fill("Client fictif");
    await page.getByLabel("رقم الهاتف", { exact: false }).fill(phone);
    await page.getByLabel("المدينة", { exact: false }).fill("Rabat");
    await page.getByLabel("عنوان التوصيل", { exact: false }).fill("Adresse fictive 1");
}
test("A saved cart hydrates without React text mismatches and survives reload", async ({
    page,
}) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
        if (message.type() === "error" && /hydration|#418|server rendered/i.test(message.text()))
            errors.push(message.text());
    });
    await fixture(page);
    await page.goto("/checkout");
    await expect(
        page.getByRole("button", { name: "فتح السلة، 1 قطعة", exact: true }),
    ).toBeVisible();
    await page.reload();
    await expect(
        page.getByRole("button", { name: "فتح السلة، 1 قطعة", exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "فتح السلة، 1 قطعة", exact: true }).click();
    await expect(page.getByRole("dialog")).toContainText("130,00");
    expect(errors).toEqual([]);
});
for (const viewport of [
    { width: 390, height: 844 },
    { width: 1440, height: 1000 },
]) {
    test(`direct checkout review/edit/one commit at ${viewport.width}px`, async ({
        page,
    }, info) => {
        await page.setViewportSize(viewport);
        const { requests } = await fixture(page);
        await fillCheckout(page);
        await expect(page.getByRole("checkbox", { name: /واتساب/ })).toHaveCount(0);
        await page.getByRole("button", { name: "مراجعة الطلب", exact: true }).click();
        const review = page.getByRole("region", { name: "راجعوا طلبكم قبل التأكيد النهائي" });
        await expect(review).toBeVisible();
        await expect(review).toContainText("Client fictif");
        await expect(review).toContainText("130,00");
        expect(requests).toHaveLength(0);
        await page.getByRole("button", { name: "تعديل المعلومات", exact: true }).click();
        // Editing returns focus on the next frame. Wait before filling another field.
        await expect(page.getByLabel("الاسم الكامل")).toBeFocused();
        await page.getByLabel("المدينة", { exact: false }).fill("Tanger");
        await expect(page.getByLabel("المدينة", { exact: false })).toHaveValue("Tanger");
        await expect(page.getByLabel("الاسم الكامل")).toHaveValue("Client fictif");
        await expect(review).toHaveCount(0);
        await page.getByRole("button", { name: "مراجعة الطلب", exact: true }).click();
        await expect(review).toContainText("طنجة");
        expect(requests).toHaveLength(0);
        expect(
            await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        ).toBe(true);
        await page.screenshot({
            path: info.outputPath(`review-${viewport.width}.png`),
            fullPage: true,
        });
        await page
            .getByRole("button", { name: "أؤكد طلبي", exact: true })
            .evaluate((button: HTMLButtonElement) => {
                button.click();
                button.click();
            });
        await expect(
            page.getByText("تم تأكيد طلبكم مباشرة على الموقع. لا يلزم تأكيد إضافي عبر واتساب."),
        ).toBeVisible();
        expect(requests).toHaveLength(1);
        expect(requests[0].body).toMatchObject({
            confirmationMode: "SITE",
            aiServiceConsent: false,
            expectedTotal: 130,
            customer: { fullName: "Client fictif", city: "tangier", street: "Adresse fictive 1", phone: "0600000099" },
        });
    });
}
test("standard checkout has no customer AI option", async ({ page }) => {
    const { requests } = await fixture(page, false);
    await fillCheckout(page, "+212600000099");
    await expect(page.locator('input[name="aiServiceConsent"]')).toHaveCount(0);
    await page.getByRole("button", { name: "مراجعة الطلب", exact: true }).click();
    await page.getByRole("button", { name: "أؤكد طلبي", exact: true }).click();
    await expect(page.getByText("سيتواصل معكم فريقنا لتأكيد التفاصيل.")).toBeVisible();
    expect(requests).toHaveLength(1);
    expect(requests[0].body.confirmationMode).toBeUndefined();
    expect(requests[0].body.aiServiceConsent).toBe(false);
});

test("delivery charges stay visible and a changed fee requires a new review before any order", async ({ page }) => {
    await page.setViewportSize({width: 390, height: 844});
    const {settings, requests} = await fixture(page, false);
    await fillCheckout(page);
    await expect(page.locator(".checkout-visible-shipping")).toContainText("30,00 MAD");
    await page.getByRole("button", {name: "مراجعة الطلب", exact: true}).click();
    const review = page.locator("#checkout-final-review");
    await expect(review).toContainText("30,00 MAD");
    await expect(review.locator(".bag-grand-total")).toContainText("130,00");
    expect(requests).toHaveLength(0);
    settings.shippingCost = 45;
    await page.getByRole("button", {name: "أؤكد طلبي", exact: true}).click();
    await expect(page.locator(".checkout-submission-error")).toContainText("تغيرت رسوم التوصيل");
    expect(requests).toHaveLength(0);
    await page.getByRole("button", {name: "مراجعة الطلب", exact: true}).click();
    await expect(review).toContainText("45,00 MAD");
    await expect(review.locator(".bag-grand-total")).toContainText("145,00");
    expect(requests).toHaveLength(0);
    await page.getByRole("button", {name: "أؤكد طلبي", exact: true}).click();
    await expect.poll(() => requests.length).toBe(1);
    expect(requests[0].body.expectedTotal).toBe(145);
});

for (const width of [320, 390, 1440]) {
    test(`Final confirmation popup keeps saved products and delivery fees after clearing the basket at ${width}px`, async ({page}, info) => {
        await page.setViewportSize({width, height: 844});
        const {requests} = await fixture(page, false);
        await fillCheckout(page);
        await page.getByRole("button", {name: "مراجعة الطلب", exact: true}).click();
        const confirmation = page.getByRole("dialog", {name: "مراجعة الطلب والتوصيل", exact: true});
        await expect(confirmation).toBeVisible();
        await expect(confirmation.locator(".checkout-confirm-actions")).toContainText("30,00 MAD");
        expect(await confirmation.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
        expect(requests).toHaveLength(0);
        await page.keyboard.press("Escape");
        await expect(confirmation).not.toBeVisible();
        expect(requests).toHaveLength(0);
        await page.getByRole("button", {name: "مراجعة الطلب", exact: true}).click();
        await expect(confirmation).toBeVisible();
        await page.getByRole("button", {name: "أؤكد طلبي", exact: true}).click();
        const popup = page.getByRole("dialog", {name: "وصلنا طلبكم، شكراً لكم."});
        await expect(popup).toBeVisible();
        await expect(popup).toContainText("منتج تجريبي");
        await expect(popup).toContainText("أسود · 42");
        await expect(popup).toContainText("TEST-UI");
        await expect(popup.locator(".order-receipt-shipping")).toContainText("30,00 MAD");
        await expect(popup.locator(".order-receipt-total")).toContainText("130,00 MAD");
        await expect(popup.locator(".order-receipt-items img")).toHaveAttribute("src", /abaya\.webp/);
        await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("imad-store-cart")!).state.items.length)).toBe(0);
        expect(await popup.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
        await page.screenshot({path: info.outputPath(`confirmation-popup-${width}.png`)});
        await page.keyboard.press("Escape");
        await expect(popup).not.toBeVisible();
        const reopen = page.getByRole("button", {name: "عرض تفاصيل الطلب", exact: true});
        await expect(reopen).toBeFocused();
        await reopen.click();
        await expect(popup.locator(".order-receipt-shipping")).toContainText("30,00 MAD");
        expect(requests).toHaveLength(1);
    });
}
for (const phone of ["06.12.34.56.78", "+212 (612) 34.56-78"]) {
    test(`Checkout submits the validated phone without separators: ${phone}`, async ({ page }) => {
        const { requests } = await fixture(page, false);
        await fillCheckout(page, phone);
        await page.getByRole("button", { name: "مراجعة الطلب", exact: true }).click();
    await page.getByRole("button", { name: "أؤكد طلبي", exact: true }).click();
        await expect(page.getByText("سيتواصل معكم فريقنا لتأكيد التفاصيل.")).toBeVisible();
        expect(requests).toHaveLength(1);
        expect(requests[0].body.customer.phone).toBe(
            phone.startsWith("+") ? "+212612345678" : "0612345678",
        );
    });
}
test("delivery fields use official cities and preserve local delivery phone", async ({
    page,
}, info) => {
    const { requests } = await fixture(page, false);
    await fillCheckout(page, "0600000099");
    const city = page.getByRole("combobox", { name: /المدينة/ });
    await city.fill("طنج");
    await expect(page.getByRole("option", { name: /طنجة/ })).toBeVisible();
    await city.fill("Tanger");
    await page.getByRole("option", { name: /طنجة/ }).click();
    await expect(city).toHaveValue("طنجة");
    await expect(page.getByLabel("عنوان التوصيل", { exact: false })).toHaveAttribute(
        "maxlength",
        "124",
    );
    await expect(page.getByLabel("الاسم الكامل")).toHaveAttribute("minlength", "3");
    await page.screenshot({
        path: info.outputPath("carrier-compatible-checkout.png"),
        fullPage: true,
    });
    await page.getByRole("button", { name: "مراجعة الطلب", exact: true }).click();
    await page.getByRole("button", { name: "أؤكد طلبي", exact: true }).click();
    await expect(page.getByText("سيتواصل معكم فريقنا لتأكيد التفاصيل.")).toBeVisible();
    expect(requests).toHaveLength(1);
    expect(requests[0].body.customer).toMatchObject({
        city: "tangier",
        phone: "0600000099",
        street: "Adresse fictive 1",
    });
    expect(requests[0].body.aiServiceConsent).toBe(false);
});
test("network retry retains the same idempotency key and request", async ({ page }) => {
    const { requests } = await fixture(page, true, true);
    await fillCheckout(page);
    await page.getByRole("button", { name: "مراجعة الطلب", exact: true }).click();
    await page.getByRole("button", { name: "أؤكد طلبي", exact: true }).click();
    await expect(page.locator(".checkout-alert[role=alert]")).toContainText("تعذر الاتصال");
    await page.getByRole("button", { name: "أؤكد طلبي", exact: true }).click();
    await expect(
        page.getByText("تم تأكيد طلبكم مباشرة على الموقع. لا يلزم تأكيد إضافي عبر واتساب."),
    ).toBeVisible();
    expect(requests).toHaveLength(2);
    expect(requests[0].key).toBeTruthy();
    expect(requests[0]).toEqual(requests[1]);
});
test("dashboard switch saves ON and OFF and reloads the saved value", async ({ page }) => {
    const { settings } = await fixture(page, false);
    await page.goto("/admin");
    await page.getByRole("button", { name: "Paramètres", exact: true }).click();
    const toggle = page.getByRole("switch", { name: "Confirmation directe sur le site" });
    await expect(toggle).not.toBeChecked();
    await toggle.check();
    await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
    await expect(page.getByText("Gestion des commandes enregistrée.")).toBeVisible();
    expect(settings.directSiteConfirmation).toBe(true);
    await page.reload();
    await page.getByRole("button", { name: "Paramètres", exact: true }).click();
    await expect(toggle).toBeChecked();
    await toggle.uncheck();
    await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
    await expect(page.getByText("Gestion des commandes enregistrée.")).toBeVisible();
    expect(settings.directSiteConfirmation).toBe(false);
});
