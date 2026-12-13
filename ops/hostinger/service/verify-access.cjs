// Only the scratch PostgreSQL Unix socket created by verify-merchant.py.
const fs = require("node:fs"),
  crypto = require("node:crypto");
const [stage, email, tokens] = JSON.parse(fs.readFileSync(0, "utf8"));
if (
  process.env.NODE_ENV !== "test" ||
  email !== "atelier-pilote@example.invalid" ||
  !/^postgresql:\/\/restoreweb@localhost:15487\/postgres\?host=\/tmp\/pg-[\w-]+&connection_limit=2$/.test(
    process.env.DATABASE_URL,
  )
)
  process.exit(1);
const { app } = require("../../../backend/dist/app");
const { mfaTotp } = require("../../../backend/dist/lib/admin-mfa");
const api = app.listen(0, "127.0.0.1", async () => {
  const password = crypto.randomBytes(24).toString("base64url");
  let jar = "",
    identity = "";
  async function request(route, body, status, description) {
    const r = await fetch("http://127.0.0.1:" + api.address().port + "/api/auth/" + route, {
      method: body ? "POST" : "GET",
      redirect: "error",
      headers: {
        "content-type": "application/json",
        origin: "http://127.0.0.1",
        "X-Imad-Admin-Session": "cookie",
        "X-Imad-Admin-Identity": identity,
        cookie: jar,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    console.log("CHECK", description, r.status);
    if (r.status !== status) throw new Error();
    if (route === "login")
      jar = r.headers
        .getSetCookie()
        .map((s) => s.split(";")[0])
        .join("; ");
    const data = (await r.json()).data;
    if (data?.identity) identity = data.identity.id + ":" + data.identity.authVersion;
    return data;
  }
  const apply = (i, status, reason) =>
    request("reset-password", { token: tokens[i], password }, status, reason);
  try {
    if (stage === "revoked") {
      await apply(0, 400, "révoqué");
      await apply(1, 400, "expiré");
    } else {
      await apply(2, 400, "remplacé");
      await apply(3, 200, "choix du mot de passe");
      await apply(3, 400, "déjà utilisé");
      await request("login", { email, password }, 200, "connexion");
      const setup = await request(
        "mfa/setup",
        { currentPassword: password },
        200,
        "préparation MFA",
      );
      const code = mfaTotp(setup.secret).generate();
      await request(
        "mfa/confirm",
        { currentPassword: password, setupId: setup.setupId, code, recoverySaved: true },
        200,
        "activation MFA fictive",
      );
      await request("session", null, 401, "ancienne session bloquée");
      jar = "";
      const result = await request("login", { email, password }, 200, "demande de second facteur");
      if (!result.mfaRequired || jar) throw new Error();
      await request(
        "login",
        { email, password, code: setup.recoveryCodes[0] },
        200,
        "code de secours fictif",
      );
      await request("session", null, 200, "nouvelle session");
    }
    process.exit(0);
  } catch {
    process.exit(1);
  }
});
