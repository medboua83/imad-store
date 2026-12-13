"use client";
import { useEffect, useRef, useState } from "react";
import { isAxiosError } from "axios";
import {
  ArrowDown,
  ArrowUp,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  History,
  ListVideo,
  Pencil,
  Plus,
  ShoppingBag,
  Signal,
  Video,
  Copy,
  ExternalLink,
  Eye,
  Play,
  Radio,
  Square,
  X,
} from "lucide-react";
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
  const [view, setView] = useState<"studio" | "prepare" | "obs" | "history">("studio");
  const navigation = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState("");
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(""), 2600);
    return () => clearTimeout(timer);
  }, [copied]);
  const currentLive = sessions.find((s) => s.status === "LIVE");
  const planned = sessions.filter((s) => s.status === "DRAFT" || s.status === "SCHEDULED");
  const history = sessions.filter((s) => s.status === "ENDED");

  const viewers = currentLive?.videoViewers;
  const onAir = currentLive && details(currentLive.productIds[currentLive.currentIndex]);
  const connected = failed ? null : currentLive?.videoSignal;
  const pendingForm = !!(
    form.title ||
    form.productIds.length ||
    form.videoId ||
    form.scheduledAt ||
    editing
  );
  function changeView(next: typeof view) {
    setView(next);
    setNotice("");
    navigation.current?.scrollIntoView({ block: "nearest" });
  }
  function share(session: LiveAdmin) {
    return (
      <div className="studio-share">
        <button
          className="admin-button"
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(location.origin + "/live?session=" + session.id);
              setCopied(session.id);
            } catch {
              setNotice(t("Copie impossible. Ouvrez le live et copiez son adresse."));
            }
          }}
        >
          {copied === session.id ? <Check size={16} /> : <Copy size={16} />}
          <span aria-live="polite">
            {t(copied === session.id ? "Lien copié." : "Copier le lien")}
          </span>
        </button>
        <a
          href={"/live?session=" + session.id}
          target="_blank"
          rel="noopener noreferrer"
          className="admin-button"
        >
          <ExternalLink size={16} />
          {t("Ouvrir")}
        </a>
      </div>
    );
  }
  function date(value: string | null) {
    return (
      value &&
      new Date(value).toLocaleString(locale === "ar" ? "ar-MA" : "fr-MA", {
        timeZone: "Africa/Casablanca",
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    );
  }
  function results(session: LiveAdmin) {
    const stats = session.stats;
    return (
      <section className="studio-results admin-panel">
        <div className="studio-row">
          <h3>
            <ChartNoAxesCombined size={19} />
            {t("Résultats du live")}
          </h3>
          {session.status === "LIVE" && (
            <span>
              {t("Pages actives consentantes (45 s)")} ·{" "}
              {failed ? "—" : session.audience.optedInPages}
            </span>
          )}
        </div>
        {stats ? (
          <dl className="admin-live-stats">
            {[
              ["Commandes enregistrées", stats.orders],
              ["Statut livré", stats.delivered],
              ["Statut annulé", stats.cancelled],
              ["Montant commandé (MAD)", formatStoreAmount(stats.orderedAmount)],
              ["Commandes marquées payées (MAD)", formatStoreAmount(stats.paidAmount)],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{t(String(label))}</dt>
                <dd dir="ltr">{value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="admin-live-help">
            {t("La consultation des chiffres exige aussi la permission Commandes ou Statistiques.")}
          </p>
        )}
        <div className="studio-more">
          <details>
            <summary>
              {t("Produits présentés")} · {session.presentations.length}
            </summary>
            <ol>
              {session.presentations.map((p) => (
                <li key={p.id}>
                  {p.productName} · {p.productReference} · {date(p.createdAt)}
                </li>
              ))}
            </ol>
          </details>
          <details>
            <summary>{t("Comprendre les chiffres")}</summary>
            {session.videoProvider === "MEDIAMTX" && (
              <p>
                {t("Un même spectateur peut ouvrir plusieurs lecteurs.")}{" "}
                {session.adaptive &&
                  t(
                    "HLS et WebRTC · Les aperçus sont inclus. Le public peut voir la vidéo avec quelques secondes de retard.",
                  )}
              </p>
            )}
            <p>
              {t(
                "Montants incluant la livraison. Le montant commandé inclut les annulations. « Payées » reflète le statut de paiement du CRM, sans déduire les remboursements partiels ni conclure qu’une commande livrée est encaissée. Aucune audience Instagram n’est estimée.",
              )}
            </p>
          </details>
        </div>
      </section>
    );
  }
  const studio = currentLive && onAir && (
    <article className="admin-live-session">
      <header className="studio-strip">
        <div>
          <div className="studio-source">
            <strong>
              <Radio size={16} />
              {t("En direct")}
            </strong>
            {currentLive.videoProvider === "MEDIAMTX" ? (
              <>
                <span className="studio-signal" data-signal={connected ?? "unknown"}>
                  <Signal size={16} />
                  {t(
                    connected == null
                      ? "Signal inconnu"
                      : connected
                        ? "Signal OBS reçu"
                        : "En attente du signal OBS",
                  )}
                </span>
                {currentLive.adaptive &&
                  videoConfig?.playerUrl &&
                  /^\/media-live\/webrtc\/[a-z0-9][a-z0-9-]{2,63}$/.test(videoConfig.playerUrl) && (
                    <a target="_blank" rel="noopener noreferrer" href={videoConfig.playerUrl + "/"}>
                      {t("Contrôle WebRTC")} <ExternalLink size={13} />
                    </a>
                  )}
              </>
            ) : (
              <span>{currentLive.videoId ? "YouTube" : t("Sans vidéo")}</span>
            )}
          </div>
          <h2 dir="auto">{currentLive.title}</h2>
        </div>
        {currentLive.videoProvider === "MEDIAMTX" && (
          <div className="admin-live-viewers">
            <Eye size={19} />
            <bdi dir="ltr">
              {!failed &&
              typeof viewers === "number" &&
              Number.isSafeInteger(viewers) &&
              viewers >= 0
                ? viewers
                : "—"}
            </bdi>
            <span>{t("Lectures en direct")}</span>
          </div>
        )}
        <button
          className="admin-button studio-end"
          disabled={busy || failed}
          onClick={() => {
            if (
              confirm(
                t(
                  "Terminer le live ? Les commandes déjà commencées pourront être finalisées jusqu’à expiration de leur sélection.",
                ),
              )
            )
              void action(currentLive, "END");
          }}
        >
          <Square size={14} fill="currentColor" />
          {t("Terminer")}
        </button>
      </header>
      <div className="studio-stage">
        <section className="studio-focus admin-panel">
          <div className="studio-row">
            <h3>
              <ShoppingBag size={18} />
              {t("Produit à l’antenne")}
            </h3>
            <span dir="ltr">
              {currentLive.currentIndex + 1} / {currentLive.productIds.length}
            </span>
          </div>
          <div className="studio-hero">
            <div className="studio-photo">
              <ProductPhoto
                images={onAir.image ? [onAir.image] : []}
                name={onAir.name}
                sizes="200px"
                className="object-contain"
              />
            </div>
            <div aria-live="polite" aria-atomic="true">
              <small dir="ltr">{onAir.reference}</small>
              <h4 dir="auto">{onAir.name}</h4>
              {onAir.price !== undefined && (
                <strong dir="ltr">
                  {formatStoreAmount(onAir.price)} <small>MAD</small>
                </strong>
              )}
            </div>
          </div>
          <div className="studio-move">
            <button
              className="admin-button"
              disabled={busy || failed || currentLive.currentIndex === 0}
              onClick={() => void action(currentLive, "PREVIOUS")}
            >
              <ArrowLeft size={17} />
              {t("Précédent")}
            </button>
            <button
              className="admin-button primary"
              disabled={
                busy || failed || currentLive.currentIndex >= currentLive.productIds.length - 1
              }
              onClick={() => void action(currentLive, "NEXT")}
            >
              {t("Suivant")}
              <ArrowRight size={17} />
            </button>
          </div>
        </section>
        <section className="admin-live-onair admin-panel">
          <div className="studio-row">
            <h3>
              <ListVideo size={20} />
              {t("Playlist du live")}
            </h3>
            <span>{currentLive.productIds.length}</span>
          </div>
          <p className="admin-live-help">
            {t("Cliquez sur un produit pour le présenter aux spectateurs.")}
          </p>
          <ol className="admin-live-regie-playlist" aria-label={t("Playlist du live")}>
            {currentLive.productIds.map((id, index) => {
              const item = details(id),
                active = index === currentLive.currentIndex;
              return (
                <li key={id} aria-current={active ? "true" : undefined}>
                  <button
                    type="button"
                    className="admin-button"
                    aria-pressed={active}
                    aria-label={t("Présenter {name}", { name: item.name })}
                    disabled={busy || failed || active}
                    onClick={() => void action(currentLive, "SELECT", id)}
                  >
                    <small>{String(index + 1).padStart(2, "0")}</small>
                    <span className="admin-live-picker-photo">
                      <ProductPhoto
                        thumbnail
                        images={item.image ? [item.image] : []}
                        name={item.name}
                        sizes="52px"
                        className="object-contain"
                      />
                    </span>
                    <span>
                      <strong dir="auto">{item.name}</strong>
                      <small dir="ltr">
                        {item.reference}
                        {item.price !== undefined && <> · {formatStoreAmount(item.price)} MAD</>}
                      </small>
                    </span>
                    <span className="studio-play">
                      {active ? (
                        <>
                          <Radio size={16} />
                          {t("À l’antenne")}
                        </>
                      ) : (
                        <Play size={16} />
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
      {results(currentLive)}
    </article>
  );
  const programme = (
    <section className="admin-panel studio-programme">
      <div className="studio-row">
        <h2>
          <CalendarDays size={20} />
          {t("Lives à venir")}
        </h2>
        <button
          type="button"
          className="admin-button primary"
          onClick={() => changeView("prepare")}
        >
          <Plus size={17} />
          {t(pendingForm ? "Reprendre la préparation" : "Préparer un live")}
        </button>
      </div>
      {!planned.length && (
        <p className="admin-live-help">
          {t("Aucun live préparé. Ajoutez des produits pour commencer.")}
        </p>
      )}
      {planned.map((session) => (
        <article className="studio-upcoming" key={session.id}>
          <div>
            <small>
              {t(session.status === "DRAFT" ? "Brouillon" : "Programmé")} ·{" "}
              {session.videoProvider === "MEDIAMTX" ? "OBS" : "YouTube"} {date(session.scheduledAt)}
            </small>
            <h3 dir="auto">{session.title}</h3>
          </div>
          {share(session)}
          <div className="studio-share">
            <button
              className="admin-button"
              disabled={busy || failed}
              onClick={() => {
                if (editing?.id !== session.id) {
                  if (pendingForm && !confirm(t("Remplacer la préparation en cours ?"))) return;
                  setEditing({ id: session.id, revision: session.revision });
                  setForm({
                    title: session.title,
                    productIds: session.productIds,
                    videoId: session.videoId || "",
                    videoProvider: session.videoProvider || "YOUTUBE",
                    scheduledAt: session.scheduledAt,
                  });
                }
                changeView("prepare");
              }}
            >
              <Pencil size={15} />
              {t("Modifier")}
            </button>
            <button
              className="admin-button primary"
              disabled={busy || failed || !!currentLive}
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
          </div>
        </article>
      ))}
    </section>
  );

  return (
    <div className="admin-live" dir={locale === "ar" ? "rtl" : "ltr"}>
      <div className="studio-tools">
        <nav ref={navigation} aria-label={t("Navigation du live")}>
          {(
            [
              ["studio", "Régie", Radio],
              ["prepare", "Préparer", Plus],
              ["obs", "Connexion OBS", Video],
              ["history", "Historique", History],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              type="button"
              key={key}
              aria-pressed={view === key}
              onClick={() => changeView(key)}
            >
              <Icon size={17} />
              {t(label)}
              {key === "studio" && currentLive && <i aria-label={t("En direct")} />}
            </button>
          ))}
        </nav>
        {currentLive ? (
          share(currentLive)
        ) : (
          <a className="admin-button" href="/live" target="_blank" rel="noopener noreferrer">
            <ExternalLink size={16} />
            {t("Voir la page live")}
          </a>
        )}
      </div>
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
      {view === "studio" && (
        <>
          {!loaded ? (
            <p role="status">{t("Chargement…")}</p>
          ) : (
            <>
              {studio}
              {!currentLive && !failed && (
                <div className="studio-strip studio-off">
                  <div>
                    <div className="studio-source">
                      <Radio size={18} />
                      {t("Hors antenne")}
                    </div>
                    <h2>
                      {t(
                        planned.length
                          ? "Choisissez le live à démarrer"
                          : "Préparez votre prochain live",
                      )}
                    </h2>
                  </div>
                  <p>
                    {t(
                      "Choisissez les produits, connectez la vidéo puis démarrez depuis la régie.",
                    )}
                  </p>
                </div>
              )}
              {(!currentLive || planned.length > 0) && programme}
            </>
          )}
        </>
      )}
      {view === "history" && (
        <section className="studio-history admin-panel">
          <div className="studio-row">
            <h2>
              <History size={19} />
              {t("Lives terminés")}
            </h2>
            <span>{t("Sur les 50 derniers lives")}</span>
          </div>
          {!loaded ? (
            <p role="status">{t("Chargement…")}</p>
          ) : (
            !history.length &&
            !failed && <p className="admin-live-help">{t("Aucun live terminé.")}</p>
          )}
          {history.map((session) => (
            <details key={session.id}>
              <summary>
                <strong>{session.title}</strong> · {date(session.endedAt || session.startedAt)}
              </summary>
              {share(session)}
              {results(session)}
            </details>
          ))}
        </section>
      )}
      {view === "obs" && (
        <>
          {videoConfig?.mediamtxAvailable && videoConfig.whipUrl ? (
            <LiveVideoConnection whipUrl={videoConfig.whipUrl} />
          ) : (
            <p role="status">
              {t(
                videoConfigError
                  ? "La disponibilité du serveur vidéo n’a pas pu être vérifiée. YouTube reste disponible."
                  : videoConfig
                    ? "MediaMTX indisponible. Demandez son activation avant de créer ce live."
                    : "Chargement…",
              )}
            </p>
          )}
        </>
      )}
      {view === "prepare" && (
        <section className="admin-panel studio-prepare">
          <h2>{t(editing ? "Modifier le live" : "Préparer un live")}</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void mutate(async () => {
                if (editing) await actLive(editing.id, "EDIT", editing.revision, form);
                else await createLive(form);
                setForm(blank());
                changeView("studio");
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
                      "Dans OBS, choisissez WHIP. Retrouvez l’adresse et la clé dans Connexion OBS.",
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
            </fieldset>
            <div className="studio-builder">
              <div>
                <h3>
                  <ShoppingBag size={18} />
                  {t("Catalogue")}
                </h3>
                <label className="studio-search">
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
                  <p role="alert">
                    {t("Catalogue indisponible. La sélection existante est conservée.")}
                  </p>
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
                        onClick={() =>
                          setForm((f) => ({ ...f, productIds: [...f.productIds, p.id] }))
                        }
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
                          <small dir="ltr">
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
                {cataloguePagination.pages > 1 && (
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
                )}
              </div>
              <div className="studio-selection">
                <h3>
                  <ListVideo size={20} />
                  {t("Ordre de présentation")} · {form.productIds.length}/30
                </h3>
                {!form.productIds.length && (
                  <p className="studio-blank">
                    {t("Sélectionnez un produit du catalogue pour commencer votre playlist.")}
                  </p>
                )}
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
                          <small dir="ltr">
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
                        changeView("studio");
                      }}
                    >
                      {t("Annuler la modification")}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </form>
        </section>
      )}
      <details className="studio-tips">
        <summary>{t("Comment connecter la vidéo ?")}</summary>
        <p className="admin-live-help">
          {t(
            "Le produit s’actualise en quelques secondes chez les spectateurs. Une commande déjà commencée conserve son produit pendant 20 minutes. Les prix et le stock sont revérifiés à la confirmation.",
          )}
        </p>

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
    </div>
  );
}
