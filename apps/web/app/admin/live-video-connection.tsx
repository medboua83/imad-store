"use client";
import { useEffect, useRef, useState } from "react";
import { Copy, Eye, EyeOff, KeyRound, RefreshCw, ShieldCheck, Video } from "lucide-react";
import { isAxiosError } from "axios";
import { adminApi } from "@/lib/api";
import { useAdminLocale } from "./admin-locale";

type Status = {
  canManage: boolean;
  configured: boolean;
  mfaEnabled: boolean;
  revision?: string;
  rotatedAt?: string | null;
};
export default function LiveVideoConnection({ whipUrl }: { whipUrl: string }) {
  const { t, locale } = useAdminLocale();
  const [status, setStatus] = useState<Status | null>(null),
    [error, setError] = useState("");
  const [notice, setNotice] = useState(""),
    [key, setKey] = useState<string | null>(null);
  const [intent, setIntent] = useState<"reveal" | "rotate" | null>(null);
  const [password, setPassword] = useState(""),
    [code, setCode] = useState("");
  const [confirmed, setConfirmed] = useState(false),
    [busy, setBusy] = useState(false);
  const keyField = useRef<HTMLInputElement>(null);
  const serverField = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null),
    pending = useRef<AbortController | null>(null);
  const generation = useRef(0),
    requestId = useRef("");
  const server = typeof window === "undefined" ? whipUrl : window.location.origin + whipUrl;
  function clearSensitive() {
    generation.current++;
    setNotice("");
    pending.current?.abort();
    setKey(null);
    setPassword("");
    setCode("");
    setIntent(null);
    setBusy(false);
  }
  async function refresh(signal?: AbortSignal) {
    try {
      const result = await adminApi.get("/live/video/key", { signal });
      if (!signal?.aborted) {
        setStatus(result.data.data);
        setError("");
      }
    } catch {
      if (!signal?.aborted)
        setError(t("La connexion vidéo n’a pas pu être vérifiée. Actualisez avant de continuer."));
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    void Promise.resolve().then(() => refresh(controller.signal));
    const clear = () => clearSensitive();
    const visibility = () => {
      if (document.hidden) clearSensitive();
    };
    window.addEventListener("imad:session-expired", clear);
    window.addEventListener("pagehide", clear);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      // This is a request generation counter, not a DOM ref.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      generation.current++;
      controller.abort();
      pending.current?.abort();
      window.removeEventListener("imad:session-expired", clear);
      window.removeEventListener("pagehide", clear);
      document.removeEventListener("visibilitychange", visibility);
    };
    // The panel is remounted when the administrator's section changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!key) return;
    const timer = setTimeout(clearSensitive, 60000);
    return () => clearTimeout(timer);
  }, [key]);
  useEffect(() => {
    if (intent) dialog.current?.showModal();
    else dialog.current?.close();
  }, [intent]);
  function begin(action: "reveal" | "rotate") {
    setKey(null);
    setPassword("");
    setCode("");
    setConfirmed(false);
    setNotice("");
    requestId.current = crypto.randomUUID();
    setIntent(action);
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy || !intent || !status?.revision || error) return;
    const action = intent,
      identity = generation.current;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setNotice("");
    try {
      const result = await adminApi.post(
        `/live/video/key/${action}`,
        {
          currentPassword: password,
          ...(code ? { code } : {}),
          expectedRevision: status.revision,
          ...(action === "rotate" ? { operationId: requestId.current, confirm: confirmed } : {}),
        },
        { signal: controller.signal, timeout: 45000 },
      );
      if (controller.signal.aborted || identity !== generation.current) return;
      if (action === "reveal") {
        setKey(result.data.data.token);
        setNotice(t("Clé visible pendant 60 secondes. Copiez-la uniquement dans OBS ou FFmpeg."));
      } else {
        setStatus({ ...status, ...result.data.data });
        setKey(null);
        setNotice(
          t(
            "Nouvelle clé créée. L’ancienne est désactivée. Affichez la nouvelle clé pour reconnecter OBS.",
          ),
        );
      }
      setIntent(null);
    } catch (failure) {
      if (controller.signal.aborted || identity !== generation.current) return;
      setNotice(
        isAxiosError(failure) && typeof failure.response?.data?.error === "string"
          ? failure.response.data.error
          : t("Résultat incertain. Actualisez la connexion avant de réessayer."),
      );
      if (
        !isAxiosError(failure) ||
        !failure.response ||
        failure.response.status >= 500 ||
        failure.response.status === 409
      ) {
        setError(t("La connexion vidéo n’a pas pu être vérifiée. Actualisez avant de continuer."));
        setIntent(null);
      }
    } finally {
      if (identity === generation.current) {
        setPassword("");
        setCode("");
        setBusy(false);
      }
    }
  }
  async function copy(field: HTMLInputElement | null) {
    if (!field || !field.value || field.disabled) return;
    const identity = generation.current;
    try {
      await navigator.clipboard.writeText(field.value);
      if (identity === generation.current) setNotice(t("Copié dans le presse-papiers."));
    } catch {
      if (identity !== generation.current || !field.isConnected || field.disabled) return;
      field.focus();
      field.select();
      setNotice(t("Texte sélectionné. Utilisez Copier, Ctrl+C ou ⌘C."));
    }
  }
  return (
    <section
      className="admin-panel admin-live-connection"
      aria-label={t("Connexion OBS et clé de diffusion")}
    >
      <div className="admin-panel-heading">
        <div>
          <span className="admin-live-kicker">
            <Video size={15} />
            {t("Votre studio vidéo")}
          </span>
          <h2>{t("Connexion OBS et clé de diffusion")}</h2>
          <p className="admin-live-help">{t("Vidéo verticale 9:16 · WHIP · H.264 et Opus")}</p>
        </div>
        <span className="admin-tag">
          <ShieldCheck size={15} />
          {t("Clé privée")}
        </span>
      </div>
      <div className="admin-live-connection-grid">
        <div className="admin-live-connection-step">
          <span className="admin-live-step-number">01</span>
          <h3>{t("Adresse du serveur")}</h3>
          <p>{t("Dans OBS, choisissez le service WHIP.")}</p>
          <label>
            {t("Adresse du serveur OBS (WHIP)")}
            <input ref={serverField} readOnly dir="ltr" value={server} />
          </label>
          <button
            type="button"
            className="admin-button"
            onClick={() => void copy(serverField.current)}
          >
            <Copy size={16} />
            {t("Copier l’adresse")}
          </button>
        </div>
        <div className="admin-live-connection-step">
          <span className="admin-live-step-number">02</span>
          <h3>{t("Clé de diffusion")}</h3>
          <p>
            {t(
              "À coller dans le champ Jeton Bearer d’OBS. Ne la partagez pas avec les spectateurs.",
            )}
          </p>
          <label>
            {t("Clé privée OBS")}
            <input
              readOnly
              dir="ltr"
              autoComplete="off"
              spellCheck={false}
              ref={keyField}
              disabled={!key}
              placeholder="••••••••••••••••••••••••"
              value={key ?? ""}
            />
          </label>
          <div className="admin-live-actions">
            {key ? (
              <>
                <button
                  type="button"
                  className="admin-button admin-button-primary"
                  onClick={() => void copy(keyField.current)}
                >
                  <Copy size={16} />
                  {t("Copier la clé")}
                </button>
                <button type="button" className="admin-button" onClick={clearSensitive}>
                  <EyeOff size={16} />
                  {t("Masquer")}
                </button>
              </>
            ) : (
              <button
                type="button"
                className="admin-button admin-button-primary"
                disabled={!status?.configured || !status.canManage || !!error || busy}
                onClick={() => begin("reveal")}
              >
                <Eye size={16} />
                {t("Afficher la clé")}
              </button>
            )}
            <button
              type="button"
              className="admin-button admin-live-rotate"
              disabled={!status?.configured || !status.canManage || !!error || busy}
              onClick={() => begin("rotate")}
            >
              <RefreshCw size={16} />
              {t("Régénérer la clé")}
            </button>
          </div>
          {!key && status?.configured && status.canManage && !error && (
            <p className="admin-live-help">
              {t("Affichez la clé pour la copier. La régénération déconnecte OBS.")}
            </p>
          )}
          {status?.rotatedAt && (
            <p className="admin-live-help">
              {t("Dernière régénération")} :{" "}
              {new Date(status.rotatedAt).toLocaleString(locale === "ar" ? "ar-MA" : "fr-MA", {
                timeZone: "Africa/Casablanca",
              })}
            </p>
          )}
          {status && !status.canManage && (
            <p>{t("Seul l’administrateur peut afficher ou régénérer cette clé.")}</p>
          )}
          {status?.canManage && !status.configured && (
            <p>{t("La gestion des clés doit être activée par l’installateur.")}</p>
          )}
        </div>
      </div>
      {error && (
        <p className="admin-alert" role="alert">
          {error}{" "}
          <button
            type="button"
            className="admin-button"
            onClick={() => {
              setKey(null);
              void refresh();
            }}
          >
            {t("Actualiser la connexion")}
          </button>
        </p>
      )}
      {notice && (
        <p role="status" className="admin-live-key-notice">
          {notice}
        </p>
      )}
      <dialog
        ref={dialog}
        className="admin-live-key-dialog"
        aria-labelledby="live-key-dialog-title"
        onCancel={(event) => {
          event.preventDefault();
          if (!busy) setIntent(null);
        }}
      >
        <form onSubmit={submit}>
          <KeyRound size={26} />
          <h2 id="live-key-dialog-title">
            {t(intent === "rotate" ? "Régénérer la clé de diffusion" : "Afficher la clé privée")}
          </h2>
          <p>
            {t(
              intent === "rotate"
                ? "L’ancienne clé cessera de fonctionner immédiatement. Le direct vidéo sera interrompu et OBS devra utiliser la nouvelle clé."
                : "Confirmez votre identité. La clé sera affichée temporairement et cette consultation sera journalisée.",
            )}
          </p>
          <label>
            {t("Mot de passe actuel")}
            <input
              type="password"
              autoComplete="current-password"
              required
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={busy}
            />
          </label>
          {status?.mfaEnabled && (
            <label>
              {t("Code Authenticator ou code de secours")}
              <input
                autoComplete="one-time-code"
                dir="ltr"
                required
                maxLength={80}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                disabled={busy}
              />
            </label>
          )}
          {intent === "rotate" && (
            <label className="admin-live-key-confirm">
              <input
                type="checkbox"
                required
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                disabled={busy}
              />
              {t("Je comprends qu’OBS sera déconnecté et que l’ancienne clé sera invalidée.")}
            </label>
          )}
          <div className="admin-live-actions">
            <button
              type="submit"
              className="admin-button admin-button-primary"
              disabled={busy || !!error}
            >
              {t(
                busy
                  ? "Vérification…"
                  : intent === "rotate"
                    ? "Confirmer la régénération"
                    : "Vérifier et afficher",
              )}
            </button>
            <button
              type="button"
              className="admin-button"
              disabled={busy}
              onClick={() => setIntent(null)}
            >
              {t("Annuler")}
            </button>
          </div>
          {notice && <p role="status">{notice}</p>}
        </form>
      </dialog>
    </section>
  );
}
