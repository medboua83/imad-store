import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";
const identity = { id: "a".repeat(24), role: "ADMIN", authVersion: 0, permissions: [] };
const portal = {
  id: "c5ad308f-ae71-4e43-aa32-ed9aa8ad958c",
  name: "Console fictive",
  origin: "https://operator.example.invalid",
  fingerprint: "f".repeat(64),
};
const grant = {
  id: "b".repeat(24),
  operatorName: "Opérateur fictif",
  operatorEmail: "support@example.invalid",
  scopes: ["diagnostics"],
  reason: "Diagnostic fictif de la boutique",
  createdByName: "Marchand fictif",
  createdAt: new Date().toISOString(),
  expiresAt: new Date(Date.now() + 1800000).toISOString(),
  revokedAt: null as string | null,
};
async function merchant(context: BrowserContext, { staff = false, ar = false } = {}) {
  const state = {
    configured: true,
    mfa: true,
    grants: [] as any[],
    writes: [] as any[],
    failRead: false,
    invalid: false,
    lostReply: false,
  };
  await context.addInitScript(
    ({ ar }) => localStorage.setItem("imad-admin-language", ar ? "ar" : "fr"),
    { ar },
  );
  await context.route("**/api/**", async (route) => {
    const r = route.request(),
      u = new URL(r.url()),
      p = u.pathname,
      b = r.method() === "GET" ? undefined : r.postDataJSON();
    if (p === "/api/auth/session" || p === "/api/auth/refresh")
      return route.fulfill({
        json: {
          success: true,
          data: {
            mode: "cookie",
            identity: staff
              ? { ...identity, role: "STAFF", permissions: ["orders.read"] }
              : identity,
          },
        },
      });
    if (p === "/api/support")
      return state.failRead
        ? route.fulfill({ status: 503, json: { success: false } })
        : route.fulfill({
            json: {
              success: true,
              data: {
                configured: state.configured,
                mfaEnabled: state.mfa,
                portal: state.configured ? portal : null,
                grants: state.grants,
                ...(state.invalid ? { configured: undefined } : {}),
              },
            },
          });
    if (p === "/api/support/preview")
      return route.fulfill({
        json: {
          success: true,
          data: {
            portal,
            request: {
              operatorName: grant.operatorName,
              operatorEmail: grant.operatorEmail,
              requestId: "fixture-request",
              storeOrigin: "https://store.example.invalid",
              exp: Math.floor(Date.now() / 1000) + 300,
            },
          },
        },
      });
    if (p === "/api/support/grants") {
      state.writes.push({ p, b });
      state.grants = [{ ...grant }];
      if (state.lostReply) return route.abort("failed");
      return route.fulfill({
        status: 201,
        json: { success: true, data: { grant, deliveryCode: "IMAD1.fixture-opaque-token" } },
      });
    }
    if (p === `/api/support/grants/${grant.id}/revoke`) {
      state.writes.push({ p, b });
      state.grants[0].revokedAt = new Date().toISOString();
      return route.fulfill({ json: { success: true } });
    }
    if (p === "/api/support/history")
      return route.fulfill({
        json: {
          success: true,
          data: {
            items: [
              {
                id: "e".repeat(24),
                actorName: "Opérateur fictif",
                action: "READ",
                resource: "diagnostics",
                createdAt: new Date().toISOString(),
              },
            ],
            nextCursor: null,
          },
        },
      });
    if (p === "/api/notifications")
      return route.fulfill({ json: { success: true, data: [], unread: 0 } });
    return route.fulfill({ json: { success: true, data: [], total: 0, page: 1, totalPages: 0 } });
  });
  return state;
}
async function prepare(page: Page) {
  await page.goto("/admin?tab=support");
  const panel = page.locator(".support-workspace");
  await expect(panel.getByRole("heading", { name: "Nouvelle intervention" })).toBeVisible();
  await panel.getByLabel("Code de demande du portail").fill("signed-fixture-code");
  await panel.getByRole("button", { name: "Vérifier la demande" }).click();
  await expect(panel.getByText(grant.operatorName, { exact: true })).toBeVisible();
  return panel;
}
async function credentials(panel: ReturnType<Page["locator"]>) {
  await panel.getByLabel("Motif de l’intervention").fill("Diagnostic fictif de la boutique");
  await panel.getByLabel("Votre mot de passe actuel", { exact: true }).fill("Fictitious-Password");
  await panel.getByLabel("Code Authenticator ou code de secours", { exact: true }).fill("123456");
  await panel.getByLabel("J’autorise cet opérateur").check();
}
for (const width of [320, 390, 768, 1440])
  test(`Merchant authorizes and revokes read-only support, one mutation and no overflow at ${width}px`, async ({
    page,
    context,
  }, info) => {
    await page.setViewportSize({ width, height: 900 });
    const state = await merchant(context),
      panel = await prepare(page);
    await expect(
      panel.getByRole("button", { name: "Autoriser cette intervention" }),
    ).toBeDisabled();
    await credentials(panel);
    await panel.getByRole("button", { name: "Autoriser cette intervention" }).click();
    await expect(panel.getByLabel("Code d’autorisation", { exact: true })).toHaveValue(
      "IMAD1.fixture-opaque-token",
    );
    expect(state.writes).toHaveLength(1);
    expect(state.writes[0].b.scopes).toEqual(["diagnostics"]);
    expect(state.writes[0].b.confirmed).toBe(true);
    await panel.getByRole("button", { name: "J’ai remis le code, le masquer" }).click();
    await expect(panel.getByLabel("Code d’autorisation", { exact: true })).toHaveCount(0);
    await expect(panel.getByLabel("Code de demande du portail")).toHaveValue("");
    await panel.getByRole("button", { name: "Révoquer cet accès" }).click();
    await expect(panel.getByText("Révoquée", { exact: true })).toBeVisible();
    expect(state.writes).toHaveLength(2);
    await panel.getByRole("button", { name: "Actualiser l’historique" }).click();
    await expect(panel.getByText("Rubrique consultée · Diagnostic technique")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await panel.screenshot({ path: info.outputPath("merchant-support.png") });
  });
test("Lost grant reply clears factors, requires a reread and does not repeat the authorization", async ({
  page,
  context,
}) => {
  const state = await merchant(context);
  state.lostReply = true;
  const panel = await prepare(page);
  await credentials(panel);
  await panel.getByRole("button", { name: "Autoriser cette intervention" }).click();
  await expect(panel.getByRole("alert")).toContainText("Autorisation non confirmée");
  expect(state.writes).toHaveLength(1);
  await expect(panel.getByLabel("Votre mot de passe actuel", { exact: true })).toHaveValue("");
  await expect(
    panel.getByLabel("Code Authenticator ou code de secours", { exact: true }),
  ).toHaveValue("");
  await expect(panel.getByRole("button", { name: "Autoriser cette intervention" })).toBeDisabled();
  await panel.getByRole("button", { name: "Actualiser les autorisations" }).click();
  await expect(panel.getByRole("button", { name: "Révoquer cet accès" })).toBeVisible();
  expect(state.writes).toHaveLength(1);
  state.failRead = true;
  await panel.getByRole("button", { name: "Actualiser les autorisations" }).click();
  await expect(panel.getByRole("button", { name: "Révoquer cet accès" })).toBeDisabled();
  await expect(
    panel.getByText("La liste affichée correspond à la dernière lecture réussie."),
  ).toBeVisible();
});
test("Unconfigured, incomplete and non-MFA responses never enable creation", async ({
  page,
  context,
}) => {
  const state = await merchant(context);
  state.configured = false;
  await page.goto("/admin?tab=support");
  const panel = page.locator(".support-workspace");
  await expect(panel.getByText(/Le portail de support n’est pas configuré/)).toBeVisible();
  await expect(panel.getByLabel("Code de demande du portail")).toHaveCount(0);
  state.configured = true;
  state.mfa = false;
  await panel.getByRole("button", { name: "Actualiser les autorisations" }).click();
  await expect(
    panel.getByText("Activez votre double authentification avant d’autoriser le support."),
  ).toBeVisible();
  await expect(panel.getByLabel("Code de demande du portail")).toHaveCount(0);
  state.mfa = true;
  state.invalid = true;
  await panel.getByRole("button", { name: "Actualiser les autorisations" }).click();
  await expect(panel.getByRole("alert")).toContainText("Autorisations indisponibles");
});
test("Arabic dashboard keeps readable trust identity and support labels on mobile", async ({
  page,
  context,
}, info) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await merchant(context, { ar: true });
  await page.goto("/admin?tab=support");
  await expect(
    page.locator(".support-workspace").getByRole("heading", { name: "الوصول للدعم", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "تحديث الأذونات" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator(".support-workspace").screenshot({ path: info.outputPath("support-ar.png") });
});
test("Staff cannot open the support workspace", async ({ page, context }) => {
  await merchant(context, { staff: true });
  await page.goto("/admin?tab=support");
  await expect(page.locator(".admin-workspace")).toBeVisible();
  await expect(page.locator(".support-workspace")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Accès de support", exact: true })).toHaveCount(0);
});

async function operator(
  page: Page,
  options: {
    requestMs?: number;
    grantMs?: number;
    connected?: boolean;
    checkedAt?: number;
    unknownExpiry?: boolean;
  } = {},
) {
  const serverNow = options.checkedAt ?? Date.now();
  const state = {
    writes: [] as any[],
    connected: options.connected ?? false,
    failRead: false,
    holdRead: false,
    releaseRead: null as (() => void) | null,
    mfa: true,
    checkedAt: new Date(serverNow).toISOString(),
    requestExpiresAt: options.unknownExpiry
      ? null
      : new Date(serverNow + (options.requestMs ?? 300000)).toISOString(),
    grantExpiresAt: new Date(serverNow + (options.grantMs ?? 1800000)).toISOString(),
  };
  await page.route("**/portal.css", (r) =>
    r.fulfill({
      contentType: "text/css",
      body: readFileSync(path.resolve("operator/public/portal.css"), "utf8"),
    }),
  );
  await page.route("**/portal.js", (r) =>
    r.fulfill({
      contentType: "application/javascript",
      body: readFileSync(path.resolve("operator/public/portal.js"), "utf8"),
    }),
  );
  await page.route("**/operator-fixture", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: readFileSync(path.resolve("operator/public/index.html"), "utf8"),
    }),
  );
  await page.route("**/api/**", async (r) => {
    const p = new URL(r.request().url()).pathname,
      b = r.request().method() === "GET" ? undefined : r.request().postDataJSON();
    if (p === "/api/auth/session" || p === "/api/auth/refresh")
      return r.fulfill({ json: { data: { identity } } });
    if (p === "/api/auth/mfa") return r.fulfill({ json: { data: { enabled: state.mfa } } });
    if (p === "/api/auth/logout") return r.fulfill({ json: { success: true } });
    if (p === "/api/operator/context")
      return r.fulfill({
        json: { data: { ...portal, actor: { email: "operator@example.invalid" } } },
      });
    if (p === "/api/operator/stores")
      return r.fulfill({
        json: {
          data: [
            {
              id: grant.id,
              label: "Boutique fictive",
              origin: "https://store.example.invalid",
              createdAt: new Date().toISOString(),
              checkedAt: state.checkedAt,
              requestExpiresAt: state.requestExpiresAt,
              grantId: state.connected ? grant.id : null,
              grantExpiresAt: state.connected ? state.grantExpiresAt : null,
              scopes: ["diagnostics"],
              canRead: state.connected && !state.failRead,
            },
          ],
        },
      });
    if (p === "/api/operator/requests") {
      state.writes.push({ p, b });
      return r.fulfill({
        json: {
          data: {
            requestCode: "signed-fixture-request",
            link: { createdAt: state.checkedAt, requestExpiresAt: state.requestExpiresAt },
          },
        },
      });
    }
    if (p === "/api/operator/connect") {
      state.writes.push({ p, b });
      state.connected = true;
      return r.fulfill({ json: { success: true } });
    }
    if (p.endsWith("/read")) {
      state.writes.push({ p, b });
      if (state.holdRead)
        await new Promise<void>((resolve) => {
          state.releaseRead = resolve;
        });
      return state.failRead
        ? r.fulfill({ status: 403, json: { error: "L’autorisation a été révoquée." } })
        : r.fulfill({
            json: {
              data: {
                result: { status: "ok", backupFresh: true, hasFailedSends: false },
                checkedAt: new Date().toISOString(),
                expiresAt: state.grantExpiresAt,
              },
            },
          });
    }
    if (p === "/api/operator/history")
      return r.fulfill({ json: { data: { items: [], nextCursor: null } } });
    return r.fulfill({ status: 404 });
  });
  return state;
}
for (const width of [320, 768, 1440])
  test(`Independent operator request, import, read, revoke error and logout at ${width}px`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width, height: 900 });
    const state = await operator(page);
    await page.goto("/operator-fixture");
    await expect(page.locator("#workspace")).toBeVisible();
    await page.getByLabel("Nom de la boutique").fill("Boutique fictive");
    await page.getByLabel("Domaine HTTPS exact").fill("https://store.example.invalid");
    await page.getByRole("button", { name: "Préparer la demande" }).click();
    await expect(page.locator("#request-code")).toHaveValue("signed-fixture-request");
    await page.getByLabel("Code d’autorisation de la boutique").fill("IMAD1.fixture");
    await page.getByRole("button", { name: "Vérifier et connecter" }).click();
    await expect(page.locator("#delivery-code")).toHaveValue("");
    await page.getByRole("button", { name: "Diagnostic technique" }).click();
    await expect(page.locator("#reading-result")).toContainText("Reçu récent");
    state.failRead = true;
    await page.getByRole("button", { name: "Diagnostic technique" }).click();
    await expect(page.getByRole("alert")).toContainText("révoquée");
    expect(state.writes.filter((w) => w.p === "/api/operator/connect")).toHaveLength(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({ path: info.outputPath("operator.png") });
    await page.getByRole("button", { name: "Se déconnecter" }).click();
    await expect(page.locator("#login-panel")).toBeVisible();
    await expect(page.locator("#reading-panel")).toBeHidden();
    expect(await page.evaluate(() => localStorage.length)).toBe(0);
  });

