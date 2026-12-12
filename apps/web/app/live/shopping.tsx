"use client";
import AdaptiveVideo from "./adaptive";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { isAxiosError } from "axios";
import {
  Eye,
  Volume2,
  ShieldCheck,
  Scan,
  Radio,
  Play,
  ShoppingBag,
  RefreshCw,
  Maximize2,
  Minimize2,
  ArrowRight,
  ArrowUpLeft,
  Check,
} from "lucide-react";
import { BrandName } from "@/components/BrandingProvider";
import { ProductPhoto } from "@/components/store/ProductPhoto";
import { formatStoreAmount } from "@/lib/store-money";
import {
  readLive,
  pinLive,
  livePresence,
  type LivePublic,
  type LivePin,
} from "@/lib/live-shopping";
import { analyticsAllowed } from "@/lib/store-analytics";
import LiveCheckout from "./checkout";
import "./live.css";

function enableSound(player: HTMLVideoElement) {
  player.muted = false;
  if (player.volume === 0) player.volume = 1;
}

// Leave native controls available for pause, volume and accessibility.
function MediaAction({ video }: { video: HTMLVideoElement }) {
  const [muted, setMuted] = useState(true);
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    const sync = () => setMuted(video.muted || video.volume === 0);
    const playing = () => setBlocked(false);
    const denied = () => setBlocked(true);
    sync();
    video.addEventListener("volumechange", sync);
    video.addEventListener("playing", playing);
    video.addEventListener("live-play-denied", denied);
    return () => {
      video.removeEventListener("volumechange", sync);
      video.removeEventListener("playing", playing);
      video.removeEventListener("live-play-denied", denied);
    };
  }, [video]);
  if (!muted && !blocked) return null;
  return (
    <button
      type="button"
      className="live-sound"
      onClick={() => {
        if (!blocked) enableSound(video);
        if (video.paused) void video.play().catch(() => setBlocked(true));
      }}
    >
      {blocked ? <Play size={17} aria-hidden /> : <Volume2 size={17} aria-hidden />}
      {blocked ? "تشغيل الفيديو" : "تفعيل الصوت"}
    </button>
  );
}

