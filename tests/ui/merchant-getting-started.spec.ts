import { test, expect, type BrowserContext } from "@playwright/test";
const owner = { id: "a".repeat(24), role: "ADMIN", authVersion: 0, permissions: [] as string[] };
const rows = [
  ["identity", "Coordonnées publiques", "/admin?tab=commerce#branding-settings"],
  ["catalogue", "Premier produit publié", "/admin?tab=products"],
  ["stock", "Premier produit en stock", "/admin?tab=products"],
  ["policies", "Informations et conditions commerciales", "/admin?tab=content"],
  ["delivery", "Livraison et retours", "/admin?tab=commerce#shipping-settings"],
  ["mail", "Connexion SMTP enregistrée", "/admin?tab=mail"],
  ["mfa", "Double authentification de votre compte", "/admin?tab=account"],
  ["backup", "Sauvegarde hors serveur vérifiée", null],
  ["integrations", "Incidents d’envoi", "/admin?tab=orders"],
];
const details: Record<string, string> = {
  identity: "Vérifiez le nom, l’e-mail, le téléphone et l’adresse de votre boutique.",
  catalogue: "Publiez une fiche avec ses photos pour la rendre visible dans le catalogue.",
  stock: "Au moins un produit publié doit avoir un prix positif et une variante avec du stock.",
  policies:
    "Les coordonnées juridiques et les trois textes doivent être complétés et validés par le marchand.",
  delivery:
    "Définissez les délais et la prise en charge des frais de retour. Les tarifs ne sont pas modifiés par ce contrôle.",
  mail: "Une configuration enregistrée ne prouve pas la réception des e-mails. Effectuez un essai de réception avant livraison.",
  mfa: "Activez votre application d’authentification et conservez vos codes de secours séparément.",
  backup:
    "Le reçu d’une restauration réussie doit dater de moins de 36 heures. Sans reçu, le contrôle reste à terminer.",
  integrations:
    "Consultez les commandes et les connexions lorsqu’un envoi échoue. Aucune relance n’est effectuée ici.",
};
async function fixture(
  context: BrowserContext,
  opts: { ar?: boolean; account?: typeof owner } = {},
) {
  const state = {
    ready: new Set(["integrations"]),
    reads: 0,
    writes: [] as string[],
    fail: false,
    legacy: false,
  };
  const account = opts.account ?? owner;
  await context.setExtraHTTPHeaders({ DNT: "1" });
  await context.addInitScript(
    (ar) => localStorage.setItem("imad-admin-language", ar ? "ar" : "fr"),
    !!opts.ar,
  );
  await context.route("**/*facebook*", (r) => r.abort());
  await context.route("**/api/**", async (route) => {
    const req = route.request(),
      p = new URL(req.url()).pathname;
    if (p === "/api/auth/session")
      return route.fulfill({
        json: { success: true, data: { mode: "cookie", identity: account } },
      });
    if (req.method() !== "GET") {
      state.writes.push(p);
      return route.fulfill({ status: 405 });
    }
    if (p === "/api/settings/readiness") {
      state.reads++;
      if (state.fail) return route.fulfill({ status: 503, json: { success: false } });
      const checks = rows
        .filter(([id]) => !state.legacy || !["catalogue", "stock"].includes(id!))
        .map(([id, label, href]) => ({
          id,
          label,
          href: id === "mail" && account.role !== "ADMIN" ? null : href,
          ready: state.ready.has(id!),
          detail: details[id!],
        }));
      return route.fulfill({
        json: {
          success: true,
          data: {
            checkedAt: "2026-12-08T10:00:00Z",
            checkedAtText: { fr: "08/12/2026 11:00", ar: "08/12/2026 11:00 — توقيت المغرب" },
            incidents: { carrier: 0, crm: 0, accessMail: 0 },
            checks,
            total: checks.length,
            completed: checks.filter((c) => c.ready).length,
          },
        },
      });
    }
    if (p === "/api/notifications")
      return route.fulfill({ json: { success: true, data: [], unread: 0 } });
    if (["/api/settings", "/api/content", "/api/categories", "/api/products"].includes(p))
      return route.fallback();
    return route.fulfill({ json: { success: true, data: [], total: 0, page: 1, totalPages: 0 } });
  });
  return state;
}
for (const width of [320, 390, 768, 1440])
  for (const ar of [false, true])
    test(`Guided merchant preparation is readable, keyboard accessible and read-only ${width}px ${ar ? "AR" : "FR"}`, async ({
      page,
      context,
    }, info) => {
      await page.setViewportSize({ width, height: 900 });
      const state = await fixture(context, { ar });
      await page.goto("/admin?tab=setup");
      await expect(
        page.getByRole("heading", {
          level: 1,
          name: ar ? "البدء خطوة بخطوة" : "Bien démarrer",
          exact: true,
        }),
      ).toBeVisible();
      const panel = page.locator(".store-onboarding"),
        bilan = panel.locator("#store-readiness");
      await expect(bilan.locator("li")).toHaveCount(9);
      await expect(panel.getByRole("progressbar")).toHaveAttribute("value", "1");
      await expect(panel.getByRole("progressbar")).toHaveAttribute("max", "9");
      await expect(panel.locator(".store-onboarding-next")).toContainText(
        ar ? "التحقق بخطوتين" : "Double authentification",
      );
      const next = panel.locator(".store-onboarding-next a");
      await expect(next).toHaveAttribute("href", "/admin?tab=account");
      await next.focus();
      await expect(next).toBeFocused();
      expect(await next.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(
        44,
      );
      await expect(panel.locator(".store-onboarding-manual li")).toHaveCount(3);
      await expect(panel.locator("input[type=checkbox]")).toHaveCount(0);
      await expect(panel).toContainText(
        ar ? "ليست شهادة قانونية" : "n’est pas une certification juridique",
      );
      await expect(panel).toContainText(ar ? "نسخة تجريبية معزولة" : "démonstration isolée");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      const summary = panel.locator(".store-onboarding-checks summary");
      await expect(summary).toBeVisible();
      await summary.focus();
      await summary.press("Enter");
      await expect(panel.locator(".store-onboarding-checks li").first()).toBeVisible();
      expect(
        await summary.evaluate((e) => e.getBoundingClientRect().height),
      ).toBeGreaterThanOrEqual(44);
      await summary.press("Enter");
      await expect(panel.locator(".store-onboarding-checks li").first()).toBeHidden();
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: info.outputPath("getting-started.png"), fullPage: true });
      expect(state.writes).toEqual([]);
    });
