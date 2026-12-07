"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { isAxiosError } from "axios";
import {
  readSupport,
  previewSupport,
  grantSupport,
  revokeSupport,
  supportHistory,
  type SupportSnapshot,
  type SupportPreview,
  type SupportScope,
  type SupportHistory,
} from "@/lib/api";
import { useAdminLocale } from "./admin-locale";
import "./support.css";

const scopes: { id: SupportScope; label: string; detail: string }[] = [
  {
    id: "diagnostics",
    label: "Diagnostic technique",
    detail: "Disponibilité, sauvegarde et signaux d’incident.",
  },
  {
    id: "catalogue",
    label: "Catalogue et stock",
    detail: "Références, noms, publication et quantités des 20 derniers produits.",
  },
  {
    id: "orders",
    label: "État des commandes",
    detail: "Statuts et références récentes, sans coordonnées clients ni montants.",
  },
];
const errorText = (e: unknown, fallback: string) =>
  isAxiosError(e) && typeof e.response?.data?.error === "string" ? e.response.data.error : fallback;
const utc = (value: string) => value.slice(0, 16).replace("T", " ") + " UTC";
export default function SupportTab() {
  const { t } = useAdminLocale(),
    alive = useRef(true),
    lock = useRef(false);
  const [data, setData] = useState<SupportSnapshot | null>(null),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [requestCode, setRequestCode] = useState(""),
    [preview, setPreview] = useState<SupportPreview | null>(null),
    [reason, setReason] = useState("");
  const [selected, setSelected] = useState<SupportScope[]>(["diagnostics"]),
    [duration, setDuration] = useState(30),
    [confirmed, setConfirmed] = useState(false);
  const [password, setPassword] = useState(""),
    [code, setCode] = useState(""),
    [delivery, setDelivery] = useState(""),
    [needsRead, setNeedsRead] = useState(false);
  const [history, setHistory] = useState<SupportHistory | null>(null),
    [historyError, setHistoryError] = useState(false);
  const [now, setNow] = useState(0);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await readSupport();
      if (alive.current) {
        setNow(Date.now());
        setData(d);
        setNeedsRead(false);
        setError("");
      }
    } catch {
      if (alive.current) {
        setNeedsRead(true);
        setError("Autorisations indisponibles. Actualisez la liste.");
      }
    } finally {
      if (alive.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    alive.current = true;
    const timer = setTimeout(() => void load(), 0);
    return () => {
      alive.current = false;
      clearTimeout(timer);
    };
  }, [load]);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);
  async function logs(before?: string) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setHistoryError(false);
    try {
      const h = await supportHistory(before);
      if (!Array.isArray(h.items)) throw new Error("Invalid history");
      if (alive.current)
        setHistory((old) => ({
          ...h,
          items: before ? [...(old?.items ?? []), ...h.items] : h.items,
        }));
    } catch {
      if (alive.current) setHistoryError(true);
    } finally {
      lock.current = false;
      if (alive.current) setBusy(false);
    }
  }
  async function review() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setPreview(null);
    setConfirmed(false);
    setError("");
    try {
      const p = await previewSupport(requestCode.trim());
      if (
        !p?.request?.operatorEmail ||
        !p.portal?.origin ||
        p.portal.origin !== data?.portal?.origin ||
        p.portal.fingerprint !== data?.portal?.fingerprint
      )
        throw new Error("Invalid preview");
      if (alive.current) setPreview(p);
    } catch (e) {
      if (alive.current)
        setError(errorText(e, "Demande non vérifiée. Demandez un nouveau code à l’opérateur."));
    } finally {
      lock.current = false;
      if (alive.current) setBusy(false);
    }
  }
  async function authorize(event: React.FormEvent) {
    event.preventDefault();
    if (
      lock.current ||
      !preview ||
      needsRead ||
      !confirmed ||
      !selected.length ||
      reason.trim().length < 10
    )
      return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const r = await grantSupport({
        requestCode: requestCode.trim(),
        reason,
        scopes: selected,
        durationMinutes: duration,
        currentPassword: password,
        code,
        confirmed: true,
      });
      if (!r.deliveryCode?.startsWith("IMAD1.")) throw new Error("Invalid delivery");
      if (alive.current) {
        setDelivery(r.deliveryCode);
        setPreview(null);
        setRequestCode("");
        setConfirmed(false);
        setReason("");
        await load();
      }
    } catch (e) {
      if (alive.current) {
        setNeedsRead(true);
        setError(
          errorText(
            e,
            "Autorisation non confirmée. Actualisez la liste avant toute nouvelle tentative.",
          ),
        );
      }
    } finally {
      lock.current = false;
      if (alive.current) {
        setBusy(false);
        setPassword("");
        setCode("");
      }
    }
  }
  async function revoke(id: string) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await revokeSupport(id);
      if (alive.current) {
        await load();
        setHistory(null);
      }
    } catch (e) {
      if (alive.current) {
        setNeedsRead(true);
        setError(errorText(e, "Révocation non confirmée. Actualisez la liste avant de réessayer."));
      }
    } finally {
      lock.current = false;
      if (alive.current) setBusy(false);
    }
  }
  return (
    <div className="support-workspace">
      <section className="admin-panel">
        <h2>{t("Accès de support")}</h2>
        <p className="admin-scope">
          {t(
            "Autorisez un opérateur nommé à consulter des rubriques précises, pendant 15 à 60 minutes. Vous pouvez retirer cet accès à tout moment.",
          )}
        </p>
        <p className="admin-scope">
          {t(
            "Lecture seule : aucun paiement, mouvement de stock, colis ou budget publicitaire ne peut être modifié par cet accès.",
          )}
        </p>
        <button
          type="button"
          className="admin-button"
          disabled={loading || busy}
          onClick={() => void load()}
        >
          {t("Actualiser les autorisations")}
        </button>
        {loading && <p role="status">{t("Lecture des autorisations…")}</p>}
        {error && (
          <p className="admin-alert" role="alert">
            {t(error)}
          </p>
        )}
        {data && needsRead && (
          <p role="status">{t("La liste affichée correspond à la dernière lecture réussie.")}</p>
        )}
        {data && !data.configured && (
          <p role="status">
            {t(
              "Le portail de support n’est pas configuré. L’exploitant doit d’abord enregistrer son identité et sa clé publique sur cette boutique.",
            )}
          </p>
        )}
        {data?.portal && (
          <p className="support-identity">
            <strong>{data.portal.name}</strong>
            <span dir="ltr">{data.portal.origin}</span>
            <small>
              {t("Empreinte de la clé publique")}: <bdi>{data.portal.fingerprint}</bdi>
            </small>
          </p>
        )}
        {data && !data.mfaEnabled && (
          <p className="admin-scope">
            {t("Activez votre double authentification avant d’autoriser le support.")}{" "}
            <a href="/admin?tab=account">{t("Ouvrir Mon compte")}</a>
          </p>
        )}
      </section>
      {delivery && (
        <section className="admin-panel">
          <h2>{t("Code d’autorisation à remettre")}</h2>
          <p>
            {t(
              "Ce code est affiché une seule fois. Remettez-le uniquement à l’opérateur nommé, dans le portail vérifié. Ne l’envoyez pas dans un journal ou une capture.",
            )}
          </p>
          <label htmlFor="support-delivery-code">{t("Code d’autorisation")}</label>
          <textarea id="support-delivery-code" readOnly value={delivery} rows={4} dir="ltr" />
          <button type="button" className="admin-button" onClick={() => setDelivery("")}>
            {t("J’ai remis le code, le masquer")}
          </button>
        </section>
      )}
      {data?.configured && data.mfaEnabled && !delivery && (
        <section className="admin-panel">
          <h2>{t("Nouvelle intervention")}</h2>
          <label>
            {t("Code de demande du portail")}
            <textarea
              rows={3}
              maxLength={6000}
              dir="ltr"
              value={requestCode}
              disabled={busy}
              onChange={(e) => {
                setRequestCode(e.target.value);
                setPreview(null);
                setConfirmed(false);
              }}
            />
          </label>
          <button
            type="button"
            className="admin-button"
            disabled={busy || loading || !requestCode.trim() || needsRead}
            onClick={() => void review()}
          >
            {t("Vérifier la demande")}
          </button>
          {preview && (
            <form className="team-settings-form" onSubmit={authorize}>
              <div className="support-identity">
                <strong>{preview.request.operatorName}</strong>
                <span>{preview.request.operatorEmail}</span>
                <span dir="ltr">{preview.portal.origin}</span>
                <small>
                  {t("Demande valable jusqu’au")}:{" "}
                  {utc(new Date(preview.request.exp * 1000).toISOString())}
                </small>
              </div>
              <label>
                {t("Motif de l’intervention")}
                <textarea
                  required
                  minLength={10}
                  maxLength={1000}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  disabled={busy}
                />
              </label>
              <fieldset>
                <legend>{t("Rubriques autorisées en lecture")}</legend>
                {scopes.map((s) => (
                  <label
                    aria-label={t(s.label)}
                    className="support-scope"
                    key={s.id}
                    htmlFor={"support-" + s.id}
                  >
                    <input
                      id={"support-" + s.id}
                      type="checkbox"
                      checked={selected.includes(s.id)}
                      disabled={busy}
                      onChange={(e) =>
                        setSelected((old) =>
                          e.target.checked ? [...old, s.id] : old.filter((x) => x !== s.id),
                        )
                      }
                    />
                    <span>
                      <strong>{t(s.label)}</strong>
                      <small>{t(s.detail)}</small>
                    </span>
                  </label>
                ))}
              </fieldset>
              <label>
                {t("Durée de l’accès")}
                <select
                  value={duration}
                  disabled={busy}
                  onChange={(e) => setDuration(Number(e.target.value))}
                >
                  {[15, 30, 60].map((n) => (
                    <option key={n} value={n}>
                      {n} {t("minutes")}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t("Votre mot de passe actuel")}
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  disabled={busy}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              <label>
                {t("Code Authenticator ou code de secours")}
                <input
                  autoComplete="one-time-code"
                  required
                  value={code}
                  disabled={busy}
                  onChange={(e) => setCode(e.target.value)}
                  maxLength={80}
                />
              </label>
              <label className="support-scope">
                <input
                  type="checkbox"
                  required
                  checked={confirmed}
                  disabled={busy}
                  onChange={(e) => setConfirmed(e.target.checked)}
                />
                <span>
                  {t(
                    "J’autorise cet opérateur à consulter les rubriques choisies pour cette intervention uniquement.",
                  )}
                </span>
              </label>
              <button
                className="admin-button primary"
                disabled={
                  busy ||
                  loading ||
                  needsRead ||
                  !confirmed ||
                  !selected.length ||
                  reason.trim().length < 10
                }
              >
                {t("Autoriser cette intervention")}
              </button>
            </form>
          )}
        </section>
      )}
      {data && (
        <section className="admin-panel">
          <h2>{t("Autorisations récentes")}</h2>
          {!data.grants.length ? (
            <p>{t("Aucune autorisation enregistrée.")}</p>
          ) : (
            <ul className="support-grants">
              {data.grants.map((g) => {
                const active = !g.revokedAt && Date.parse(g.expiresAt) > now;
                return (
                  <li key={g.id}>
                    <div>
                      <strong>{g.operatorName}</strong>
                      <span className="admin-scope">{g.operatorEmail}</span>
                    </div>
                    <span className={active ? "support-active" : "admin-scope"}>
                      {t(g.revokedAt ? "Révoquée" : active ? "Active" : "Expirée")}
                    </span>
                    <p>{g.reason}</p>
                    <p>
                      {g.scopes
                        .map((s) => t(scopes.find((x) => x.id === s)?.label ?? s))
                        .join(" · ")}
                    </p>
                    <small>
                      {t("Expiration")}: {utc(g.expiresAt)} · {t("Autorisée par")}:{" "}
                      {g.createdByName}
                    </small>
                    {active && (
                      <button
                        type="button"
                        className="admin-button"
                        disabled={busy || loading || needsRead}
                        onClick={() => void revoke(g.id)}
                      >
                        {t("Révoquer cet accès")}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
      <section className="admin-panel">
        <h2>{t("Historique du support")}</h2>
        <button type="button" className="admin-button" disabled={busy} onClick={() => void logs()}>
          {t("Actualiser l’historique")}
        </button>
        {historyError && (
          <p role="alert" className="admin-alert">
            {t("Historique indisponible. Réessayez sa lecture.")}
          </p>
        )}
        {history && (
          <>
            <ul className="support-history">
              {history.items.map((row) => (
                <li key={row.id}>
                  <strong>{row.actorName}</strong>
                  <span>
                    {t(
                      (
                        {
                          GRANTED: "Autorisation accordée",
                          READ: "Rubrique consultée",
                          REVOKED: "Accès révoqué",
                        } as Record<string, string>
                      )[row.action] ?? row.action,
                    )}
                    {row.resource
                      ? " · " + t(scopes.find((s) => s.id === row.resource)?.label ?? row.resource)
                      : ""}
                  </span>
                  <small>{utc(row.createdAt)}</small>
                </li>
              ))}
            </ul>
            {!history.items.length && <p>{t("Aucune intervention dans cet historique.")}</p>}
            {history.nextCursor && (
              <button
                type="button"
                className="admin-button"
                disabled={busy || historyError}
                onClick={() => void logs(history.nextCursor!)}
              >
                {t("Voir les événements précédents")}
              </button>
            )}
          </>
        )}
      </section>
    </div>
  );
}
