import { test, expect } from "@playwright/test";
import { catalogueOperationsRead } from "./catalogue-operations-fixture";
for (const [width, lang] of [
  [390, "fr"],
  [1440, "fr"],
  [320, "fr"],
  [390, "ar"],
] as const) {
  test("Confirmation desk " + width + " " + lang, async ({ page }, info) => {
    const ar = lang === "ar";
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
    await page.addInitScript((lang) => {
      localStorage.setItem("adminToken", "local-only");
      localStorage.setItem("imad-admin-language", lang);
    }, lang);
    const me = "a".repeat(24),
      other = "b".repeat(24);
    const team = [
      { id: me, name: "Sara M." },
      { id: other, name: "Omar B." },
    ];
    const iso = (mins: number) => new Date(Date.now() + mins * 60000).toISOString();
    const orders = [
      "Salma B.",
      "Yasmine A.",
      "Karima M.",
      "Imane D.",
      "Nadia R.",
      "Meryem F.",
      "Hajar K.",
      "Aya J.",
      "Kenza T.",
    ].map((name, i) => ({
      id: "0".repeat(16) + (0xa131011f + i * 20317).toString(16),
      customerName: name,
      city: ["Tanger", "Rabat", "Casablanca", "Fès", "Agadir"][i % 5],
      customerPhone: "+212600000099",
      createdAt: iso(-180 + i * 9),
      status: i < 6 ? "PENDING" : "CONFIRMED",
      items: [],
      paymentMethod: "COD",
      paymentStatus: "PENDING",
      totalAmount: 230 + i * 20,
      shippingCost: 30,
      shipment:
        i === 6 ? { state: "ATTENTION", carrierStatus: "REPORTED", trackingId: "TEST" } : undefined,
    }));
    const entries: Record<string, any[]> = {};
    orders.slice(0, 6).forEach((o, i) => {
      entries[o.id] =
        i === 1 || i === 3
          ? []
          : [
              {
                outcome: ["CALLBACK", "NEW", "NO_ANSWER", "NEW", "CALLBACK", "WRONG_NUMBER"][i],
                revision: 1,
                actorName: "Omar B.",
                assigneeName: i === 2 ? "Omar B." : "Sara M.",
                assigneeId: i === 2 ? other : me,
                createdAt: iso(-90),
                note: ar ? "تفضل الاتصال بعد الظهر" : "Disponible en fin de matinée.",
                remindAt: i === 0 ? iso(-18) : i === 4 ? iso(180) : null,
              },
            ];
    });
    let writes = 0;
    await page.route("**/api/**", async (route) => {
      const req = route.request(),
        url = new URL(req.url()),
        path = url.pathname;
      const ok = (data: any) =>
        route.fulfill({ json: { data, success: true, total: data?.length, unread: 0 } });
      if (path.endsWith("/follow-up")) {
        const history = entries[path.split("/")[3]];
        if (req.method() === "POST") {
          writes++;
          const action = req.postDataJSON();
          expect(action.revision).toBe(history[0].revision);
          const next = {
            ...action,
            actorName: "Sara M.",
            revision: action.revision + 1,
            assigneeName: team.find((t) => t.id === action.assigneeId)?.name,
            createdAt: iso(0),
          };
          history.unshift(next);
          return ok(next);
        }
        return ok({ history, me, team, pending: true });
      }
      if (req.method() !== "GET") throw Error("Unexpected write " + path);
      if (path === "/api/orders/worklist") {
        const counts: Record<string, number> = { READY: 0, LATER: 0, INVALID: 0 };
        const rows = orders.slice(0, 6).flatMap((o) => {
          const contact = entries[o.id][0] ?? { revision: 0, outcome: "NEW" };
          if (url.searchParams.get("mine") === "1" && contact.assigneeId !== me) return [];
          const key =
            contact.outcome === "WRONG_NUMBER"
              ? "INVALID"
              : Date.parse(contact.remindAt) > Date.now()
                ? "LATER"
                : "READY";
          counts[key]++;
          return key === url.searchParams.get("queue") ? [{ ...o, ...contact }] : [];
        });
        return ok({ counts, rows, page: 1, pages: 1, now: iso(0) });
      }
      if (path === "/api/products/admin/overview")
        return ok({
          days: Array.from({ length: 7 }, (_, i) => ({
            date: iso((i - 6) * 1440).slice(0, 10),
            count: i === 6 ? 9 : 0,
          })),
          pending: 6,
          confirmed: 3,
          low: 4,
          out: 2,
          deliveryAttention: 1,
          activeProducts: 12,
          orderTotal: 9,
          deliveredAmount: 0,
        });
      if (await catalogueOperationsRead(route, [], orders)) return;
      return ok(path === "/api/orders" ? orders : []);
    });
    await page.goto("/admin");
    const desk = page.locator(".desk"),
      rows = desk.locator(".desk-row"),
      first = rows.first();
    await expect(rows).toHaveCount(4);
    await expect(page.locator(".desk-summary strong").first()).toHaveText("6");
    await expect(page.locator(".desk-summary [role=alert]")).toHaveCount(0);
    await expect(first).toContainText("Salma B.");
    await expect(first.locator("a").first()).toHaveAttribute("href", "tel:+212600000099");
    await expect(first.locator("a").last()).toHaveAttribute("href", "https://wa.me/212600000099");
    const fit = async () =>
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            Array.from(document.querySelectorAll(".desk,.desk-dialog")).every(
              (el) => el.scrollWidth <= el.clientWidth + 1,
            ),
        ),
      ).toBe(true);
    await page.evaluate(() => document.fonts.ready);
    await expect(first.locator(".desk-primary")).toBeInViewport({ ratio: 1 });
    await fit();
    await page.screenshot({ path: info.outputPath("centre.png") });
    await first.locator(".desk-primary").click();
    const dialog = page.locator(".desk-dialog");
    await dialog.locator(".desk-options button").nth(2).click();
    await dialog.locator(".desk-times button").first().click();
    await dialog.locator("select").selectOption(other);
    await dialog
      .locator("textarea")
      .fill(ar ? "تأكيد المقاس قبل الشحن" : "Confirmer la taille avant l’envoi.");
    await fit();
    await page.screenshot({ path: info.outputPath("suivi.png") });
    await dialog.locator("button[type=submit]").click();
    await expect(dialog).toHaveCount(0);
    await expect(rows).toHaveCount(3);
    await desk.locator(".desk-tabs button").nth(1).click();
    await expect(rows).toHaveCount(2);
    await page.screenshot({ path: info.outputPath("rappels.png") });
    await expect(first).toContainText("Omar B.");
    await desk.locator(".desk-modes button").first().click();
    await expect(rows).toHaveCount(1);
    await expect(first).toContainText("Nadia R.");
    await desk.locator(".desk-tabs button").last().click();
    await expect(first).toContainText("Meryem F.");
    await expect(first.locator("a")).toHaveCount(0);
    await page.reload();
    await desk.locator(".desk-tabs button").nth(1).click();
    await expect(first).toContainText("Salma B.");
    await first.locator(".desk-person button").click();
    await expect(page.locator(".order-detail-dialog")).toBeVisible();
    await page.locator(".desk-inline button").first().click();
    await expect(page.locator(".desk-editor article")).toHaveCount(2);
    await expect(page.locator(".desk-editor article").first()).toContainText("Omar B.");
    expect(writes).toBe(1);
    await page.locator(".order-detail-header button").first().click();
    await page.locator(".desk-toggle").click();
    await expect(desk.locator(".desk-row")).toHaveCount(3);
  });
}
