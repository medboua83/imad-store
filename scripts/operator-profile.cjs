// Private profile data only: never evaluate a shell file or inherit a store's environment.
const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const { parse } = require("dotenv");
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
function origin(value) {
  const u = new URL(value);
  if (u.protocol !== "https:" || u.origin !== value || u.username || u.password)
    throw Error("Exact origin required");
  return value;
}
function createOperatorProfile({ name, origin: site, output }) {
  if (!name?.trim() || name.length > 100 || /[\x00-\x1f<>]/.test(name))
    throw Error("Name required");
  origin(site);
  const code = fs.realpathSync(path.resolve(__dirname, ".."));
  const destination = path.resolve(output),
    parent = fs.realpathSync(path.dirname(destination));
  if (destination === code || parent === code || parent.startsWith(code + path.sep))
    throw Error("Output outside code required");
  const instanceId = crypto.randomUUID(),
    short = instanceId.replaceAll("-", ""),
    secret = () => crypto.randomBytes(32).toString("hex");
  fs.mkdirSync(output, { mode: 0o700 });
  const pair = crypto.generateKeyPairSync("rsa", {
    modulusLength: 3072,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });
  const key = path.resolve(output, "operator-signing.pem");
  fs.writeFileSync(key, pair.privateKey, { mode: 0o600, flag: "wx" });
  const vars = {
    NODE_ENV: "production",
    IMAD_OPERATOR_MODE: "true",
    OPERATOR_INSTANCE_ID: instanceId,
    OPERATOR_NAME: name.trim(),
    OPERATOR_ORIGIN: site,
    SITE_URL: site,
    CORS_ORIGIN: site,
    HOSTNAME: "127.0.0.1",
    PORT: "3100",
    IMAD_TRUST_LOOPBACK_PROXY: "true",
    OPERATOR_DATABASE_URL: `postgresql://operator_${short.slice(0, 12)}_app:CHANGE_ME@127.0.0.1:5432/operator_${short}`,
    OPERATOR_SIGNING_KEY_FILE: key,
    OPERATOR_ALLOWED_STORE_ORIGINS: "",
    JWT_SECRET: secret(),
    JWT_REFRESH_SECRET: secret(),
    DESKCOMM_ENCRYPTION_KEY: secret(),
  };
  fs.writeFileSync(
    path.join(output, "operator.env"),
    Object.entries(vars)
      .map(([k, v]) => k + "=" + JSON.stringify(v))
      .join("\n") + "\n",
    { mode: 0o600, flag: "wx" },
  );
  fs.writeFileSync(
    path.join(output, "merchant-support-policy.json"),
    JSON.stringify(
      {
        version: 1,
        portalId: instanceId,
        origin: site,
        name: name.trim(),
        publicKey: pair.publicKey,
      },
      null,
      2,
    ) + "\n",
    { mode: 0o600, flag: "wx" },
  );
  fs.writeFileSync(
    path.join(output, "INSTALLATION.txt"),
    `PORTAIL OPÉRATEUR INDÉPENDANT\n\nProfil privé : operator.env\nIdentité : ${instanceId}\nDomaine : ${site}\n\n1. Utiliser une base PostgreSQL vide, un propriétaire de migration distinct et un rôle applicatif sans privilèges ni appartenance à d’autres rôles. Remplacer CHANGE_ME dans operator.env. Ne jamais copier une base ou des clés de boutique.\n2. Ajouter uniquement les origines HTTPS exactes des boutiques approuvées dans OPERATOR_ALLOWED_STORE_ORIGINS (séparées par virgules).\n3. Créer une copie privée operator-migrate.env avec le compte propriétaire visant la même base. npm run operator:run -- /profil/operator-migrate.env migrate\n4. Avant toute donnée, appliquer scripts/operator-runtime-permissions.sql avec le propriétaire et -v app_role=ROLE_OPERATEUR. Compiler : npm run operator:run -- /profil/operator.env build\n5. Définir OPERATOR_BOOTSTRAP_EMAIL et OPERATOR_BOOTSTRAP_PASSWORD uniquement dans le terminal privé ; lancer npm run operator:run -- /profil/operator.env admin puis retirer ces variables. Aucun mot de passe universel n’est fourni.\n6. Démarrer : npm run operator:run -- /profil/operator.env start. Proxy HTTPS local vers 127.0.0.1:3100, sans accès au profil de migration ni aux bases marchandes.\n7. Le propriétaire se connecte et configure son application Authenticator ; aucune donnée de support n’est accessible sans MFA active.\n8. Le fichier merchant-support-policy.json contient seulement l’identité et la clé PUBLIQUE du portail. L’exploitant le place hors du code et des images de chaque boutique autorisée, avec des droits interdisant l’écriture groupe/autres, puis définit IMAD_SUPPORT_POLICY_FILE et redémarre son service. Ne jamais transmettre operator-signing.pem ou operator.env. Cette configuration ne donne aucun accès sans autorisation nominative du marchand.\n9. Chaque intervention nécessite une demande signée, l’approbation explicite du marchand avec mot de passe et MFA, ses rubriques et une durée de 15/30/60 minutes. Le code d’autorisation est remis uniquement à l’opérateur nommé, via son portail ; ne pas l’envoyer dans un journal ou une capture.\n\nGuide : docs/OPERATOR_PORTAL.md. Les commandes check/build ne prouvent ni DNS/TLS, ni réception d’e-mail, ni approbation d’une intervention. Aucun courrier, colis ou paiement n’est envoyé par ce générateur.\n`,
    { mode: 0o600, flag: "wx" },
  );
  return { instanceId, origin: site };
}
function loadOperatorProfile(file, root = path.resolve(__dirname, "..")) {
  const profile = path.resolve(file),
    stat = fs.lstatSync(profile),
    physical = fs.realpathSync(profile),
    code = fs.realpathSync(root);
  if (
    !stat.isFile() ||
    stat.isSymbolicLink() ||
    stat.size > 65536 ||
    stat.mode & 0o077 ||
    physical.startsWith(code + path.sep)
  )
    throw Error("Private profile required");
  for (const d of ["", "backend", "apps/web"])
    if (
      fs
        .readdirSync(path.join(root, d))
        .some((n) => /^\.env(?:\.|$)/.test(n) && n !== ".env.example")
    )
      throw Error("Inherited environment refused");
  const source = fs.readFileSync(profile, "utf8"),
    vars = parse(source);
  for (const line of source.split("\n")) {
    const m = /^([A-Z][A-Z0-9_]*)=(".*")$/.exec(line.trim());
    if (m) {
      try {
        vars[m[1]] = JSON.parse(m[2]);
      } catch {}
    }
  }
  const allowed = [
    "NODE_ENV",
    "IMAD_OPERATOR_MODE",
    "OPERATOR_INSTANCE_ID",
    "OPERATOR_NAME",
    "OPERATOR_ORIGIN",
    "SITE_URL",
    "CORS_ORIGIN",
    "HOSTNAME",
    "PORT",
    "IMAD_TRUST_LOOPBACK_PROXY",
    "OPERATOR_DATABASE_URL",
    "OPERATOR_SIGNING_KEY_FILE",
    "OPERATOR_ALLOWED_STORE_ORIGINS",
    "JWT_SECRET",
    "JWT_REFRESH_SECRET",
    "DESKCOMM_ENCRYPTION_KEY",
  ];
  if (
    Object.keys(vars).some((k) => !allowed.includes(k)) ||
    Object.values(vars).some((v) => typeof v !== "string") ||
    vars.NODE_ENV !== "production" ||
    vars.IMAD_OPERATOR_MODE !== "true" ||
    !uuid.test(vars.OPERATOR_INSTANCE_ID || "")
  )
    throw Error("Operator profile required");
  if (
    !vars.OPERATOR_NAME?.trim() ||
    vars.OPERATOR_NAME.length > 100 ||
    Object.values(vars).some((v) => /[\x00-\x1f]/.test(v))
  )
    throw Error("Invalid profile value");
  const site = origin(vars.OPERATOR_ORIGIN);
  if (
    vars.SITE_URL !== site ||
    vars.CORS_ORIGIN !== site ||
    vars.HOSTNAME !== "127.0.0.1" ||
    vars.IMAD_TRUST_LOOPBACK_PROXY !== "true"
  )
    throw Error("Dedicated local service required");
  const db = new URL(vars.OPERATOR_DATABASE_URL),
    pw = decodeURIComponent(db.password);
  if (
    !["postgres:", "postgresql:"].includes(db.protocol) ||
    !/^\/[a-zA-Z0-9_-]+$/.test(db.pathname) ||
    !decodeURIComponent(db.username).trim() ||
    !pw.trim() ||
    /^change[-_\s]*me$/i.test(pw.trim())
  )
    throw Error("Own database credentials required");
  const keys = ["JWT_SECRET", "JWT_REFRESH_SECRET", "DESKCOMM_ENCRYPTION_KEY"].map((k) => vars[k]);
  if (keys.some((k) => !/^[a-f0-9]{64}$/i.test(k || "")) || new Set(keys).size !== 3)
    throw Error("Separate keys required");
  if (!/^\d+$/.test(vars.PORT || "") || +vars.PORT < 1024 || +vars.PORT > 65535)
    throw Error("Local port required");
  const signing = path.resolve(vars.OPERATOR_SIGNING_KEY_FILE || ""),
    keyStat = fs.lstatSync(signing);
  if (
    !path.isAbsolute(vars.OPERATOR_SIGNING_KEY_FILE) ||
    !keyStat.isFile() ||
    keyStat.isSymbolicLink() ||
    keyStat.mode & 0o077 ||
    keyStat.size > 12000 ||
    fs.realpathSync(signing).startsWith(code + path.sep)
  )
    throw Error("Private signing key required");
  const key = crypto.createPrivateKey(fs.readFileSync(signing));
  if (key.asymmetricKeyType !== "rsa" || key.asymmetricKeyDetails.modulusLength < 2048)
    throw Error("RSA key required");
  const origins = (vars.OPERATOR_ALLOWED_STORE_ORIGINS || "")
    .split(",")
    .filter(Boolean)
    .map(origin);
  if (origins.length > 100 || origins.includes(site)) throw Error("Store origins refused");
  const env = {};
  for (const k of ["PATH", "HOME", "TMPDIR", "TMP", "TEMP", "SystemRoot", "LANG"])
    if (process.env[k]) env[k] = process.env[k];
  return {
    root,
    vars,
    env: {
      ...env,
      ...vars,
      DATABASE_URL: vars.OPERATOR_DATABASE_URL,
      DOTENV_CONFIG_PATH: profile,
      IMAD_AUTH_MAIL_WORKER_DISABLED: "true",
    },
  };
}
module.exports = { createOperatorProfile, loadOperatorProfile };
