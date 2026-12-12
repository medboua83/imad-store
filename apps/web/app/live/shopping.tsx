"use client";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { isAxiosError } from "axios";
import { Radio, Play, ShoppingBag, RefreshCw } from "lucide-react";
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

// Remains mounted as the regie changes products; starting the external player requires a click.
function LiveVideo({ videoId, status }: { videoId: string | null; status: string }) {
  const [allowed, setAllowed] = useState(false);
  return (
    <div className="live-video">
      {allowed && videoId ? (
        <iframe
          title="البث المباشر"
          src={`https://www.youtube-nocookie.com/embed/${videoId}?playsinline=1&rel=0`}
          allow="encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <div className="live-video-placeholder">
          <Radio size={38} aria-hidden="true" />
          <h2>{status === "LIVE" ? "شاهدوا التشكيلة مباشرة" : "التسوق المباشر"}</h2>
          {videoId ? (
            <>
              <p>تشغيل الفيديو يتصل بخدمة YouTube الخارجية.</p>
              <button className="live-button" onClick={() => setAllowed(true)}>
                <Play size={18} />
                تشغيل الفيديو
              </button>
            </>
          ) : (
            <p>الفيديو غير متصل بعد. لا يتم بث صور أو فيديوهات وهمية هنا.</p>
          )}
        </div>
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
  const pinLock = useRef(false);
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
  return (
    <div className="live-page" data-ordering={!!pin || undefined}>
      <header className="live-heading">
        <div>
          <span className="live-eyebrow">
            <Radio size={16} aria-hidden="true" /> <BrandName />
          </span>
          <h1>{live?.title ?? "التسوق المباشر"}</h1>
          <p>
            {live?.status === "LIVE"
              ? "شاهدوا، اختاروا، واطلبوا دون مغادرة البث."
              : "منتجات نكتشفها معاً."}
          </p>
        </div>
        <Link href="/shop" className="live-back">
          تصفح المتجر
        </Link>
      </header>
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
              <div className="live-stage-bar">
                <span className={live.status === "LIVE" ? "live-dot" : ""}>
                  {live.status === "LIVE"
                    ? "مباشر"
                    : live.status === "ENDED"
                      ? "انتهى البث"
                      : "موعد البث"}
                </span>
                <span>
                  {live.status === "LIVE"
                    ? "المنتج يتحدث تلقائياً"
                    : live.scheduledAt
                      ? new Date(live.scheduledAt).toLocaleString("ar-MA", {
                          timeZone: "Africa/Casablanca",
                        })
                      : ""}
                </span>
              </div>
              <LiveVideo
                key={`${live.id}:${live.videoId}`}
                videoId={live.videoId}
                status={live.status}
              />
              <p className="live-video-help">
                الصوت والتشغيل تحت تحكمكم. تحديث المنتج لا يعيد تشغيل الفيديو.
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
            </section>
            <div className="live-sidebar">
              <aside className="live-product" aria-label="المنتج المعروض">
                <p className="live-eyebrow">المنتج المعروض الآن</p>
                {live.product && live.status === "LIVE" ? (
                  <>
                    <div className="live-product-photo">
                      <ProductPhoto
                        eager
                        images={live.product.images}
                        name={live.product.nameAr || live.product.nameFr}
                        sizes="(max-width: 760px) 45vw, 330px"
                        className="object-contain"
                      />
                    </div>
                    <div aria-live="polite">
                      <span dir="ltr" className="live-reference">
                        {live.product.reference}
                      </span>
                      <h2>{live.product.nameAr || live.product.nameFr}</h2>
                      <strong className="live-price" dir="ltr">
                        {formatStoreAmount(live.product.price)} MAD
                      </strong>
                    </div>
                    <p>
                      {live.product.variants.some((v) => v.stock > 0)
                        ? "اختاروا اللون والمقاس عند الطلب."
                        : "نفد المخزون حالياً"}
                    </p>
                    <button
                      className="live-button"
                      disabled={
                        failed || busy || !!pin || !live.product.variants.some((v) => v.stock > 0)
                      }
                      onClick={choose}
                    >
                      <ShoppingBag size={18} />
                      {busy
                        ? "جارٍ الاختيار…"
                        : pin
                          ? "طلبكم قيد التحضير أسفله"
                          : "أطلب هذا المنتج"}
                    </button>
                    <Link
                      href={`/products/${encodeURIComponent(live.product.slug)}`}
                      className="live-details"
                    >
                      تفاصيل المنتج
                    </Link>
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
