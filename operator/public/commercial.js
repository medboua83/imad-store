"use strict";
window.commercialPortal = (() => {
  const $ = (id) => document.getElementById(id);
  const root = $("business"),
    switcher = $("op-switch"),
    prefix = "operator/commercial";
  let epoch = 0,
    dispose = () => {};
  function reset() {
    epoch++;
    dispose();
    dispose = () => {};
    root.querySelector("dialog")?.close();
    root.replaceChildren();
    root.hidden = switcher.hidden = true;
    $("op-existing").hidden = false;
    document.body.classList.remove("op-mode");
    $("op-business").onclick = $("op-support").onclick = null;
  }
  const statusText = {
    active: "Active",
    trial: "En essai",
    paused: "Suspendue",
    expired: "Expirée",
  };
  const plans = { Starter: 149, Pro: 299, Business: 499 };
  const labels = {
    create: "Création",
    contact: "Marchand modifié",
    suspend: "Suspension",
    resume: "Réactivation",
    renew: "Abonnement renouvelé",
  };
  const money = (n) =>
    new Intl.NumberFormat("fr-FR", {
      minimumFractionDigits: n % 100 ? 2 : 0,
      maximumFractionDigits: 2,
    }).format(n / 100) + " MAD";
  const date = (s) =>
    new Date(s + "T12:00:00Z").toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  function el(tag, cls, ...children) {
    const node = document.createElement(tag);
    node.className = cls;
    node.append(...children);
    return node;
  }
  function btn(label, cls, fn) {
    const node = el("button", cls, label);
    node.type = "button";
    node.onclick = fn;
    return node;
  }
  function input(name, type, value, max = 100) {
    const n = el("input", "");
    n.name = name;
    n.type = type;
    n.required = true;
    n.value = value;
    n.maxLength = max;
    return n;
  }
  function dropdown(name, values, value) {
    const n = el("select", "");
    n.name = name;
    for (const [k, v] of Object.entries(values)) n.add(new Option(v, k));
    n.value = value;
    return n;
  }
  function field(label, node) {
    return el("label", "", label, node);
  }
  function badge(s) {
    return el("span", "co-status " + s.status, statusText[s.status]);
  }
  function shift(s, days) {
    return new Date(Date.parse(s) + days * 86400000).toISOString().slice(0, 10);
  }
  function month(s) {
    const d = new Date(s),
      day = d.getUTCDate();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + 1);
    d.setUTCDate(
      Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()),
    );
    return d.toISOString().slice(0, 10);
  }
  function initials(name) {
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase();
  }
  async function start(api, loadSupport) {
    reset();
    const key = epoch;
    document.body.classList.add("op-mode");
    switcher.hidden = false;
    let queued = "",
      data,
      filter = "all",
      page = 0,
      view = "shops",
      saving = false,
      loading = false,
      serial = 0;
    const title = el("h1", "", "Pilotage commercial");
    const create = btn("＋  Nouvelle boutique", "co-primary", () => edit("create"));
    const heading = el(
      "div",
      "co-heading",
      el("div", "", title, el("p", "co-muted", "Abonnements mensuels en MAD · Heure du Maroc")),
      create,
    );
    const summary = el("div", "co-metrics"),
      toolbar = el("div", "co-tools"),
      rows = el("div", "co-grid"),
      message = el("p", "co-message");
    message.setAttribute("role", "status");
    const dialog = el("dialog", "co-dialog");
    dialog.setAttribute("aria-labelledby", "co-title");
    const search = input("search", "search", "");
    search.required = false;
    search.placeholder = "Boutique, domaine ou marchand";
    search.setAttribute("aria-label", "Rechercher");
    const select = dropdown(
      "filter",
      { all: "Tous les statuts", soon: "Sous 7 jours", ...statusText },
      filter,
    );
    select.setAttribute("aria-label", "Statut de l’abonnement");
    const list = btn("Boutiques", "", () => tab("shops")),
      owners = btn("Marchands", "", () => tab("contacts"));
    const refresh = btn("↻", "co-refresh", () => reload());
    refresh.title = "Actualiser";
    refresh.setAttribute("aria-label", "Actualiser");
    const tabs = el("div", "co-tabs", list, owners);
    toolbar.append(tabs, el("div", "co-filters", search, select, refresh));
    const registry = el("div", "co-registry", toolbar, rows);
    const hint = el(
      "p",
      "co-foot",
      "Mode pilote · Les statuts concernent le registre commercial. Aucune coupure de site, facturation ou invitation automatique.",
    );
    root.replaceChildren(heading, summary, message, registry, hint, dialog);
    function showBusiness(on) {
      $("op-existing").hidden = on;
      root.hidden = !on;
      $("op-business").setAttribute("aria-pressed", String(on));
      $("op-support").setAttribute("aria-pressed", String(!on));
      if (!on) loadSupport();
      else reload();
    }
    $("op-business").onclick = () => showBusiness(true);
    $("op-support").onclick = () => showBusiness(false);
    function tab(name) {
      view = name;
      page = 0;
      search.value = "";
      filter = select.value = "all";
      render();
    }
    function change() {
      page = 0;
      filter = select.value;
      render();
    }
    search.oninput = select.onchange = change;
    const owner = (id) => data.merchants.find((m) => m.id === id);
    function metric(label, value, sub, filterName, cls = "") {
      const b = btn(el("span", "", label), "co-metric " + cls, () => {
        tab("shops");
        select.value = filterName;
        change();
      });
      b.append(el("strong", "", value), el("small", "", sub));
      return b;
    }
    function hosting(o) {
      const h = o.hosting;
      if (!h) return "";
      return el(
        "small",
        "co-host " + h.state,
        {
          dns: "En attente du DNS",
          certificate: "Certificat en attente",
          online: h.privateTls ? "HTTPS privé actif" : "HTTPS actif",
          preparing: "Mise à jour en cours",
          blocked: "Accès bloqué",
          error: "Hébergement à vérifier",
          stale: "État non vérifié",
        }[h.state],
      );
    }
    function render() {
      if (!data) return;
      const counts = (s) => data.shops.filter((x) => x.status === s).length;
      summary.replaceChildren(
        metric(
          "Revenu mensuel prévu",
          money(data.mrr),
          "Abonnements actifs uniquement",
          "active",
          "co-hero",
        ),
        metric(
          "Boutiques actives",
          String(data.active),
          "Sur " + data.shops.length + " boutiques",
          "active",
        ),
        metric(
          "Échéances à 7 jours",
          String(data.dueSoon),
          "Essais inclus · hors suspensions",
          "soon",
          "co-soon",
        ),
        metric(
          "En essai",
          String(counts("trial")),
          counts("paused") +
            " suspendue" +
            (counts("paused") > 1 ? "s" : "") +
            " · " +
            counts("expired") +
            " expirée" +
            (counts("expired") > 1 ? "s" : ""),
          "trial",
        ),
      );
      const shops = view === "shops";
      list.textContent = "Boutiques (" + data.shops.length + ")";
      owners.textContent = "Marchands (" + data.merchants.length + ")";
      list.setAttribute("aria-pressed", String(shops));
      owners.setAttribute("aria-pressed", String(!shops));
      select.hidden = !shops;
      const query = search.value.trim().toLowerCase();
      const results = (shops ? data.shops : data.merchants).filter((o) => {
        const m = shops ? owner(o.merchant) : o;
        return (
          (!shops ||
            filter === "all" ||
            o.status === filter ||
            (filter === "soon" && !o.suspended && o.days > 0 && o.days <= 7)) &&
          [
            o.name,
            o.domain,
            m.name,
            m.email,
            m.phone,
            ...(!shops
              ? data.shops.filter((s) => s.merchant === o.id).map((s) => s.name + " " + s.domain)
              : []),
          ]
            .join(" ")
            .toLowerCase()
            .includes(query)
        );
      });
      const size = 10;
      page = Math.min(Math.max(0, page), Math.max(0, Math.ceil(results.length / size) - 1));
      const h = shops
        ? ["Boutique", "Marchand", "Abonnement", "Échéance", "Statut", ""]
        : ["Marchand", "Téléphone", "Boutiques", ""];
      rows.replaceChildren(
        el(
          "div",
          "co-columns co-head" + (shops ? "" : " people"),
          ...h.map((k) => el("span", "", k)),
        ),
      );
      if (!results.length)
        rows.append(
          el(
            "p",
            "co-empty",
            data.shops.length
              ? "Aucun résultat. Modifiez la recherche ou les filtres."
              : "Créez une première boutique pour commencer.",
          ),
        );
      for (const o of results.slice(page * size, (page + 1) * size)) {
        const identity = el(
          "span",
          "co-brand",
          el("span", "co-avatar hue" + (o.name.codePointAt(0) % 5), initials(o.name)),
          el(
            "span",
            "",
            el("b", "", o.name),
            el("small", "", shops ? o.domain : o.email),
            shops ? hosting(o) : "",
          ),
        );
        const row = btn(identity, "co-columns co-row" + (shops ? "" : " people"), () =>
          shops ? detail(o) : edit("contact", null, o),
        );
        const arrow = el("span", "co-arrow", "›");
        arrow.setAttribute("aria-hidden", "true");
        if (shops) {
          const m = owner(o.merchant);
          row.append(
            el("span", "co-person", m.name),
            el(
              "span",
              "co-offer",
              el("b", "", o.plan),
              el("small", "", money(o.price) + " / mois"),
            ),
            el(
              "span",
              "co-date",
              date(o.due),
              o.days > 0 && o.days <= 7 && !o.suspended
                ? el("small", "co-urgent", o.days === 1 ? "Demain" : "Dans " + o.days + " jours")
                : "",
            ),
            badge(o),
            arrow,
          );
        } else {
          const names = data.shops.filter((x) => x.merchant === o.id).map((x) => x.name);
          row.append(
            el("span", "co-phone", o.phone || "Non renseigné"),
            el("span", "co-owned", names.join(" · ")),
            arrow,
          );
        }
        rows.append(row);
      }
      if (results.length > size) {
        const prev = btn("Précédent", "secondary", () => {
            page--;
            render();
          }),
          next = btn("Suivant", "secondary", () => {
            page++;
            render();
          });
        prev.disabled = page === 0;
        next.disabled = (page + 1) * size >= results.length;
        rows.append(
          el(
            "div",
            "co-paging",
            prev,
            "Page " + (page + 1) + " sur " + Math.ceil(results.length / size),
            next,
          ),
        );
      }
    }
    function notice(text, error = false) {
      message.textContent = text;
      message.classList.toggle("bad", error);
    }
    async function reload(success = "") {
      if (epoch !== key || saving) return;
      if (loading) {
        if (success) queued = success;
        return;
      }
      loading = true;
      create.disabled = true;
      refresh.disabled = true;
      try {
        const next = await api(prefix);
        if (epoch !== key || queued || saving) return;
        if (!Array.isArray(next.shops) || !Array.isArray(next.merchants))
          throw Error("Données commerciales indisponibles.");
        lastRead = Date.now();
        data = next;
        if (data.availableDomains)
          hint.textContent = data.hostingZone
            ? "Hostinger · " +
              data.hostingZone +
              " · " +
              data.remainingSlots +
              " emplacement(s) disponible(s). Les autres domaines restent au registre."
            : "Hostinger · Seuls les domaines préautorisés sont automatisés. Le statut technique est vérifié séparément de l’abonnement.";
        render();
        notice(success);
      } catch (e) {
        if (epoch === key)
          notice((success ? success + " " : "") + "Liste non actualisée. " + e.message, true);
      } finally {
        loading = false;
        create.disabled = !data;
        refresh.disabled = false;
        if (queued) {
          const msg = queued;
          queued = "";
          await reload(msg);
        }
      }
    }
    let leaveTools = () => {};
    async function tools(o, m) {
      const token = open("Sauvegardes et accès"),
        url = prefix + "/shops/" + o.id + "/operations";
      const live = () => token === serial && key === epoch && dialog.open;
      const led = el("span", "ops-led", "Connexion…"),
        msg = el("p", "ops-msg", "Lecture de l’état…");
      msg.setAttribute("role", "status");
      const back = btn("← Fiche", "secondary", () => detail(o));
      const panel = el("section", "ops");
      dialog.append(
        el("div", "co-between ops-head", back, led),
        el("p", "ops-shop", o.domain),
        msg,
        panel,
      );
      let timer,
        expire,
        pending,
        loading = false,
        stopped = false,
        link,
        confirming = false;
      function clear() {
        stopped = true;
        clearTimeout(timer);
        clearTimeout(expire);
        link = null;
        pending = null;
        panel.replaceChildren();
        window.removeEventListener("pagehide", clear);
      }
      window.addEventListener("pagehide", clear);
      leaveTools = clear;
      const when = (d) =>
        new Date(d).toLocaleString("fr-FR", {
          timeZone: "Africa/Casablanca",
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        });
      const jobs = {
        backup: "Sauvegarde",
        verify: "Restauration isolée",
        test: "Simulation de remise",
        issue: "Création du lien",
        revoke: "Révocation",
        inspect: "Vérification du compte",
      };
      const states = {
        working: "En cours",
        pending: "En attente",
        done: "Réussie",
        failed: "Échec",
        expired: "Expirée",
      };
      const account = {
        waiting: "En attente du premier accès",
        issued: "Lien émis · validité 30 min",
        "password-set": "Mot de passe défini · MFA à activer",
        "mfa-enabled": "Double authentification active",
        unavailable: "Vérification manuelle nécessaire",
        readonly: "Démonstration en lecture seule",
      };
      const notice = (s, error = false) => {
        msg.textContent = s;
        msg.classList.toggle("bad", error);
      };
      function schedule(ms = 3000) {
        clearTimeout(timer);
        if (live() && !stopped) timer = setTimeout(() => refresh(), ms);
      }
      async function start(kind, extra = {}) {
        if (stopped || !live() || loading) return;
        clearTimeout(timer);
        clearTimeout(expire);
        link = null;
        pending = null;
        confirming = false;
        loading = true;
        panel.replaceChildren();
        notice("Transmission de la demande…");
        try {
          const body = { revision: o.revision, ownerRevision: m.revision, kind, ...extra };
          let secret;
          if (kind === "issue") {
            secret = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
              .replaceAll("+", "-")
              .replaceAll("/", "_")
              .replace(/=+$/, "");
            body.digest = Array.from(
              new Uint8Array(
                await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret)),
              ),
              (v) => v.toString(16).padStart(2, "0"),
            ).join("");
          }
          if (!live()) return;
          const result = await api(url, body);
          if (!live()) return;
          if (secret) pending = { id: result.id, secret };
          notice("Demande enregistrée.");
        } catch (e) {
          notice(e.message, true);
          panel.append(btn("Actualiser", "secondary", () => refresh()));
          return;
        } finally {
          loading = false;
        }
        await refresh();
      }
      function confirmAccess(kind) {
        if (loading) return;
        confirming = true;
        clearTimeout(timer);
        clearTimeout(expire);
        link = null;
        const email = input("email", "email", "", 254),
          password = input("password", "password", "", 128);
        password.autocomplete = "current-password";
        email.autocomplete = "off";
        const form = el(
          "form",
          "ops-card",
          el("h3", "", "Confirmer la remise"),
          el(
            "p",
            "",
            kind === "issue"
              ? "Le lien précédent sera remplacé après une sauvegarde et une restauration réussies. Gardez ce panneau ouvert jusqu’à la copie du nouveau lien."
              : "Le lien en attente sera invalidé. Le mot de passe actuel reste inchangé.",
          ),
          field("Adresse du propriétaire vérifié", email),
          field("Votre mot de passe opérateur", password),
        );
        const send = el(
          "button",
          kind === "issue" ? "co-primary" : "co-danger",
          kind === "issue" ? "Créer le lien privé" : "Révoquer le lien",
        );
        send.type = "submit";
        form.append(
          el(
            "div",
            "co-actions",
            btn("Annuler", "secondary", () => {
              confirming = false;
              refresh();
            }),
            send,
          ),
        );
        form.onsubmit = (e) => {
          e.preventDefault();
          const info = { email: email.value, password: password.value };
          password.value = "";
          start(kind, info);
        };
        panel.replaceChildren(form);
        notice("Vérifiez le domaine et l’identité du destinataire.");
        email.focus();
      }
      function draw(d) {
        const busy = d.jobs.find((j) => j.state === "pending" || j.state === "working");
        led.textContent = d.connected
          ? d.busy
            ? "DATA occupé"
            : "DATA connecté"
          : "DATA hors ligne";
        led.className = "ops-led" + (d.connected ? " ok" : "");
        const blocked = Boolean(!d.connected || d.busy || busy);
        const command = (label, fn, style = "secondary", disable = false) => {
          const b = btn(label, style, fn);
          b.disabled = blocked || disable;
          return b;
        };
        if (pending) {
          const result = d.jobs.find((j) => j.id === pending.id);
          if (
            result?.state === "done" &&
            d.jobs.find((j) => ["issue", "revoke"].includes(j.kind))?.id === pending.id
          ) {
            link = "https://" + o.domain + "/admin/password#token=" + pending.secret;
            pending = null;
            expire = setTimeout(() => {
              link = null;
              if (live()) {
                panel.replaceChildren();
                refresh();
              }
            }, 60000);
          } else if (!result || !["pending", "working"].includes(result.state)) pending = null;
        }
        const last = d.jobs[0];
        if (!d.connected)
          notice("Branchez DATA et ouvrez CONNECTER_PORTAIL.command sur le Mac.", true);
        else if (busy)
          notice(
            jobs[busy.kind] +
              " · " +
              states[busy.state] +
              (pending ? " · Gardez ce panneau ouvert." : ""),
          );
        else if (d.busy) notice("Le connecteur traite une autre demande.");
        else if (last && last.state !== "done")
          notice(
            "Opération non confirmée. Vérifiez le connecteur et l’état du compte avant de réessayer.",
            true,
          );
        else
          notice(
            last
              ? jobs[last.kind] + " · " + states[last.state] + " le " + when(last.finished)
              : "Aucune opération dans le portail.",
          );
        const selected = panel.querySelector("select")?.value;
        panel.replaceChildren();
        if (link) {
          const copy = btn("Copier le lien privé", "co-primary", async () => {
            try {
              await navigator.clipboard.writeText(link);
              copy.textContent = "Lien copié";
              link = null;
              copy.disabled = true;
            } catch {
              notice("Copie refusée. Autorisez le presse-papiers dans le navigateur.", true);
            }
          });
          panel.append(
            el(
              "div",
              "ops-card",
              el("b", "", "Lien à usage unique · 30 min"),
              el(
                "p",
                "",
                "Copie disponible ici pendant 60 secondes. Transmettez-le en privé au propriétaire. Aucun e-mail automatique.",
              ),
              copy,
            ),
          );
        }
        const a = d.archives[0],
          card = el(
            "div",
            "ops-card",
            el("h3", "", "Sauvegardes sur DATA"),
            el(
              "p",
              "",
              a
                ? "Dernière copie vérifiée le " + when(a.finished)
                : "Une copie chiffrée par boutique, avec contrôle de restauration.",
            ),
            command("Sauvegarder et vérifier", () => start("backup"), "co-primary"),
          );
        if (a) {
          const list = dropdown(
            "archive",
            Object.fromEntries(
              d.archives.map((r) => [
                r.id,
                when(r.finished) +
                  " · " +
                  (Number(r.bytes) / 1048576).toFixed(1) +
                  " Mo · " +
                  r.archive.slice(17, 23),
              ]),
            ),
            a.id,
          );
          if (d.archives.some((r) => r.id === selected)) list.value = selected;
          card.append(
            field("Archives créées depuis ce portail", list),
            command("Vérifier la restauration", () => start("verify", { source: list.value })),
            el("small", "", "Sur une copie isolée. La boutique en ligne reste intacte."),
          );
        }
        const access = el("div", "ops-card", el("h3", "", "Premier accès"), el("b", "", m.name));
        if (d.pilot) {
          access.append(
            el(
              "p",
              "",
              "Pilote en lecture seule. Test du mot de passe et de la double authentification sur une copie isolée, sans envoi.",
            ),
            command("Simuler la remise", () => start("test")),
          );
        } else {
          const sealed = ["password-set", "mfa-enabled", "unavailable"].includes(d.last?.access);
          access.append(
            el("small", "", m.email),
            el(
              "p",
              "",
              d.last
                ? account[d.last.access] + " · " + when(d.last.finished)
                : "Vérifiez le compte avant la remise.",
            ),
            el(
              "div",
              "co-actions",
              command("Vérifier le compte", () => start("inspect")),
              command(
                "Créer un lien",
                () => confirmAccess("issue"),
                "co-primary",
                !d.online || !d.last || sealed,
              ),
              command(
                "Révoquer",
                () => confirmAccess("revoke"),
                "co-danger",
                sealed || d.last?.access !== "issued",
              ),
            ),
          );
        }
        const history = el("div", "ops-history", el("h3", "", "Activité récente"));
        for (const row of d.jobs.slice(0, 6))
          history.append(
            el(
              "div",
              "co-between",
              el("span", "", jobs[row.kind], el("small", "", when(row.created))),
              el("b", "", states[row.state]),
            ),
          );
        panel.append(
          card,
          access,
          history,
          btn("Actualiser", "secondary", () => refresh()),
        );
        if (!link) schedule(busy ? 2500 : 15000);
      }
      async function refresh() {
        if (stopped || !live() || loading || confirming) return;
        if (panel.querySelector("select:focus")) return schedule();
        loading = true;
        try {
          const d = await api(url);
          if (live() && !stopped && !confirming) draw(d);
        } catch (e) {
          if (live()) {
            notice(e.message, true);
            panel.replaceChildren(btn("Réessayer", "secondary", () => refresh()));
          }
        } finally {
          loading = false;
        }
      }
      await refresh();
    }
    const close = () => {
      if (!saving) {
        leaveTools();
        dialog.close();
        dialog.replaceChildren();
        serial++;
      }
    };
    dialog.oncancel = (e) => {
      e.preventDefault();
      close();
    };
    function open(label) {
      leaveTools();
      const h = el("h2", "", label);
      h.id = "co-title";
      const x = btn("×", "co-close", close);
      x.setAttribute("aria-label", "Fermer");
      dialog.replaceChildren(el("div", "co-dialogtop", h, x));
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
      h.tabIndex = -1;
      h.focus();
      return ++serial;
    }
    async function detail(o) {
      const token = open(o.name),
        m = owner(o.merchant);
      const actions = el(
        "div",
        "co-actions",
        btn(o.trial ? "Convertir en abonnement" : "Renouveler", "co-primary", () =>
          edit("renew", o),
        ),
      );
      if (o.days > 0)
        actions.append(
          btn(
            o.suspended ? "Réactiver" : "Suspendre",
            o.suspended ? "secondary" : "co-danger",
            () => edit(o.suspended ? "resume" : "suspend", o),
          ),
        );
      const log = el("div", "co-log", "Chargement…");
      dialog.append(
        el("div", "co-between", o.domain, badge(o)),
        hosting(o),
        o.hosting?.state === "online" && !o.hosting.privateTls
          ? Object.assign(el("a", "", "Ouvrir la boutique ↗"), {
              href: "https://" + o.domain,
              target: "_blank",
              rel: "noopener noreferrer",
            })
          : "",
        o.hosting?.expires
          ? el("p", "co-muted", "Fin de validité du certificat le " + date(o.hosting.expires))
          : "",
        el(
          "div",
          "co-box",
          el("b", "", o.plan + " · " + money(o.price) + " / mois"),
          el("p", "", "Échéance le " + date(o.due)),
          actions,
        ),
        o.hosting && data.hostingZone && o.domain.endsWith("." + data.hostingZone)
          ? btn("Sauvegardes et accès", "secondary ops-entry", () => tools(o, m))
          : "",
        el("h3", "", "Marchand"),
        el(
          "div",
          "co-between",
          el("div", "", m.name, el("small", "", m.email), el("small", "", m.phone)),
          btn("Modifier", "secondary", () => edit("contact", o, m)),
        ),
        el("h3", "", "Historique récent"),
        log,
      );
      try {
        const entries = await api(prefix + "/shops/" + o.id + "/history");
        if (epoch !== key || token !== serial) return;
        log.replaceChildren(
          ...entries.map((e) =>
            el(
              "div",
              "",
              el("b", "", labels[e.action]),
              el(
                "small",
                "",
                new Date(e.recorded).toLocaleString("fr-FR", {
                  timeZone: "Africa/Casablanca",
                  dateStyle: "short",
                  timeStyle: "short",
                }) +
                  " · " +
                  (e.actor || "Opérateur"),
              ),
              el("p", "", e.note),
            ),
          ),
        );
      } catch (e) {
        log.textContent = e.message;
      }
    }
    function edit(kind, shop, m) {
      if (!data || saving) return;
      const adding = kind === "create",
        renew = kind === "renew",
        merchant = kind === "contact";
      open(
        adding
          ? "Nouvelle boutique"
          : merchant
            ? "Modifier le marchand"
            : renew
              ? "Abonnement de " + shop.name
              : (kind === "suspend" ? "Suspendre " : "Réactiver ") + shop.name,
      );
      const form = el("form", ""),
        error = el("p", "co-error");
      error.setAttribute("role", "alert");
      const name = input("name", "text", ""),
        domain = input("domain", "text", "", 253);
      const merchantName = input("merchant", "text", m?.name || ""),
        email = input("email", "email", m?.email || "", 254),
        phone = input("phone", "tel", m?.phone || "", 24);
      phone.required = false;
      const contacts = el(
        "div",
        "",
        field("Nom du marchand", merchantName),
        el(
          "div",
          "co-pair",
          field("Adresse e-mail", email),
          field("Téléphone (facultatif)", phone),
        ),
      );
      const choice = dropdown(
        "owner",
        {
          "": "Nouveau marchand",
          ...Object.fromEntries(data.merchants.map((v) => [v.id, v.name + " · " + v.email])),
        },
        "",
      );
      choice.onchange = () => {
        contacts.hidden = !!choice.value;
        for (const n of [merchantName, email, phone]) n.disabled = contacts.hidden;
      };
      if (adding) {
        domain.placeholder = data.hostingZone ? "safa" : "atelier.example.invalid";
        const ready = data.availableDomains || [];
        if (ready.length) {
          const choices = el("datalist", "");
          choices.id = "approved-domains";
          for (const d of ready) choices.append(new Option(d, d));
          domain.setAttribute("list", choices.id);
          form.append(choices);
        }
        name.placeholder = "Atelier Safa";
        form.append(
          el(
            "p",
            "co-muted",
            data.hostingZone
              ? "Saisissez un nom court, par exemple safa pour créer safa." +
                  data.hostingZone +
                  ". L’installation démarre automatiquement. Un domaine externe est uniquement enregistré."
              : data.availableDomains
                ? ready.length
                  ? "Installation automatique uniquement pour " +
                    ready.join(", ") +
                    ". Les autres domaines restent au registre."
                  : "Aucun domaine préautorisé disponible. Enregistrement au registre uniquement."
                : "Enregistrement dans le registre pilote. Hébergement et domaine restent à raccorder.",
          ),
          field("Nom de la boutique", name),
          field(
            data.hostingZone ? "Nom court ou domaine complet" : "Domaine sans https://",
            domain,
          ),
          field("Marchand", choice),
          contacts,
        );
      }
      if (merchant)
        form.append(
          el(
            "p",
            "co-muted",
            "Modification pour toutes les boutiques de ce marchand. Ses identifiants de connexion restent inchangés.",
          ),
          contacts,
        );
      const plan = dropdown(
        "plan",
        Object.fromEntries(Object.keys(plans).map((p) => [p, p])),
        shop?.plan || "Pro",
      );
      const amount = input("amount", "number", String(shop ? shop.price / 100 : plans[plan.value]));
      amount.min = "0.01";
      amount.max = "999999.99";
      amount.step = "0.01";
      plan.onchange = () => {
        amount.value = plans[plan.value];
      };
      const option = dropdown("type", { paid: "Abonnement", trial: "Essai gratuit" }, "trial");
      const base = renew && !shop.trial && shop.due > data.today ? shop.due : data.today;
      const due = input("due", "date", adding ? shift(data.today, 14) : month(base));
      due.min = shift(base, 1);
      due.max = "2099-12-31";
      option.onchange = () => {
        due.value = option.value === "trial" ? shift(data.today, 14) : month(data.today);
      };
      if (renew)
        form.append(
          el(
            "p",
            "co-muted",
            "Échéance actuelle le " +
              date(shop.due) +
              ". " +
              (shop.suspended ? "La suspension sera conservée. " : "") +
              "Aucun prélèvement automatique.",
          ),
        );
      if (adding || renew) {
        form.append(
          el("div", "co-pair", field("Formule", plan), field("Prix mensuel en MAD", amount)),
          el(
            "div",
            adding ? "co-pair" : "",
            adding ? field("Démarrage", option) : "",
            field("Date de fin (non incluse)", due),
          ),
          el(
            "p",
            "co-muted",
            "L’accès commercial expire au début de cette date, heure du Maroc. Les essais sont exclus du revenu prévu.",
          ),
        );
      }
      const note = input("note", "text", "");
      note.minLength = 2;
      if (!merchant && !renew && !adding)
        form.append(
          el(
            "p",
            "co-muted",
            shop.hosting
              ? "Cette action demande au serveur de bloquer ou de rétablir les accès web de cette boutique. Les données sont conservées. Vérifiez ensuite le statut technique."
              : "Cette action modifie uniquement le statut commercial. Les données sont conservées. Aucun service déployé ne sera modifié.",
          ),
          field("Motif obligatoire", note),
        );
      const save = el(
        "button",
        kind === "suspend" ? "co-danger" : "co-primary",
        adding
          ? "Créer la boutique"
          : kind === "suspend"
            ? "Confirmer la suspension"
            : kind === "resume"
              ? "Confirmer la réactivation"
              : "Enregistrer",
      );
      save.type = "submit";
      form.append(
        error,
        el(
          "div",
          "co-actions",
          btn("Annuler", "secondary", () => (shop ? detail(shop) : close())),
          save,
        ),
      );
      form.onsubmit = async (e) => {
        e.preventDefault();
        if (saving || epoch !== key) return;
        const c = { name: merchantName.value, email: email.value, phone: phone.value };
        const offer = {
          plan: plan.value,
          price: Math.round(Number(amount.value) * 100),
          due: due.value,
        };
        const path = adding ? "/shops" : merchant ? "/merchants/" + m.id : "/shops/" + shop.id;
        const body = adding
          ? {
              name: name.value,
              domain:
                data.hostingZone && !domain.value.includes(".")
                  ? domain.value.trim() + "." + data.hostingZone
                  : domain.value,
              owner: choice.value || c,
              ...offer,
              trial: option.value === "trial",
            }
          : merchant
            ? { ...c, revision: m.revision }
            : { action: kind, revision: shop.revision, ...(renew ? offer : { note: note.value }) };
        saving = true;
        form.querySelectorAll("button").forEach((n) => (n.disabled = true));
        try {
          await api(prefix + path, body);
          if (epoch !== key) return;
          saving = false;
          close();
          if (adding) tab("shops");
          await reload(
            adding
              ? "Boutique enregistrée."
              : merchant
                ? "Marchand mis à jour."
                : renew
                  ? "Abonnement enregistré."
                  : kind === "suspend"
                    ? "Boutique suspendue dans le registre."
                    : "Boutique réactivée dans le registre.",
          );
        } catch (e) {
          error.textContent = e.message + " Vérifiez la liste avant de réessayer.";
        } finally {
          saving = false;
          form.querySelectorAll("button").forEach((n) => (n.disabled = false));
        }
      };
      dialog.append(form);
    }
    let lastRead = 0;
    const timer = setInterval(() => {
      if (
        !document.hidden &&
        !dialog.open &&
        !root.hidden &&
        (data?.availableDomains || Date.now() - lastRead >= 59000)
      )
        reload();
    }, 5000);
    dispose = () => {
      leaveTools();
      clearInterval(timer);
    };
    $("op-existing").hidden = true;
    root.hidden = false;
    $("op-business").setAttribute("aria-pressed", "true");
    $("op-support").setAttribute("aria-pressed", "false");
    await reload();
  }
  return { start, reset };
})();
