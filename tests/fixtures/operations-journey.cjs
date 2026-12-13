// Invoked only by an explicit local operator integration run using disposable profiles.
const { chromium, expect } = require("@playwright/test"),
  path = require("node:path");
module.exports = async ({ port, session, out, origin, db, pwd }) => {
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
      await page.context().addCookies(
        session.cookies.split("; ").map((pair) => ({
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
      const button = (name) => page.locator("dialog").getByRole("button", { name, exact: true });
      const dialog = page.locator("dialog");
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
      await db.$executeRawUnsafe("UPDATE imb_connector SET seen=now()");
      await page.locator(".co-filters input").fill("atelier-pilote");
      await act(page.locator(".co-row").filter({ hasText: "atelier-pilote" }).first());
      await act(button("Sauvegardes et accès"));
      await expect(button("Simuler la remise")).toBeVisible();
      await expect(button("Créer un lien")).toHaveCount(0);
      await shot("operations");
      if (width === 1440) {
        await act(button("Simuler la remise"));
        await expect(page.locator(".ops-msg")).toContainText("En attente");
        await db.$executeRawUnsafe(
          "UPDATE imb_tasks SET state='done',finished=now() WHERE kind='test'",
        );
        await act(button("Actualiser"));
        await expect(page.locator(".ops-msg")).toContainText("Réussie");
      }
      await act(button("← Fiche"));
      await act(button("Fermer"));
      if (width === 1440 || width === 390) {
        // A fake worker responds only in the temporary local database. Intercept the
        // clipboard in this disposable browser so no token reaches the host.
        await page.evaluate(() => {
          Object.defineProperty(navigator, "clipboard", {
            value: {
              writeText: async (value) => {
                const url = new URL(value);
                const token = url.hash.slice(7);
                if (
                  url.origin !== "https://magasin-exemple.boutiques.imadmode.com" ||
                  url.pathname !== "/admin/password" ||
                  !/^#token=[A-Za-z0-9_-]{43}$/.test(url.hash)
                )
                  throw Error();
                window.testHash = Array.from(
                  new Uint8Array(
                    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)),
                  ),
                  (x) => x.toString(16).padStart(2, "0"),
                ).join("");
              },
            },
          });
        });
        await page.locator(".co-filters input").fill("magasin-exemple");
        await act(page.locator(".co-row").filter({ hasText: "magasin-exemple" }).first());
        await act(button("Sauvegardes et accès"));
        if (width === 1440) await act(button("Vérifier le compte"));
        const finish = async (kind, state) => {
          await expect(page.locator(".ops-msg")).toContainText("En attente");
          const [row] =
            await db.$queryRaw`SELECT digest FROM imb_authorized WHERE kind=${kind} AND state='pending'`;
          expect(Boolean(row)).toBe(true);
          await db.$executeRaw`UPDATE imb_tasks SET owner_state=${state}, state='done', digest=null, finished=now() WHERE state='pending' AND kind=${kind}`;
          await act(button("Actualiser"));
          await expect(page.locator(".ops-msg")).toContainText("Réussie");
          return row.digest;
        };
        if (width === 1440) await finish("inspect", "waiting");
        const confirm = async (trigger, submit) => {
          await act(button(trigger));
          await dialog.locator("[name=email]").fill("magasin-exemple@example.invalid");
          await dialog.locator("[name=password]").fill(pwd);
          await act(button(submit));
        };
        await confirm("Créer un lien", "Créer le lien privé");
        const digest = await finish("issue", "issued");
        await act(button("Copier le lien privé"));
        await expect(button("Lien copié")).toBeDisabled();
        expect((await page.evaluate(() => window.testHash)) === digest).toBe(true);
        await confirm("Révoquer", "Révoquer le lien");
        await finish("revoke", "waiting");
        await expect(button("Révoquer")).toBeDisabled();
        console.log("PASS private link, copy and revoke", width);
      }
      await page.close();
      console.log("PASS operations", width);
    }
    expect(errors).toEqual([]);
  } finally {
    await browser.close();
  }
};