test("Overview opens preparation without starting extra reads or writes before the merchant chooses it", async ({
  page,
  context,
}) => {
  const state = await fixture(context);
  await page.goto("/admin?tab=overview");
  const heading = page.locator(".admin-page-heading");
  await expect(heading.getByRole("button", { name: "Bien démarrer", exact: true })).toBeVisible();
  expect(state.reads).toBe(0);
  await heading.getByRole("button", { name: "Bien démarrer", exact: true }).click();
  await expect(page).toHaveURL(/tab=setup/);
  await expect(page.getByRole("progressbar")).toBeVisible();
  expect(state.reads).toBe(1);
  expect(state.writes).toEqual([]);
});
test("Next step follows only the last successful server reading and a failed refresh cannot advance progress", async ({
  page,
  context,
}) => {
  const state = await fixture(context);
  await page.goto("/admin?tab=setup");
  const panel = page.locator(".store-onboarding");
  await expect(panel.locator(".store-onboarding-next")).toContainText("Double authentification");
  state.ready.add("mfa");
  await panel.getByRole("button", { name: "Actualiser le bilan" }).click();
  await expect(panel.locator(".store-onboarding-next")).toContainText("Coordonnées publiques");
  await expect(panel.getByRole("progressbar")).toHaveAttribute("value", "2");
  state.fail = true;
  state.ready = new Set(rows.map((r) => r[0]!));
  await panel.getByRole("button", { name: "Actualiser le bilan" }).click();
  await expect(panel.getByRole("alert")).toBeVisible();
  await expect(panel.getByRole("progressbar")).toHaveAttribute("value", "2");
  await expect(panel.locator(".store-onboarding-next")).toHaveCount(0);
  await expect(panel.locator("time")).toHaveText("08/12/2026 11:00");
  state.fail = false;
  await panel.getByRole("button", { name: "Actualiser le bilan" }).click();
  await expect(panel.getByRole("progressbar")).toHaveAttribute("value", "9");
  await expect(panel.locator(".store-onboarding-next")).toHaveCount(0);
  await expect(panel.locator(".store-onboarding-manual")).toBeVisible();
  expect(state.writes).toEqual([]);
});
test("An old seven-check response cannot claim a complete guided launch", async ({
  page,
  context,
}) => {
  const state = await fixture(context);
  state.legacy = true;
  state.ready = new Set(rows.map((r) => r[0]!));
  await page.goto("/admin?tab=setup");
  const panel = page.locator(".store-onboarding");
  await expect(panel.getByRole("alert")).toBeVisible();
  await expect(panel.getByRole("progressbar")).toHaveCount(0);
  await expect(panel.locator(".store-onboarding-next")).toHaveCount(0);
  expect(state.writes).toEqual([]);
});
test("Settings collaborator sees personal MFA but no inaccessible catalogue, content or email shortcuts", async ({
  page,
  context,
}) => {
  const state = await fixture(context, {
    account: { ...owner, role: "STAFF", permissions: ["settings.manage"] },
  });
  await page.goto("/admin?tab=setup");
  const panel = page.locator(".store-onboarding");
  await expect(panel.getByRole("progressbar")).toBeVisible();
  await expect(panel.locator(".store-onboarding-next a")).toHaveAttribute(
    "href",
    "/admin?tab=account",
  );
  for (const tab of ["products", "inventory", "content", "mail", "orders"])
    await expect(panel.locator(`a[href="/admin?tab=${tab}"]`)).toHaveCount(0);
  expect(state.writes).toEqual([]);
});
test("Order-only collaborator never loads or opens guided configuration", async ({
  page,
  context,
}) => {
  const state = await fixture(context, {
    account: { ...owner, role: "STAFF", permissions: ["orders.read"] },
  });
  await page.goto("/admin?tab=setup");
  await expect(page.locator(".admin-workspace")).toBeVisible();
  await expect(page.locator(".store-onboarding")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Bien démarrer", exact: true })).toHaveCount(0);
  expect(state.reads).toBe(0);
  expect(state.writes).toEqual([]);
});

test("The stock step opens the editor where both the price and missing variants can be corrected", async ({
  page,
  context,
}) => {
  const state = await fixture(context);
  state.ready = new Set(rows.map((r) => r[0]!).filter((id) => id !== "stock"));
  await page.goto("/admin?tab=setup");
  const next = page.locator(".store-onboarding-next");
  await expect(next).toContainText("Premier produit en stock");
  await expect(next.locator("a")).toHaveAttribute("href", "/admin?tab=products");
  await next.locator("a").click();
  await expect(page).toHaveURL(/tab=products/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Produits", exact: true }),
  ).toBeVisible();
  expect(state.writes).toEqual([]);
});

test("Skip link remains visually out of the way until keyboard focus", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await fixture(context);
  await page.goto("/admin?tab=setup");
  await expect(page.getByRole("progressbar")).toBeVisible();
  const summary = page.locator(".store-onboarding-checks summary");
  await summary.focus();
  await summary.press("Enter");
  await summary.press("Enter");
  const links = page.locator("a.skip-link");
  await expect(links).toHaveCount(1);
  await expect(links).not.toBeInViewport();
  await links.focus();
  await expect(links).toBeInViewport();
});
