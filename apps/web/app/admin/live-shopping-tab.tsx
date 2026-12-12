"use client";
import { useEffect, useRef, useState } from "react";
import { isAxiosError } from "axios";
import { ArrowDown, ArrowUp, Copy, ExternalLink, Eye, Play, Radio, Square, X } from "lucide-react";
import { getAdminCataloguePage, type Product } from "@/lib/api";
import { ProductPhoto } from "@/components/store/ProductPhoto";
import {
  actLive,
  createLive,
  readLives,
  readLiveVideoConfiguration,
  type LiveVideoConfiguration,
  type LiveAdmin,
  type LiveDefinition,
} from "@/lib/live-shopping";
import { formatStoreAmount } from "@/lib/store-money";
import { useAdminLocale } from "./admin-locale";
import "./live-shopping.css";
import LiveVideoConnection from "./live-video-connection";

const blank = (): LiveDefinition => ({
  title: "",
  productIds: [],
  videoId: "",
  videoProvider: "YOUTUBE",
  scheduledAt: null,
});
export default function LiveShoppingTab() {
  const { t, locale } = useAdminLocale();
  const [sessions, setSessions] = useState<LiveAdmin[]>([]),
    [failed, setFailed] = useState(false),
    [loaded, setLoaded] = useState(false);
  const [videoConfig, setVideoConfig] = useState<LiveVideoConfiguration | null>(null);
  const [videoConfigError, setVideoConfigError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    readLiveVideoConfiguration(controller.signal)
      .then((config) => {
        if (!controller.signal.aborted) {
          setVideoConfig(config);
          setVideoConfigError(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setVideoConfigError(true);
      });
    return () => controller.abort();
  }, []);
  const [form, setForm] = useState(blank),
    [editing, setEditing] = useState<{ id: string; revision: number } | null>(null);
  const [search, setSearch] = useState(""),
    [products, setProducts] = useState<Product[]>([]),
    [catalogueError, setCatalogueError] = useState(false);
  const [cataloguePage, setCataloguePage] = useState(1);
  const [cataloguePagination, setCataloguePagination] = useState({ total: 0, pages: 1 });
  const [catalogueLoading, setCatalogueLoading] = useState(true);
  const [known, setKnown] = useState<Record<string, Product>>({});
  const lock = useRef(false);
  const [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  async function refresh(signal?: AbortSignal) {
    const rows = await readLives(signal);
    setSessions(rows);
    setLoaded(true);
    setFailed(false);
  }
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function update() {
      try {
        await refresh(controller.signal);
      } catch {
        if (!controller.signal.aborted) {
          setFailed(true);
          setLoaded(true);
        }
      }
      if (!controller.signal.aborted) timer = setTimeout(update, 3000);
    }
    void update();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setCatalogueLoading(true);
      getAdminCataloguePage(
        { search, publication: "ACTIVE", stock: "ALL", sort: "recent", page: cataloguePage },
        controller.signal,
      )
        .then((result) => {
          if (controller.signal.aborted) return;
          setKnown((previous) => ({
            ...previous,
            ...Object.fromEntries(result.data.map((p) => [p.id, p])),
          }));
          setProducts(result.data);
          setCataloguePage(result.page);
          setCataloguePagination({ total: result.total, pages: result.totalPages });
          setCatalogueError(false);
          setCatalogueLoading(false);
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setCatalogueError(true);
            setCatalogueLoading(false);
          }
        });
    }, 250);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [search, cataloguePage]);
  async function mutate(run: () => Promise<unknown>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setNotice("");
    try {
      await run();
      await refresh();
    } catch (error) {
      setNotice(
        isAxiosError(error) && typeof error.response?.data?.error === "string"
          ? error.response.data.error
          : t("Action non confirmée. Actualisez avant de réessayer."),
      );
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  function reorder(index: number, offset: number) {
    setForm((f) => {
      const ids = [...f.productIds];
      [ids[index], ids[index + offset]] = [ids[index + offset], ids[index]];
      return { ...f, productIds: ids };
    });
  }
  const action = (session: LiveAdmin, value: string, productId?: string) =>
    mutate(() => actLive(session.id, value, session.revision, undefined, productId));
  const name = (id: string) =>
    known[id]?.nameFr ||
    sessions.flatMap((s) => s.productLabels).find((p) => p.id === id)?.nameFr ||
    id;
  const details = (id: string) => {
    const label = sessions.flatMap((s) => s.productLabels).find((p) => p.id === id);
    return {
      name: name(id),
      image: known[id]?.images[0] ?? label?.image,
      reference: known[id]?.reference ?? label?.reference,
      price: known[id]?.price ?? label?.price,
    };
  };
  const currentLive = sessions.find((s) => s.status === "LIVE");
  const inProgress = !!currentLive;
  const viewers = currentLive?.videoViewers;
  const orderedSessions = [...sessions].sort(
    (a, b) => Number(b.status === "LIVE") - Number(a.status === "LIVE"),
  );
  const regie = !loaded ? (
    <p role="status">{t("Chargement…")}</p>
  ) : !sessions.length ? (
    <p className="admin-empty">{t("Aucun live préparé. Ajoutez des produits pour commencer.")}</p>
  ) : (
    <section className="admin-panel">
      <h2>{t("Régie et historique des 50 derniers lives")}</h2>
      {orderedSessions.map((session) => (
        <article key={session.id} className="admin-live-session">
          <div className="admin-panel-heading">
            <div>
              <span className="admin-tag">
                {t(
                  {
                    DRAFT: "Brouillon",
                    SCHEDULED: "Programmé",
                    LIVE: "En direct",
                    ENDED: "Terminé",
                  }[session.status],
                )}
              </span>
              <h3>{session.title}</h3>
            </div>
            <a
              href={`/live?session=${session.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="admin-button"
            >
              {t("Ouvrir")}
              <ExternalLink size={16} />
            </a>
          </div>
          <div className="admin-live-actions">
            <button
              className="admin-button"
              onClick={() =>
                void navigator.clipboard
                  .writeText(`${location.origin}/live?session=${session.id}`)
                  .then(() => setNotice(t("Lien copié.")))
                  .catch(() =>
                    setNotice(t("Copie impossible. Ouvrez le live et copiez son adresse.")),
                  )
              }
            >
              <Copy size={16} />
              {t("Copier le lien")}
            </button>
            {["DRAFT", "SCHEDULED"].includes(session.status) && (
              <>
                <button
                  className="admin-button"
                  disabled={busy || failed}
                  onClick={() => {
                    setEditing({ id: session.id, revision: session.revision });
                    setForm({
                      title: session.title,
                      productIds: session.productIds,
                      videoId: session.videoId || "",
                      videoProvider: session.videoProvider || "YOUTUBE",
                      scheduledAt: session.scheduledAt,
                    });
                  }}
                >
                  {t("Modifier")}
                </button>
                <button
                  className="admin-button primary"
                  disabled={busy || failed}
                  onClick={() => {
                    if (
                      confirm(
                        t(
                          "Démarrer ce live ? Il sera visible sur la boutique, même si la vidéo n’est pas connectée.",
                        ),
                      )
                    )
                      void action(session, "START");
                  }}
                >
                  <Play size={16} />
                  {t("Démarrer")}
                </button>
              </>
            )}
            {session.status === "LIVE" && (
              <>
                <button
                  className="admin-button"
                  disabled={busy || failed || session.currentIndex === 0}
                  onClick={() => void action(session, "PREVIOUS")}
                >
                  {t("Précédent")}
                </button>
                <strong>
                  {session.currentIndex + 1}/{session.productIds.length} ·{" "}
                  {name(session.productIds[session.currentIndex])}
                </strong>
                <button
                  className="admin-button primary"
                  disabled={busy || failed || session.currentIndex >= session.productIds.length - 1}
                  onClick={() => void action(session, "NEXT")}
                >
                  {t("Suivant")}
                </button>
                <button
                  className="admin-button danger"
                  disabled={busy || failed}
                  onClick={() => {
                    if (
                      confirm(
                        t(
                          "Terminer le live ? Les commandes déjà commencées pourront être finalisées jusqu’à expiration de leur sélection.",
                        ),
                      )
                    )
                      void action(session, "END");
                  }}
                >
                  <Square size={16} />
                  {t("Terminer")}
                </button>
              </>
            )}
          </div>
          {session.status === "LIVE" && (
            <section className="admin-live-onair">
              <h4>{t("Playlist du live")}</h4>
              <p className="admin-live-help">
                {t("Cliquez sur un produit pour le présenter aux spectateurs.")}
              </p>
              <ol className="admin-live-regie-playlist" aria-label={t("Playlist du live")}>
                {session.productIds.map((id, index) => (
                  <li key={id} aria-current={index === session.currentIndex ? "true" : undefined}>
                    <button
                      type="button"
                      className="admin-button"
                      aria-pressed={index === session.currentIndex}
                      aria-label={t("Présenter {name}", { name: name(id) })}
                      disabled={busy || failed || index === session.currentIndex}
                      onClick={() => void action(session, "SELECT", id)}
                    >
                      <span className="admin-live-picker-photo">
                        <ProductPhoto
                          thumbnail
                          images={details(id).image ? [details(id).image!] : []}
                          name={name(id)}
                          sizes="60px"
                          className="object-contain"
                        />
                      </span>
                      <span>
                        <small>
                          {index + 1} · {details(id).reference}
                        </small>
                        <strong>{name(id)}</strong>
                        {details(id).price !== undefined && (
                          <span>{formatStoreAmount(details(id).price!)} MAD</span>
                        )}
                        <small>
                          {t(
                            index === session.currentIndex ? "À l’antenne" : "Présenter ce produit",
                          )}
                        </small>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          )}
          <p>
            {t("Pages actives consentantes (45 s)")} : {session.audience.optedInPages}
          </p>
          {session.stats ? (
            <dl className="admin-live-stats">
              {[
                ["Commandes enregistrées", session.stats.orders],
                ["Statut livré", session.stats.delivered],
                ["Statut annulé", session.stats.cancelled],
                ["Montant commandé (MAD)", formatStoreAmount(session.stats.orderedAmount)],
                ["Commandes marquées payées (MAD)", formatStoreAmount(session.stats.paidAmount)],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{t(String(label))}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p>
              {t(
                "La consultation des chiffres exige aussi la permission Commandes ou Statistiques.",
              )}
            </p>
          )}
          <p className="admin-live-help">
            {t(
              "Montants incluant la livraison. Le montant commandé inclut les annulations. « Payées » reflète le statut de paiement du CRM, sans déduire les remboursements partiels ni conclure qu’une commande livrée est encaissée. Aucune audience Instagram n’est estimée.",
            )}
          </p>
          <details>
            <summary>
              {t("Produits présentés")} · {session.presentations.length}
            </summary>
            <ol>
              {session.presentations.map((p) => (
                <li key={p.id}>
                  {p.productName} · {p.productReference} ·{" "}
                  {new Date(p.createdAt).toLocaleString(locale === "ar" ? "ar-MA" : "fr-MA", {
                    timeZone: "Africa/Casablanca",
                  })}
                </li>
              ))}
            </ol>
          </details>
        </article>
      ))}
    </section>
  );
  return (
    <div className="admin-live" dir={locale === "ar" ? "rtl" : "ltr"}>
      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <h2>
              <Radio size={22} aria-hidden="true" /> Live Shopping
            </h2>
            <p>{t("Présentez un produit, recevez les commandes sans interrompre la vidéo.")}</p>
          </div>
          <a className="admin-button" href="/live" target="_blank" rel="noopener noreferrer">
            <ExternalLink size={16} />
            {t("Voir la page live")}
          </a>
        </div>
        {currentLive?.videoProvider === "MEDIAMTX" && (
          <div className="admin-live-viewers">
            <Eye size={22} aria-hidden="true" />
            <div>
              <strong>{t("Lectures en direct")}</strong>
              <small>{t("Un même spectateur peut ouvrir plusieurs lecteurs.")}</small>
              {currentLive.adaptive && (
                <small>
                  {t(
                    "HLS et WebRTC · Les aperçus sont inclus. Le public peut voir la vidéo avec quelques secondes de retard.",
                  )}
                </small>
              )}
              {currentLive.adaptive &&
                videoConfig?.playerUrl &&
                /^\/media-live\/webrtc\/[a-z0-9][a-z0-9-]{2,63}$/.test(videoConfig.playerUrl) && (
                  <a target="_blank" rel="noopener noreferrer" href={videoConfig.playerUrl + "/"}>
                    {t("Contrôle WebRTC")}
                  </a>
                )}
            </div>
            <bdi dir="ltr">
              {!failed &&
              typeof viewers === "number" &&
              Number.isSafeInteger(viewers) &&
              viewers >= 0
                ? viewers
                : "—"}
            </bdi>
          </div>
        )}
        <p className="admin-live-help">
          {t(
            "Le produit s’actualise en quelques secondes chez les spectateurs. Une commande déjà commencée conserve son produit pendant 20 minutes. Les prix et le stock sont revérifiés à la confirmation.",
          )}
        </p>
        <details>
          <summary>{t("Comment connecter la vidéo ?")}</summary>
          <p>
            {t(
              "Choisissez YouTube ou le serveur MediaMTX de la boutique. Pour MediaMTX, connectez OBS avec l’adresse WHIP et votre clé privée. Le direct vidéo et le démarrage des produits sont deux actions distinctes.",
            )}
          </p>
          <p>
            {t(
              "Pour YouTube, renseignez son identifiant public de 11 caractères. La vidéo se charge après le clic du visiteur. Un live lancé uniquement dans l’application Instagram n’est pas automatiquement repris sur le site. Pour diffuser sur les deux plateformes, un dispositif de diffusion compatible doit être configuré et testé séparément.",
            )}
          </p>
          <p>
            {t(
              "Ne collez jamais une clé de diffusion, un jeton Meta ou du code iframe. Sans vidéo configurée, la page indique que le lecteur n’est pas connecté.",
            )}
          </p>
        </details>
      </section>
      {videoConfig?.mediamtxAvailable && videoConfig.whipUrl && (
        <LiveVideoConnection whipUrl={videoConfig.whipUrl} />
      )}
      {failed && (
        <p role="alert" className="admin-alert">
          {t(
            "La régie n’est plus à jour. Les derniers chiffres sont conservés. Les actions sont désactivées jusqu’à la prochaine lecture réussie.",
          )}
        </p>
      )}
      {notice && (
        <p role="status" className="admin-alert">
          {notice}
        </p>
      )}
      {inProgress && regie}
      <section className="admin-panel">
        <h2>{t(editing ? "Modifier le live" : "Préparer un live")}</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void mutate(async () => {
              if (editing) await actLive(editing.id, "EDIT", editing.revision, form);
              else await createLive(form);
              setForm(blank());
              setEditing(null);
            });
          }}
        >
          <fieldset disabled={busy || failed} className="admin-live-fields">
            <legend className="sr-only">{t("Préparation")}</legend>
            <label>
              {t("Titre du live")}
              <input
                required
                minLength={3}
                maxLength={120}
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              />
            </label>
            <label>
              {t("Source vidéo")}
              <select
                aria-label={t("Source vidéo")}
                value={form.videoProvider || "YOUTUBE"}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    videoProvider: e.target.value as "YOUTUBE" | "MEDIAMTX",
                    videoId: "",
                  }))
                }
              >
                <option value="YOUTUBE">YouTube</option>
                <option value="MEDIAMTX" disabled={!videoConfig?.mediamtxAvailable}>
                  {t("Serveur vidéo du magasin (MediaMTX)")}
                </option>
              </select>
            </label>
            {form.videoProvider === "MEDIAMTX" ? (
              <div>
                <p>
                  {t(
                    "Dans OBS : service WHIP, adresse et clé dans le panneau Connexion OBS ci-dessus.",
                  )}
                </p>
                {videoConfig?.mediamtxAvailable && videoConfig.whipUrl ? (
                  <p className="admin-live-help">
                    {t("Le direct vidéo et la playlist se commandent séparément.")}
                  </p>
                ) : (
                  <p role="alert">
                    {t("MediaMTX indisponible. Demandez son activation avant de créer ce live.")}
                  </p>
                )}
              </div>
            ) : (
              <label>
                {t("Identifiant vidéo YouTube (facultatif)")}
                <input
                  dir="ltr"
                  maxLength={11}
                  pattern="[a-zA-Z0-9_-]{11}"
                  placeholder="Ex. abc123XYZ_0"
                  value={form.videoId}
                  onChange={(e) => setForm((f) => ({ ...f, videoId: e.target.value }))}
                />
              </label>
            )}
            <label>
              {t("Date prévue (heure de votre appareil)")}
              <input
                type="datetime-local"
                value={
                  form.scheduledAt
                    ? new Date(
                        new Date(form.scheduledAt).getTime() -
                          new Date(form.scheduledAt).getTimezoneOffset() * 60000,
                      )
                        .toISOString()
                        .slice(0, 16)
                    : ""
                }
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    scheduledAt: e.target.value ? new Date(e.target.value).toISOString() : null,
                  }))
                }
              />
            </label>
            <label>
              {t("Chercher un produit ou une référence")}
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCataloguePage(1);
                  setCatalogueLoading(true);
                }}
              />
            </label>
          </fieldset>
          {videoConfigError && (
            <p role="status">
              {t(
                "La disponibilité du serveur vidéo n’a pas pu être vérifiée. YouTube reste disponible.",
              )}
            </p>
          )}
          <p className="admin-live-help">
            {t(
              "Choisissez les articles de votre catalogue existant. Leurs photos, références, prix et stocks sont réutilisés sans créer de copie.",
            )}
          </p>
          {catalogueLoading && <p role="status">{t("Actualisation du catalogue…")}</p>}
          {catalogueError ? (
            <p role="alert">{t("Catalogue indisponible. La sélection existante est conservée.")}</p>
          ) : (
            <div className="admin-live-picker" aria-busy={catalogueLoading}>
              {products.map((p) => (
                <button
                  type="button"
                  className="admin-button"
                  key={p.id}
                  disabled={
                    busy ||
                    catalogueLoading ||
                    !p.images.length ||
                    form.productIds.includes(p.id) ||
                    form.productIds.length >= 30
                  }
                  aria-pressed={form.productIds.includes(p.id)}
                  onClick={() => setForm((f) => ({ ...f, productIds: [...f.productIds, p.id] }))}
                >
                  <span className="admin-live-picker-photo">
                    <ProductPhoto
                      thumbnail
                      images={p.images}
                      name={p.nameFr}
                      sizes="64px"
                      className="object-contain"
                    />
                  </span>
                  <span className="admin-live-picker-info">
                    <strong>{p.nameFr}</strong>
                    <small>
                      {p.reference} · {formatStoreAmount(p.price)} MAD
                    </small>
                    <small>
                      {form.productIds.includes(p.id)
                        ? t("Sélectionné")
                        : !p.images.length
                          ? t("Photo manquante")
                          : p.variants.some((v) => v.stock > 0)
                            ? t("En stock")
                            : t("En rupture de stock")}
                    </small>
                  </span>
                </button>
              ))}
            </div>
          )}
          {!catalogueLoading && !catalogueError && !products.length && (
            <p>{t("Aucun produit publié ne correspond à cette recherche.")}</p>
          )}
          <nav
            className="admin-live-catalogue-pages"
            aria-label={t("Pages du catalogue pour le live")}
          >
            <span>
              {cataloguePagination.total} {t("produit(s) publié(s)")} · {cataloguePage}/
              {cataloguePagination.pages}
            </span>
            <button
              type="button"
              className="admin-button"
              disabled={busy || catalogueLoading || catalogueError || cataloguePage <= 1}
              onClick={() => {
                setCatalogueLoading(true);
                setCataloguePage((p) => p - 1);
              }}
            >
              {t("Page précédente")}
            </button>
            <button
              type="button"
              className="admin-button"
              disabled={
                busy ||
                catalogueLoading ||
                catalogueError ||
                cataloguePage >= cataloguePagination.pages
              }
              onClick={() => {
                setCatalogueLoading(true);
                setCataloguePage((p) => p + 1);
              }}
            >
              {t("Page suivante")}
            </button>
          </nav>
          <h3>
            {t("Ordre de présentation")} · {form.productIds.length}/30
          </h3>
          <ol className="admin-live-playlist">
            {form.productIds.map((id, i) => (
              <li key={id}>
                <span className="admin-live-playlist-item">
                  <span className="admin-live-picker-photo">
                    <ProductPhoto
                      thumbnail
                      images={details(id).image ? [details(id).image!] : []}
                      name={name(id)}
                      sizes="60px"
                      className="object-contain"
                    />
                  </span>
                  <span>
                    <strong>{name(id)}</strong>
                    <small>
                      {details(id).reference}
                      {details(id).price !== undefined
                        ? ` · ${formatStoreAmount(details(id).price!)} MAD`
                        : ""}
                    </small>
                  </span>
                </span>
                <div>
                  <button
                    type="button"
                    className="admin-button"
                    aria-label={t("Monter {name}", { name: name(id) })}
                    disabled={busy || !i}
                    onClick={() => reorder(i, -1)}
                  >
                    <ArrowUp size={16} />
                  </button>
                  <button
                    type="button"
                    className="admin-button"
                    aria-label={t("Descendre {name}", { name: name(id) })}
                    disabled={busy || i === form.productIds.length - 1}
                    onClick={() => reorder(i, 1)}
                  >
                    <ArrowDown size={16} />
                  </button>
                  <button
                    type="button"
                    className="admin-button"
                    aria-label={t("Retirer {name}", { name: name(id) })}
                    disabled={busy}
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        productIds: f.productIds.filter((value) => value !== id),
                      }))
                    }
                  >
                    <X size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ol>
          <div className="admin-live-actions">
            <button
              className="admin-button primary"
              disabled={busy || failed || !form.productIds.length}
            >
              {t(editing ? "Enregistrer les modifications" : "Créer le live")}
            </button>
            {editing && (
              <button
                type="button"
                className="admin-button"
                disabled={busy}
                onClick={() => {
                  setEditing(null);
                  setForm(blank());
                }}
              >
                {t("Annuler la modification")}
              </button>
            )}
          </div>
        </form>
      </section>
      {!inProgress && regie}
    </div>
  );
}