for (const width of [320, 768, 1440]) {
  test(`Expired support request is distinct from pending, even with a wrong device clock at ${width}px`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width, height: 900 });
    await page.clock.install({ time: new Date("2030-01-01T00:00:00Z") });
    const state = await operator(page, {
      checkedAt: Date.parse("2026-12-09T12:00:00Z"),
      requestMs: -1,
    });
    await page.goto("/operator-fixture");
    await expect(page.locator("#stores")).toContainText(
      "Demande expirée — préparez une nouvelle demande",
    );
    await expect(page.locator("#stores")).not.toContainText("Autorisation du marchand attendue");
    await expect(
      page.getByRole("button", { name: "Diagnostic technique", exact: true }),
    ).toHaveCount(0);
    expect(state.writes).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({ path: info.outputPath("expired-request.png"), fullPage: true });
  });

  test(`Request code expires while open without renewing or connecting automatically at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.clock.install({ time: new Date("2030-01-01T00:00:00Z") });
    const state = await operator(page, {
      checkedAt: Date.parse("2026-12-09T12:00:00Z"),
      requestMs: 3000,
    });
    await page.goto("/operator-fixture");
    await expect(page.locator("#stores")).toContainText("Autorisation du marchand attendue");
    await page.getByLabel("Nom de la boutique").fill("Boutique fictive");
    await page.getByLabel("Domaine HTTPS exact").fill("https://store.example.invalid");
    await page.getByRole("button", { name: "Préparer la demande" }).click();
    await expect(page.locator("#request-code")).toHaveValue("signed-fixture-request");
    await page.clock.fastForward(4000);
    await expect(page.locator("#stores")).toContainText("Demande expirée");
    await expect(page.locator("#request-code")).toHaveValue("");
    await expect(page.locator("#request-validity")).toContainText("Ce code de demande a expiré");
    expect(state.writes.map((w) => w.p)).toEqual(["/api/operator/requests"]);
    await page.getByRole("button", { name: "Se déconnecter" }).click();
    await page.clock.fastForward(60000);
    await expect(page.locator("#request-result")).toBeHidden();
    await expect(page.locator("#stores")).toBeEmpty();
  });

  test(`Expired request cannot shorten an already granted permission, whose own expiry clears the reading at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.clock.install({ time: new Date("2030-01-01T00:00:00Z") });
    const state = await operator(page, {
      checkedAt: Date.parse("2026-12-09T12:00:00Z"),
      requestMs: -60000,
      grantMs: 6000,
      connected: true,
    });
    await page.goto("/operator-fixture");
    await expect(page.locator("#stores")).toContainText("Accès enregistré");
    await expect(page.locator("#stores")).not.toContainText("Demande expirée");
    await page.getByRole("button", { name: "Diagnostic technique", exact: true }).click();
    await expect(page.locator("#reading-panel")).toBeVisible();
    await page.clock.fastForward(7000);
    await expect(page.locator("#stores")).toContainText("Autorisation expirée");
    await expect(
      page.getByRole("button", { name: "Diagnostic technique", exact: true }),
    ).toHaveCount(0);
    await expect(page.locator("#reading-panel")).toBeHidden();
    await expect(page.locator("#reading-result")).toBeEmpty();
    expect(state.writes.map((w) => w.p)).toEqual(["/api/operator/stores/" + grant.id + "/read"]);
  });
}

