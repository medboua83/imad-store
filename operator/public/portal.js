"use strict";
const $ = (id) => document.getElementById(id);
let identity = null,
  busy = false,
  setup = null,
  nextHistory = null;
let nextStores = null,
  storeSearch = "",
  storeIds = new Set();
let storeTimers = [],
  requestTimer = null;
function clearExpiryTimers() {
  storeTimers.forEach(clearTimeout);
  storeTimers = [];
  clearTimeout(requestTimer);
  requestTimer = null;
}
// Use the server's snapshot and elapsed time, independently of the device's wall clock.
function expiryClock(checkedAt) {
  const serverTime = Date.parse(checkedAt);
  const start = performance.now(),
    base = Number.isFinite(serverTime) ? serverTime : Date.now();
  return () => base + performance.now() - start;
}
function atExpiry(expiresAt, now, fn) {
  const remaining = Date.parse(expiresAt) - now();
  if (!Number.isFinite(remaining) || remaining <= 0) {
    fn();
    return null;
  }
  return setTimeout(fn, Math.min(Math.ceil(remaining), 2147483647));
}
function notice(text, error = false) {
  $(error ? "error" : "message").textContent = text;
  $(error ? "error" : "message").hidden = !text;
  if (text) $(error ? "message" : "error").hidden = true;
}
function clearSensitive() {
  for (const id of [
    "password",
    "login-code",
    "setup-password",
    "confirm-password",
    "confirm-code",
    "delivery-code",
    "request-code",
    "mfa-key",
    "recover-password",
    "recover-code",
  ])
    $(id).value = "";
  $("recovery-codes").textContent = "";
  $("request-validity").textContent = "";
  $("request-result").hidden = true;
  $("mfa-qr").removeAttribute("src");
  setup = null;
  $("recovery-saved").checked = false;
  $("recover-confirmed").checked = false;
}
function signedOut() {
  window.commercialPortal?.reset();
  clearExpiryTimers();
  identity = null;
  clearSensitive();
  $("workspace").hidden = true;
  $("mfa-panel").hidden = true;
  $("mfa-secret").hidden = true;
  $("logout").hidden = true;
  $("login-panel").hidden = false;
  $("recover-form").hidden = true;
  $("stores").replaceChildren();
  $("stores-search").value = "";
  $("stores-status").textContent = "";
  $("stores-more").hidden = true;
  nextStores = null;
  storeSearch = "";
  storeIds.clear();
  $("reading-result").replaceChildren();
  $("reading-panel").hidden = true;
  $("history").replaceChildren();
  $("history-more").hidden = true;
  nextHistory = null;
  for (const id of [
    "operator-name",
    "operator-email",
    "operator-origin",
    "fingerprint",
    "reading-at",
  ])
    $(id).textContent = "";
  $("store-label").value = "";
  $("store-origin").value = "";
  delete $("reading-panel").dataset.linkId;
}
const expiredMessage =
  "Votre session a expiré. Reconnectez-vous avec votre mot de passe et Authenticator. Aucune action n’a été relancée automatiquement.";
const changedMessage =
  "Le compte connecté a changé. Reconnectez-vous avant de continuer. Aucune action n’a été relancée automatiquement.";