// Only the external YouTube player requires consent before loading.
function LiveVideo({
  fitSlot,
  videoId,
  status,
  provider,
  mediaPlayerUrl,
  adaptive,
}: {
  fitSlot: HTMLDivElement | null;
  videoId: string | null;
  status: string;
  provider?: string;
  adaptive?: boolean;
  mediaPlayerUrl?: string | null;
}) {
  const [fallback, setFallback] = useState(false);
  const useDirect = useCallback(() => setFallback(true), []);
  const [youtubeAllowed, setYoutubeAllowed] = useState(false);
  const [media, setMedia] = useState<HTMLVideoElement | null>(null);
  const [fill, setFill] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const ownPlayer = provider === "MEDIAMTX";
  function frameFit() {
    if (!ownPlayer) return;
    const doc = frame.current?.contentDocument;
    const video = doc?.querySelector<HTMLVideoElement>("video#video");
    if (!doc || !video) return;
    setMedia(video);
    video.style.objectFit = fill ? "cover" : "contain";
    video.style.objectPosition = "50% 20%";
    video.style.background = "transparent";
    video.style.zIndex = "1";
    let background = doc.querySelector<HTMLVideoElement>("video[data-live-background]");
    if (!background) {
      background = doc.createElement("video");
      background.dataset.liveBackground = "true";
      background.muted = true;
      background.playsInline = true;
      background.setAttribute("aria-hidden", "true");
      background.style.cssText =
        "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:blur(28px) brightness(.58);transform:scale(1.12);pointer-events:none;z-index:0";
      doc.body.prepend(background);
      const backdrop = background;
      const start = () => {
        backdrop.srcObject = video.srcObject;
        if (!video.paused) void backdrop.play().catch(() => {});
      };
      video.addEventListener("loadedmetadata", start);
      video.addEventListener("play", start);
      video.addEventListener("pause", () => backdrop.pause());
      for (const event of ["ended", "emptied", "error"])
        video.addEventListener(event, () => {
          backdrop.srcObject = null;
        });
      start();
      const message = doc.getElementById("message");
      if (message) message.style.zIndex = "2";
    }
    background.style.visibility = fill ? "hidden" : "visible";
  }
  // Same-origin MediaMTX player only. Changing the fit never reconnects WebRTC.
  useEffect(() => {
    frameFit();
  }, [fill, ownPlayer]); // eslint-disable-line react-hooks/exhaustive-deps
  // Refuse foreign origins, query strings, stream keys and arbitrary iframe HTML even in an invalid response.
  const mediaUrl =
    mediaPlayerUrl && /^\/media-live\/webrtc\/[a-z0-9][a-z0-9-]{2,63}$/.test(mediaPlayerUrl)
      ? mediaPlayerUrl
      : null;
  const playable = status === "LIVE" && (ownPlayer ? !!mediaUrl : !!videoId);
  return (
    <div className={ownPlayer ? "live-video live-video--media" : "live-video"}>
      {(ownPlayer || youtubeAllowed) && playable ? (
        ownPlayer && adaptive && !fallback && mediaUrl ? (
          <AdaptiveVideo
            fill={fill}
            fallback={useDirect}
            onVideo={setMedia}
            src={mediaUrl.replace("/webrtc/", "/hls/") + "/auto.m3u8"}
          />
        ) : (
          <iframe
            ref={frame}
            onLoad={frameFit}
            title="البث المباشر"
            src={
              ownPlayer
                ? `${mediaUrl}/?autoplay=true&muted=true&playsInline=true`
                : `https://www.youtube-nocookie.com/embed/${videoId}?playsinline=1&rel=0`
            }
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        )
      ) : (
        <div className="live-video-placeholder">
          <Radio size={38} aria-hidden="true" />
          <h2>{status === "LIVE" ? "شاهدوا التشكيلة مباشرة" : "التسوق المباشر"}</h2>
          {playable ? (
            <>
              <p>تشغيل الفيديو يتصل بخدمة YouTube الخارجية.</p>
              <button className="live-button" onClick={() => setYoutubeAllowed(true)}>
                <Play size={18} />
                تشغيل الفيديو
              </button>
            </>
          ) : (
            <p role="status">
              {ownPlayer && status === "WAITING"
                ? "في انتظار إشارة البث. سيبدأ الفيديو تلقائياً دون صوت."
                : status === "ENDED"
                  ? "انتهى البث."
                  : "الفيديو غير متصل بعد."}
            </p>
          )}
        </div>
      )}
      {ownPlayer && playable && media && <MediaAction video={media} />}
      {ownPlayer &&
        playable &&
        fitSlot &&
        createPortal(
          <button
            type="button"
            className="live-fit"
            aria-label={fill ? "عرض الفيديو كاملاً" : "ملء الإطار"}
            title={fill ? "عرض الفيديو كاملاً" : "ملء الإطار"}
            aria-pressed={fill}
            onClick={() => setFill((value) => !value)}
          >
            <Scan size={19} aria-hidden="true" />
            <span>{fill ? "عرض الفيديو كاملاً" : "ملء الإطار"}</span>
          </button>,
          fitSlot,
        )}
    </div>
  );
}
export default function LiveShopping() {
  const params = useSearchParams(),
    requestedId = params.get("session") ?? undefined;
  const [live, setLive] = useState<LivePublic | null>(null),
    [loaded, setLoaded] = useState(false),
    [failed, setFailed] = useState(false);
  const [pin, setPin] = useState<LivePin | null>(null),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const [fitSlot, setFitSlot] = useState<HTMLDivElement | null>(null);
  const pinLock = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenMessage, setFullscreenMessage] = useState("");
  useEffect(() => {
    const changed = () =>
      setFullscreen(
        document.fullscreenElement === (root.current?.closest(".live-shell") ?? root.current),
      );
    document.addEventListener("fullscreenchange", changed);
    return () => document.removeEventListener("fullscreenchange", changed);
  }, []);
  async function toggleFullscreen() {
    setFullscreenMessage("");
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else {
        const element = root.current?.closest<HTMLElement>(".live-shell") ?? root.current;
        if (!element?.requestFullscreen || !document.fullscreenEnabled)
          throw new Error("Unavailable");
        await element.requestFullscreen();
      }
    } catch {
      setFullscreenMessage(
        "المتصفح لا يسمح بملء الشاشة حالياً. تبقى الصفحة معروضة بحجم النافذة، ويمكنكم مواصلة المشاهدة والطلب.",
      );
    }
  }
  const resolvedSession = useRef<string | undefined>(requestedId);
  const [counting, setCounting] = useState(false);
  const presenceId = useRef<string | null>(null);
  const sessionId = live?.id,
    status = live?.status;
  useEffect(() => {
    if (!sessionId || status !== "LIVE" || !counting || !analyticsAllowed()) return;
    const id = sessionId,
      page = (presenceId.current ??= crypto.randomUUID());
    const tick = () => {
      void livePresence(id, page, !document.hidden && analyticsAllowed()).catch(() => {});
    };
    tick();
    const timer = setInterval(tick, 15000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
      void livePresence(id, page, false).catch(() => {});
    };
  }, [sessionId, status, counting]);
  useEffect(() => {
    resolvedSession.current = requestedId;
    let disposed = false,
      timeout: ReturnType<typeof setTimeout>;
    const controller = new AbortController();
    async function update() {
      if (document.hidden) {
        timeout = setTimeout(update, 2000);
        return;
      }
      try {
        const data = await readLive(resolvedSession.current, controller.signal);
        if (data && !resolvedSession.current) resolvedSession.current = data.id;
        if (!disposed) {
          setLive(data);
          setLoaded(true);
          setFailed(false);
        }
      } catch (error) {
        if (!disposed) {
          setFailed(true);
          setLoaded(true);
          if (isAxiosError(error) && error.response?.status === 404) setLive(null);
        }
      }
      if (!disposed) timeout = setTimeout(update, 2000);
    }
    void update();
    return () => {
      disposed = true;
      controller.abort();
      clearTimeout(timeout);
    };
  }, [requestedId]);
  async function choose() {
    if (!live?.presentationId || pinLock.current) return;
    pinLock.current = true;
    setBusy(true);
    setMessage("");
    try {
      setPin(await pinLive(live.id, live.presentationId));
      requestAnimationFrame(() => document.getElementById("live-checkout")?.focus());
    } catch {
      setMessage("تغير المنتج أو تعذر اختياره. راجعوا المنتج الحالي ثم أعيدوا المحاولة.");
    } finally {
      setBusy(false);
      pinLock.current = false;
    }
  }
  // A session can be on air before OBS connects. Zero readers does not mean no signal.
  const waiting =
    live?.status === "LIVE" && live.videoProvider === "MEDIAMTX" && live.videoSignal === false;
  const product = live?.product;
  const available = product?.variants.some((variant) => variant.stock > 0) ?? false;
  const colors = product
    ? [
        ...new Map(
          product.variants
            .filter((variant) => variant.stock > 0)
            .map((variant) => [variant.color, variant]),
        ).values(),
      ].filter((variant) => /^#[a-f0-9]{6}$/i.test(variant.color))
    : [];
  return (
    <div ref={root} className="live-page" data-ordering={!!pin || undefined}>
      <header className="live-heading">
        <div className="live-tools">
          <Link href="/shop" className="live-back" aria-label="المتجر">
            <ArrowRight size={18} aria-hidden="true" />
            <span>المتجر</span>
          </Link>
          {live && (
            <details className="live-video-options">
              <summary aria-label="المشاهدة والخصوصية" title="المشاهدة والخصوصية">
                <ShieldCheck size={19} aria-hidden="true" />
                <span>المشاهدة والخصوصية</span>
              </summary>
              <div className="live-privacy-panel">
                <p className="live-video-help">
                  الصوت والتشغيل تحت تحكمكم. يتحدّث المنتج تلقائياً دون إعادة تشغيل الفيديو.
                </p>
                <label className="live-video-help live-counting">
                  <input
                    type="checkbox"
                    checked={counting}
                    onChange={(e) => setCounting(e.target.checked)}
                  />
                  أوافق على إحصاء وجود هذه الصفحة مؤقتاً، دون اسمي أو رقم هاتفي. تُحترم خاصية عدم
                  التتبع.
                </label>
              </div>
            </details>
          )}
        </div>
        <div className="live-heading-identity">
          <span className="live-eyebrow">
            <Radio size={16} aria-hidden="true" /> <BrandName />
          </span>
          <h1>{live?.title ?? "التسوق المباشر"}</h1>
        </div>
        <div className="live-tools">
          <div className="live-fit-slot" ref={setFitSlot} />
          <button
            type="button"
            className="live-fullscreen"
            aria-pressed={fullscreen}
            onClick={() => void toggleFullscreen()}
            aria-label={fullscreen ? "الخروج من ملء الشاشة" : "عرض بملء الشاشة"}
          >
            {fullscreen ? (
              <Minimize2 size={20} aria-hidden="true" />
            ) : (
              <Maximize2 size={20} aria-hidden="true" />
            )}
            <span>{fullscreen ? "تصغير" : "ملء الشاشة"}</span>
          </button>
        </div>
      </header>
      {fullscreenMessage && (
        <p className="live-notice" role="status">
          {fullscreenMessage}
        </p>
      )}
      {failed && (
        <p className="live-notice" role="alert">
          <RefreshCw size={16} />
          تعذر تحديث البث. آخر منتج ظاهر قد لا يكون المنتج الحالي. نعيد المحاولة تلقائياً.
        </p>
      )}
      {!loaded ? (
        <p role="status">تحميل البث…</p>
      ) : !live ? (
        <section className="live-empty">
          <Radio size={36} />
          <h2>لا يوجد بث مباشر الآن</h2>
          <p>يمكنكم تصفح المنتجات المتوفرة في المتجر.</p>
          <Link href="/shop" className="live-button">
            اكتشفوا المجموعة
          </Link>
        </section>
      ) : (
        <>
          <div className="live-layout">
            <section className="live-stage" aria-label="الفيديو">
              <div className="live-stage-bar" aria-label="حالة البث">
                <span className={live.status === "LIVE" && !waiting ? "live-dot" : ""}>
                  {waiting
                    ? "قريباً"
                    : live.status === "LIVE"
                      ? "مباشر"
                      : live.status === "ENDED"
                        ? "انتهى البث"
                        : "موعد البث"}
                </span>
                {live.status === "LIVE" &&
                  live.videoProvider === "MEDIAMTX" &&
                  !failed &&
                  typeof live.videoViewers === "number" &&
                  Number.isSafeInteger(live.videoViewers) &&
                  live.videoViewers >= 0 && (
                    <span
                      className="live-viewers"
                      title="عدد اتصالات المشاهدة، وقد يشاهد الشخص نفسه من أكثر من جهاز"
                    >
                      <Eye size={16} aria-hidden="true" />
                      <span className="sr-only">اتصالات المشاهدة الآن </span>
                      <bdi dir="ltr">{live.videoViewers}</bdi>
                    </span>
                  )}
                {live.status !== "LIVE" && live.scheduledAt && (
                  <span className="live-sync-label">
                    {new Date(live.scheduledAt).toLocaleString("ar-MA", {
                      timeZone: "Africa/Casablanca",
                    })}
                  </span>
                )}
              </div>
              <div className="live-canvas">
                <LiveVideo
                  adaptive={live.adaptive === true}
                  fitSlot={fitSlot}
                  key={`${live.id}:${live.videoProvider}:${live.videoId}:${live.mediaPlayerUrl}:${live.status}:${waiting}`}
                  videoId={live.videoId}
                  status={waiting ? "WAITING" : live.status}
                  provider={live.videoProvider}
                  mediaPlayerUrl={live.mediaPlayerUrl}
                />
              </div>
            </section>
            <div className="live-sidebar">
              <aside className="live-product" aria-label="المنتج المعروض" inert={!!pin}>
                <div className="live-product-kicker">
                  <span>
                    <ShoppingBag size={14} aria-hidden="true" />
                    المنتج المعروض الآن
                  </span>
                  {live.product && live.status === "LIVE" && (
                    <span className="live-availability" data-available={available} role="status">
                      {available ? <Check size={12} aria-hidden="true" /> : null}
                      {available ? "متوفر للطلب" : "نفد المخزون"}
                    </span>
                  )}
                </div>
                {live.product && live.status === "LIVE" ? (
                  <>
                    <Link
                      href={`/products/${encodeURIComponent(live.product.slug)}`}
                      className="live-product-photo"
                      aria-label={`تفاصيل ${live.product.nameAr || live.product.nameFr}`}
                    >
                      <ProductPhoto
                        eager
                        images={live.product.images}
                        name={live.product.nameAr || live.product.nameFr}
                        sizes="(max-width: 700px) 80px, (max-height: 640px) 80px, (max-width: 900px) and (orientation: portrait) 80px, 360px"
                        className="object-contain"
                      />
                    </Link>
                    <div className="live-product-info" aria-live="polite">
                      <div className="live-product-meta">
                        <span dir="ltr" className="live-reference">
                          {live.product.reference}
                        </span>
                      </div>
                      <h2>{live.product.nameAr || live.product.nameFr}</h2>
                      <div className="live-product-price-row">
                        <strong className="live-price" dir="ltr">
                          {formatStoreAmount(live.product.price)} <span>MAD</span>
                        </strong>
                        {colors.length > 0 && (
                          <ul className="live-product-colors" aria-label="الألوان المتوفرة">
                            {colors.slice(0, 4).map((variant) => (
                              <li
                                key={variant.color}
                                aria-label={variant.colorNameAr || variant.colorNameFr}
                                title={variant.colorNameAr || variant.colorNameFr}
                                style={{ backgroundColor: variant.color }}
                              />
                            ))}
                            {colors.length > 4 && (
                              <li className="live-product-more-colors">+{colors.length - 4}</li>
                            )}
                          </ul>
                        )}
                      </div>
                    </div>
                    <div className="live-product-actions">
                      <button
                        className="live-button"
                        disabled={
                          failed || busy || !!pin || !live.product.variants.some((v) => v.stock > 0)
                        }
                        onClick={choose}
                      >
                        <ShoppingBag size={18} aria-hidden="true" />
                        {busy
                          ? "جارٍ الاختيار…"
                          : !available
                            ? "نفد المخزون"
                            : pin
                              ? "طلبكم قيد التحضير أسفله"
                              : "أطلب هذا المنتج"}
                        <ArrowUpLeft className="live-order-arrow" size={18} aria-hidden="true" />
                      </button>
                      <div className="live-product-footnote">
                        <p className="live-stock-help">اللون والمقاس في الخطوة التالية</p>
                        <Link
                          href={`/products/${encodeURIComponent(live.product.slug)}`}
                          className="live-details"
                        >
                          تفاصيل المنتج
                        </Link>
                      </div>
                    </div>
                  </>
                ) : (
                  <p>
                    {live.status === "ENDED"
                      ? "شكراً لمتابعتكم. الطلب الذي بدأتموه يبقى مستقلاً عن انتهاء البث حتى انتهاء مهلة الاختيار."
                      : "سيظهر المنتج هنا عندما يبدأ البث."}
                  </p>
                )}
              </aside>
              {pin && <LiveCheckout pin={pin} onClose={() => setPin(null)} />}
            </div>
          </div>
          {message && (
            <p role="alert" className="live-notice">
              {message}
            </p>
          )}
        </>
      )}
      {!live && pin && <LiveCheckout pin={pin} onClose={() => setPin(null)} />}
    </div>
  );
}