test("Missing request validity is never presented as a confirmed pending permission", async ({
  page,
}) => {
  const state = await operator(page, { unknownExpiry: true });
  await page.goto("/operator-fixture");
  await expect(page.locator("#stores")).toContainText("Validité de la demande à vérifier");
  await expect(page.locator("#stores")).not.toContainText("Autorisation du marchand attendue");
  expect(state.writes).toEqual([]);
});

test("A reading received after the permission expired cannot reopen the result panel", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2030-01-01T00:00:00Z") });
  const state = await operator(page, {
    checkedAt: Date.parse("2026-12-09T12:00:00Z"),
    connected: true,
    grantMs: 3000,
  });
  state.holdRead = true;
  await page.goto("/operator-fixture");
  await page.getByRole("button", { name: "Diagnostic technique", exact: true }).click();
  await expect.poll(() => state.releaseRead !== null).toBe(true);
  await page.clock.fastForward(4000);
  state.releaseRead!();
  await expect(page.getByRole("alert")).toContainText("L’autorisation a expiré");
  await expect(page.locator("#stores")).toContainText("Autorisation expirée");
  await expect(page.locator("#reading-panel")).toBeHidden();
  await expect(page.locator("#reading-result")).toBeEmpty();
  expect(state.writes).toHaveLength(1);
});