function sessionFailure(message) {
  signedOut();
  $("login-title").focus();
  return new Error(message);
}
function browserIdentity(data) {
  const user = data?.identity;
  if (
    data?.mode !== "cookie" ||
    !/^[a-f0-9]{24}$/.test(user?.id || "") ||
    user.role !== "ADMIN" ||
    !Number.isSafeInteger(user.authVersion) ||
    user.authVersion < 0
  )
    throw sessionFailure("Session non vérifiable. Reconnectez-vous avant de continuer.");
  return user;
}
function binding(user) {
  return user ? user.id + ":" + user.authVersion : null;
}
async function request(path, body) {
  const headers = { "Content-Type": "application/json", "X-Imad-Admin-Session": "cookie" };
  if (identity) headers["X-Imad-Admin-Identity"] = identity.id + ":" + identity.authVersion;
  const controller = new AbortController(),
    timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch("/api/" + path, {
      method: body === undefined ? "GET" : "POST",
      credentials: "same-origin",
      signal: controller.signal,
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    // Authentication failures must clear the workspace even if a proxy returns HTML.
    const result = await response.json().catch(() => null);
    return { response, result };
  } catch {
    throw new Error(
      "Connexion indisponible ou délai dépassé. L’opération n’est pas confirmée. Aucune nouvelle tentative automatique ; vérifiez la liste et l’historique avant de réessayer.",
    );
  } finally {
    clearTimeout(timeout);
  }
}
async function api(path, body, retried = false) {
  const previous = binding(identity);
  const { response, result } = await request(path, body);
  if (previous !== binding(identity)) throw sessionFailure(changedMessage);
  // Renew only a rejected GET, once, and only for the same operator identity.
  // Creating a request, importing a grant or reading a signed resource is never replayed.
  if (
    response.status === 401 &&
    previous &&
    body === undefined &&
    !path.startsWith("auth/") &&
    !retried
  ) {
    const refreshed = await request("auth/refresh", {});
    if ([401, 403].includes(refreshed.response.status)) throw sessionFailure(expiredMessage);
    if (!refreshed.response.ok)
      throw new Error("Session non actualisée. Réessayez la lecture plus tard.");
    const user = browserIdentity(refreshed.result?.data);
    if (binding(user) !== previous || binding(identity) !== previous)
      throw sessionFailure(changedMessage);
    identity = user;
    return api(path, body, true);
  }
  if (!response.ok) {
    if (
      response.status === 409 &&
      (result?.code === "SESSION_CHANGED" || /compte connecté|session/i.test(result?.error || ""))
    )
      throw sessionFailure(changedMessage);
    if (
      (response.status === 401 && (previous || path === "auth/session")) ||
      ([401, 403].includes(response.status) && path === "auth/refresh")
    ) {
      const error = sessionFailure(expiredMessage);
      error.status = 401;
      throw error;
    }
    if (response.status === 401 && path === "auth/login")
      throw new Error(
        "Connexion refusée. Vérifiez votre adresse, votre mot de passe et votre code Authenticator.",
      );
    throw new Error(result?.error || "Opération non confirmée. Actualisez avant de réessayer.");
  }
  if (!result || typeof result !== "object")
    throw new Error("Réponse non valide. Aucune nouvelle tentative automatique.");
  return result.data;
}
async function restore() {
  try {
    const s = await api("auth/session");
    identity = browserIdentity(s);
    return true;
  } catch (error) {
    if (error.status !== 401) throw error;
    try {
      const s = await api("auth/refresh", {});
      identity = browserIdentity(s);
      return true;
    } catch (failure) {
      signedOut();
      if (failure.status !== 401) throw failure;
      notice("Connectez-vous avec votre compte personnel et Authenticator.");
      return false;
    }
  }
}
async function action(fn) {
  if (busy) return;
  busy = true;
  notice("");
  document.querySelectorAll("button").forEach((b) => (b.disabled = true));
  try {
    await fn();
  } catch (e) {
    notice(e.message || "Opération non confirmée.", true);
  } finally {
    busy = false;
    document.querySelectorAll("button").forEach((b) => (b.disabled = false));
  }
}
function utc(value) {
  return String(value).slice(0, 16).replace("T", " ") + " UTC";
}
const labels = {
  diagnostics: "Diagnostic technique",
  catalogue: "Catalogue et stock",
  orders: "État des commandes",
};
function addText(parent, tag, text, cls) {
  const n = document.createElement(tag);
  n.textContent = text;
  if (cls) n.className = cls;
  parent.append(n);
  return n;
}
function table(parent, heads, rows) {
  const wrap = document.createElement("div");
  wrap.className = "table-wrap";
  const t = document.createElement("table"),
    thead = document.createElement("thead"),
    tr = document.createElement("tr");
  for (const h of heads) {
    const th = addText(tr, "th", h);
    th.scope = "col";
  }
  thead.append(tr);
  t.append(thead);
  const tbody = document.createElement("tbody");
  for (const row of rows) {
    const line = document.createElement("tr");
    for (const cell of row) addText(line, "td", String(cell ?? "—"));
    tbody.append(line);
  }
  t.append(tbody);
  wrap.append(t);
  parent.append(wrap);
}
function renderResult(resource, value) {
  const parent = $("reading-result"),
    status = {
      PENDING: "En attente",
      CONFIRMED: "Confirmée",
      SHIPPED: "Expédiée",
      DELIVERED: "Livrée",
      CANCELLED: "Annulée",
      PAID: "Payée",
      FAILED: "Échec",
      REFUNDED: "Remboursée",
      ACTIVE: "Publié",
      DRAFT: "Brouillon",
      ARCHIVED: "Archivé",
    };
  if (resource === "diagnostics") {
    const list = document.createElement("dl");
    for (const [title, text] of [
      ["État technique", value.status === "ok" ? "Aucun signal détecté" : "À examiner"],
      ["Sauvegarde hors serveur", value.backupFresh ? "Reçu récent" : "Reçu récent manquant"],
      ["Incidents d’envoi", value.hasFailedSends ? "À examiner" : "Aucun signal détecté"],
    ]) {
      addText(list, "dt", title);
      addText(list, "dd", text);
    }
    parent.append(list);
  } else if (resource === "catalogue") {
    addText(parent, "p", String(value.total) + " produit(s) · 20 derniers au maximum");
    table(
      parent,
      ["Référence", "Produit", "Publication", "Stock"],
      (value.products || []).map((p) => [
        p.reference,
        p.nameFr,
        status[p.status] || p.status,
        (p.variants || []).reduce((sum, v) => sum + Number(v.stock || 0), 0),
      ]),
    );
  } else {
    table(
      parent,
      ["État des commandes", "Nombre"],
      (value.statuses || []).map((s) => [status[s.status] || s.status, s._count._all]),
    );
    addText(parent, "h3", "Dernières commandes — 20 au maximum");
    table(
      parent,
      ["Référence", "Commande", "Paiement", "Créée le"],
      (value.recent || []).map((o) => [
        o.id.slice(-8).toUpperCase(),
        status[o.status] || o.status,
        status[o.paymentStatus] || o.paymentStatus,
        utc(o.createdAt),
      ]),
    );
  }
}
async function loadStores({ append = false, search = storeSearch } = {}) {
  if (append && !nextStores) return;
  const inputAtStart = $("stores-search").value;
  const query = new URLSearchParams();
  if (search) query.set("search", search);
  if (append) query.set("before", nextStores);
  $("stores").setAttribute("aria-busy", "true");
  let d;
  try {
    d = await api("operator/stores/page" + (query.size ? "?" + query : ""));
    if (
      !Array.isArray(d?.items) ||
      d.items.length > 20 ||
      !Number.isFinite(Date.parse(d.checkedAt)) ||
      !(d.nextCursor === null || /^[a-f0-9]{24}$/.test(d.nextCursor || "")) ||
      (append && d.nextCursor === nextStores) ||
      (!d.items.length && d.nextCursor !== null) ||
      new Set(d.items.map((row) => row?.id)).size !== d.items.length ||
      d.items.some(
        (row) =>
          !/^[a-f0-9]{24}$/.test(row?.id || "") ||
          typeof row.label !== "string" ||
          typeof row.origin !== "string" ||
          typeof row.canRead !== "boolean" ||
          !Array.isArray(row.scopes) ||
          !Number.isFinite(Date.parse(row.checkedAt)),
      )
    )
      throw new Error("Liste indisponible. Actualisez avant de continuer.");
  } catch (error) {
    if (identity)
      $("stores-status").textContent = storeIds.size
        ? "Lecture non actualisée. La liste précédente est conservée ; réessayez la recherche ou l’actualisation."
        : "Liste indisponible. Réessayez la recherche ou l’actualisation.";
    throw error;
  } finally {
    $("stores").setAttribute("aria-busy", "false");
  }
  if (!append) {
    storeTimers.forEach(clearTimeout);
    storeTimers = [];
    storeIds.clear();
    $("stores").replaceChildren();
    $("reading-panel").hidden = true;
    $("reading-result").replaceChildren();
  }
  const rows = d.items.filter((row) => !storeIds.has(row.id));
  storeSearch = search;
  nextStores = d.nextCursor;
  // Do not overwrite a new search typed while a previous refresh was in flight.
  if ($("stores-search").value === inputAtStart) $("stores-search").value = search;
  $("stores-more").hidden = !nextStores;
  for (const row of rows) storeIds.add(row.id);
  $("stores-status").textContent =
    storeIds.size +
    " intervention(s) affichée(s)" +
    (search ? " pour « " + search + " »" : "") +
    (nextStores
      ? " · D’autres interventions sont disponibles ci-dessous."
      : " · Fin de la liste.") +
    " Lecture du " +
    utc(d.checkedAt) +
    ".";
  if (!storeIds.size)
    addText(
      $("stores"),
      "p",
      search
        ? "Aucune intervention ne correspond à cette recherche. Essayez un autre nom ou domaine."
        : "Aucune intervention. Préparez une demande puis faites-la autoriser par le marchand.",
    );
  let firstNewHeading;
  for (const row of rows) {
    const card = document.createElement("article");
    card.className = "store-card";
    const heading = addText(card, "h3", row.label);
    heading.tabIndex = -1;
    firstNewHeading ??= heading;
    addText(card, "p", row.origin);
    const now = expiryClock(row.checkedAt);
    const active = !!row.grantId && row.canRead && Date.parse(row.grantExpiresAt) > now();
    const stateText = addText(
      card,
      "p",
      active
        ? "Accès enregistré — vérifié à chaque lecture"
        : row.grantId
          ? Date.parse(row.grantExpiresAt) <= now()
            ? "Autorisation expirée"
            : "Accès indisponible"
          : "Autorisation du marchand attendue",
      active ? "active" : "inactive",
    );
    stateText.setAttribute("role", "status");
    if (!row.grantId) {
      const validUntil = Date.parse(row.requestExpiresAt);
      if (!Number.isFinite(validUntil))
        stateText.textContent = "Validité de la demande à vérifier — actualisez la liste";
      else
        storeTimers.push(
          atExpiry(row.requestExpiresAt, now, () => {
            stateText.textContent = "Demande expirée — préparez une nouvelle demande";
          }),
        );
    }
    addText(
      card,
      "small",
      row.grantExpiresAt
        ? "Expiration : " + utc(row.grantExpiresAt)
        : Number.isFinite(Date.parse(row.requestExpiresAt))
          ? "Demande valable jusqu’au " + utc(row.requestExpiresAt)
          : "Demande préparée le " + utc(row.createdAt),
    );
    if (active) {
      const actions = document.createElement("div");
      actions.className = "actions";
      for (const resource of row.scopes) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "secondary";
        button.textContent = labels[resource] || resource;
        button.addEventListener("click", () =>
          action(async () => {
            $("reading-panel").hidden = true;
            $("reading-result").replaceChildren();
            let d;
            try {
              d = await api("operator/stores/" + row.id + "/read", { resource });
            } catch (error) {
              if (identity) await loadStores();
              throw error;
            }
            if (!(Date.parse(d.expiresAt) > now()))
              throw new Error(
                "L’autorisation a expiré ou sa validité est indisponible. Actualisez la liste.",
              );
            $("reading-title").textContent = row.label + " — " + labels[resource];
            $("reading-at").textContent =
              "Lecture du " + utc(d.checkedAt) + " · autorisation jusqu’au " + utc(d.expiresAt);
            $("reading-result").replaceChildren();
            renderResult(resource, d.result);
            $("reading-panel").hidden = false;
            $("reading-panel").dataset.linkId = row.id;
            $("reading-panel").scrollIntoView({ block: "start", behavior: "smooth" });
          }),
        );
        actions.append(button);
      }
      card.append(actions);
      storeTimers.push(
        atExpiry(row.grantExpiresAt, now, () => {
          stateText.textContent = "Autorisation expirée";
          stateText.className = "inactive";
          actions.remove();
          if ($("reading-panel").dataset.linkId === row.id) {
            $("reading-panel").hidden = true;
            $("reading-result").replaceChildren();
          }
        }),
      );
    }
    $("stores").append(card);
  }
  if (append && firstNewHeading) firstNewHeading.focus();
}
async function enter() {
  const mfa = await api("auth/mfa");
  $("login-panel").hidden = true;
  $("logout").hidden = false;
  if (!mfa.enabled) {
    $("workspace").hidden = true;
    $("mfa-panel").hidden = false;
    return;
  }
  $("mfa-panel").hidden = true;
  const c = await api("operator/context");
  $("operator-name").textContent = c.name;
  $("operator-email").textContent = c.actor.email;
  $("operator-origin").textContent = c.origin;
  $("fingerprint").textContent = c.fingerprint;
  $("workspace").hidden = false;
  if (c.commercial && window.commercialPortal) {
    await window.commercialPortal.start(api, () => action(() => loadStores()));
  } else await loadStores();
}
$("login-form").addEventListener("submit", (e) => {
  e.preventDefault();
  action(async () => {
    try {
      const d = await api("auth/login", {
        email: $("email").value,
        password: $("password").value,
        code: $("login-code").value || undefined,
      });
      if (d.mfaRequired) {
        notice("Saisissez le code de votre application Authenticator ou un code de secours.");
        return;
      }
      identity = browserIdentity(d);
      await enter();
    } finally {
      $("password").value = "";
      $("login-code").value = "";
    }
  });
});
$("logout").addEventListener("click", () =>
  action(async () => {
    await api("auth/logout", {});
    signedOut();
    notice("Vous êtes déconnecté.");
  }),
);
$("mfa-setup-form").addEventListener("submit", (e) => {
  e.preventDefault();
  action(async () => {
    try {
      $("recovery-saved").checked = false;
      setup = await api("auth/mfa/setup", { currentPassword: $("setup-password").value });
      $("mfa-qr").src = setup.qr;
      $("mfa-key").value = setup.secret;
      $("recovery-codes").textContent = setup.recoveryCodes.join("\n");
      $("mfa-secret").hidden = false;
    } finally {
      $("setup-password").value = "";
    }
  });
});
$("mfa-confirm-form").addEventListener("submit", (e) => {
  e.preventDefault();
  action(async () => {
    try {
      await api("auth/mfa/confirm", {
        currentPassword: $("confirm-password").value,
        setupId: setup.setupId,
        code: $("confirm-code").value,
        recoverySaved: $("recovery-saved").checked,
      });
      signedOut();
      notice("Double authentification activée. Reconnectez-vous avec votre application.");
    } finally {
      $("confirm-password").value = "";
      $("confirm-code").value = "";
    }
  });
});
$("request-form").addEventListener("submit", (e) => {
  e.preventDefault();
  action(async () => {
    clearTimeout(requestTimer);
    requestTimer = null;
    $("request-result").hidden = true;
    $("request-code").value = "";
    const d = await api("operator/requests", {
      origin: $("store-origin").value.trim(),
      label: $("store-label").value.trim(),
    });
    $("request-code").value = d.requestCode;
    $("request-result").hidden = false;
    const expiresAt = d.link?.requestExpiresAt;
    const now = expiryClock(d.link?.createdAt);
    $("request-validity").textContent = "Code valable jusqu’au " + utc(expiresAt);
    requestTimer = atExpiry(expiresAt, now, () => {
      $("request-code").value = "";
      $("request-validity").textContent =
        "Ce code de demande a expiré. Préparez une nouvelle demande pour le marchand. Une autorisation déjà accordée conserve sa propre durée de validité.";
    });
    await loadStores({ search: "" });
    notice("Demande préparée. Le marchand doit la vérifier et l’autoriser dans sa boutique.");
  });
});
$("connect-form").addEventListener("submit", (e) => {
  e.preventDefault();
  action(async () => {
    try {
      await api("operator/connect", { deliveryCode: $("delivery-code").value.trim() });
      clearTimeout(requestTimer);
      requestTimer = null;
      $("request-code").value = "";
      $("request-result").hidden = true;
      await loadStores({ search: "" });
      notice("Autorisation vérifiée auprès de la boutique.");
    } finally {
      $("delivery-code").value = "";
    }
  });
});
$("refresh-stores").addEventListener("click", () => action(loadStores));
$("stores-search-form").addEventListener("submit", (e) => {
  e.preventDefault();
  action(() => loadStores({ search: $("stores-search").value.trim() }));
});
$("stores-reset").addEventListener("click", () => action(() => loadStores({ search: "" })));
$("stores-more").addEventListener("click", () => action(() => loadStores({ append: true })));
async function logs(before) {
  const d = await api("operator/history" + (before ? "?before=" + encodeURIComponent(before) : ""));
  if (!before) $("history").replaceChildren();
  for (const row of d.items) {
    const li = document.createElement("li");
    const verb =
      {
        REQUESTED: "Demande préparée",
        CONNECTED: "Autorisation connectée",
        READ_PROXY: "Rubrique consultée",
      }[row.action] || row.action;
    li.textContent =
      utc(row.createdAt) + " · " + verb + (row.resource ? " · " + labels[row.resource] : "");
    $("history").append(li);
  }
  nextHistory = d.nextCursor;
  $("history-more").hidden = !nextHistory;
}
$("history-button").addEventListener("click", () => action(() => logs()));
$("history-more").addEventListener("click", () => action(() => logs(nextHistory)));
action(async () => {
  if (await restore()) await enter();
});

$("recover-toggle").addEventListener("click", () => {
  $("recover-form").hidden = !$("recover-form").hidden;
  if (!$("recover-form").hidden) {
    $("recover-email").value = $("email").value;
    $("recover-email").focus();
  }
});
$("recover-form").addEventListener("submit", (e) => {
  e.preventDefault();
  action(async () => {
    try {
      await api("auth/mfa/recover", {
        email: $("recover-email").value,
        password: $("recover-password").value,
        code: $("recover-code").value,
      });
      signedOut();
      notice(
        "Si les informations étaient valides, reconnectez-vous et configurez votre protection avant toute intervention.",
      );
    } finally {
      $("recover-password").value = "";
      $("recover-code").value = "";
      $("recover-confirmed").checked = false;
    }
  });
});
