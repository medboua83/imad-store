// Invoked only by an explicit local operator integration run using disposable profiles.
const { chromium, expect } = require("@playwright/test"),
  fs = require("node:fs"),
  path = require("node:path");
module.exports = async ({ port, session, out, origin }) => {
  if (origin !== "https://operator.example.invalid" || !Number.isInteger(port))
    throw Error("Local fixture only");
  const browser = await chromium.launch({ channel: "chrome" });
  const errors = [];
  try {
    for (const [width, height] of [
      [1440, 960],
      [390, 844],
      [320, 680],
      [768, 1024],
      [844, 390],
    ]) {
      const page = await browser.newPage({
        viewport: { width, height },
        isMobile: width < 1000,
        hasTouch: width < 1000,
        serviceWorkers: "block",
        timezoneId: "Africa/Casablanca",
        locale: "fr-FR",
      });
      page.setDefaultTimeout(5500);
      await page
        .context()
        .addCookies(
          session.cookies
            .split("; ")
            .map((pair) => ({
              name: pair.split("=")[0],
              value: pair.slice(pair.indexOf("=") + 1),
              url: origin,
              secure: true,
              httpOnly: true,
            })),
        );
      page.on("pageerror", (err) => errors.push(err.message));
      await page.route("**/*", async (route) => {
        const req = route.request(),
          u = new URL(req.url());
        if (u.origin !== origin) return route.abort();
        const headers = await req.allHeaders();
        delete headers.host;
        if (!headers.origin) headers.origin = origin;
        const r = await fetch("http://127.0.0.1:" + port + u.pathname + u.search, {
          method: req.method(),
          headers,
          body: req.postData() ?? undefined,
          redirect: "manual",
        });
        if (r.status >= 400 && u.pathname !== "/favicon.ico")
          console.log("status", r.status, u.pathname, (await r.clone().json()).error);
        return route.fulfill({
          status: r.status,
          headers: Object.fromEntries(r.headers),
          body: Buffer.from(await r.arrayBuffer()),
        });
      });
      const act = async (loc) => (width < 1000 ? loc.tap() : loc.click());
      const button = (name) => page.getByRole("button", { name, exact: true });
      const dialog = page.locator("dialog"),
        form = dialog.locator("form");
      const fill = (k, v) => form.locator("[name=" + k + "]").fill(v);
      const fit = async () =>
        expect(
          await page.evaluate(
            () =>
              document.documentElement.scrollWidth <= innerWidth &&
              Array.from(document.querySelectorAll("dialog[open],.co-registry")).every(
                (e) => e.scrollWidth <= e.clientWidth + 1,
              ),
          ),
        ).toBe(true);
      const shot = async (name) => {
        await fit();
        await page.waitForTimeout(350);
        await page.screenshot({
          path: path.join(out, name + "-" + width + ".png"),
          fullPage: name === "pilotage",
        });
      };
      await page.goto(origin);
      await expect(page.locator(".co-row").first()).toBeVisible();
      await expect(page.getByText("HTTPS privé actif", { exact: true })).toBeVisible();
      await expect(page.getByText("État non vérifié", { exact: true })).toBeVisible();
      // Each viewport adds a store, so suspended entries can move to page two.
      await page.locator(".co-filters input").fill("Dar Alma");
      await expect(page.getByText("Accès bloqué", { exact: true })).toBeVisible();
      await page.locator(".co-filters input").fill("");
      await expect(page.getByText("HTTPS privé actif", { exact: true })).toBeVisible();
      await page.locator(".co-filters input").blur();
      if (width === 1440) {
        for (const [w, h] of [
          [390, 844],
          [320, 680],
          [768, 1024],
          [844, 390],
          [1440, 960],
        ]) {
          await page.setViewportSize({ width: w, height: h });
          await fit();
          await page.evaluate(() => window.scrollTo(0, 0));
          await page.screenshot({ path: path.join(out, "pilotage-" + w + ".png") });
        }
      }
      await act(page.locator(".co-soon"));
      await expect(page.locator(".co-row")).toHaveCount(3);
      await page.locator(".co-filters select").selectOption("all");
      await act(page.locator(".co-heading button"));
      const name = "Riad Atelier " + width;
      await fill("name", name);
      await fill("domain", "riad-" + width + ".example.invalid");
      await fill("merchant", "Maha Test");
      await fill("email", "maha" + width + "@example.invalid");
      await shot("creation");
      await act(button("Créer la boutique"));
      await expect(dialog).not.toBeVisible();
      const search = page.locator(".co-filters input");
      await search.fill("riad-" + width);
      await expect(page.locator(".co-row")).toHaveCount(1);
      const row = page.locator(".co-row").first();
      await expect(row).toContainText("En essai");
      await act(row);
      await act(button("Convertir en abonnement"));
      await form.locator("[name=plan]").selectOption("Business");
      await act(button("Enregistrer"));
      await expect(row).toContainText("Active");
      await act(row);
      await act(button("Suspendre"));
      await act(button("Confirmer la suspension"));
      await expect(form).toBeVisible();
      await fill("note", "Fermeture pour inventaire");
      await act(button("Confirmer la suspension"));
      await expect(row).toContainText("Suspendue");
      await page.reload();
      await search.fill("riad-" + width);
      await expect(row).toContainText("Suspendue");
      await act(row);
      await act(button("Réactiver"));
      await fill("note", "Reprise du service");
      await act(button("Confirmer la réactivation"));
      await expect(row).toContainText("Active");
      await act(row);
      await expect(dialog.locator(".co-log>div")).toHaveCount(4);
      await shot("historique");
      await act(button("Modifier"));
      await fill("merchant", "Maha Atelier");
      await act(button("Enregistrer"));
      await expect(dialog).not.toBeVisible();
      await act(page.locator(".co-tabs button").last());
      await search.fill("maha" + width + "@");
      await expect(row).toContainText("Maha Atelier");
      await fit();
      await act(button("Assistance"));
      await expect(page.locator("#operator-email")).toBeVisible();
      await act(button("Gestion commerciale"));
      await expect(page.locator(".co-heading")).toBeVisible();
      await page.close();
      console.log(
        "PASS registry, trial, conversion, suspension, reactivation, merchant, support",
        width,
      );
    }
    expect(errors).toEqual([]);
  } finally {
    await browser.close();
  }
};
