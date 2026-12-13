"use client";
import { useBranding } from "@/components/BrandingProvider";
import { defaultStoreBranding } from "@imad-store/shared";
import Link from "next/link";
import { formatStoreMoney } from "@/lib/store-money";
import { useEffect, useId, useRef, useState, type ReactNode, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, ArrowUpLeft } from "lucide-react";
import {
  collectionAutoplay,
  collectionDistance,
  collectionIndex,
  collectionPose,
} from "@/lib/hero-collection";
import { heroDisplayName } from "@/lib/hero-title";
import { ProductPhoto } from "./ProductPhoto";

export type HeroSlide = {
  id: string;
  images: string[];
  presentationImage?: string;
  name: string;
  href: string;
  price?: number;
  compareAtPrice?: number;
  description?: string;
  colors?: { value: string; label: string }[];
};

/** Uses the merchant's existing selection; never changes catalogue data or order. */
export function HomeHero({
  slides,
  children,
  brand: suppliedBrand,
  collectionHref,
  preview = false,
  autoplay = true,
  minimalControls = true,
  headline = "أناقة تشبهك",
  introduction = "",
}: {
  slides: HeroSlide[];
  children: ReactNode;
  brand: string;
  collectionHref: string;
  preview?: boolean;
  autoplay?: boolean;
  minimalControls?: boolean;
  headline?: string;
  introduction?: string;
}) {
  const branding = useBranding();
  const brand = branding.name !== defaultStoreBranding.name ? branding.name : suppliedBrand;
  const count = slides.length,
    multiple = count > 1;
  const [index, setIndex] = useState(0),
    [paused, setPaused] = useState(preview);
  const [hovered, setHovered] = useState(false),
    [reducedMotion, setReducedMotion] = useState(true);
  const [visible, setVisible] = useState(false),
    [inView, setInView] = useState(false);
  const [hasAdvanced, setHasAdvanced] = useState(false);
  const root = useRef<HTMLElement>(null),
    stage = useRef<HTMLDivElement>(null);
  const hint = useId(),
    activeIndex = index % Math.max(1, count),
    active = slides[activeIndex];
  const [viewportClearance, setViewportClearance] = useState<number>();
  const model = useRef({
    position: 0,
    target: null as number | null,
    velocity: 0,
    autoElapsed: 0,
    autoOrigin: 0,
    drag: null as null | {
      id: number;
      x: number;
      y: number;
      lastX: number;
      time: number;
      moved: boolean;
      horizontal: boolean;
      slide: number | null;
    },
  });
  const playing =
    multiple && autoplay && !paused && !reducedMotion && !hovered && visible && inView;
  const motion = useRef({ playing, reduced: reducedMotion });
  useEffect(() => {
    motion.current = { playing, reduced: reducedMotion };
  }, [playing, reducedMotion]);
  const richCaption = slides.some(
    (s) =>
      s.price === undefined ||
      (s.compareAtPrice !== undefined && s.price !== undefined && s.compareAtPrice > s.price) ||
      heroDisplayName(s.name).length > 32 ||
      s.colors?.slice(0, 4).some((c) => !/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(c.value)),
  );
  const choose = (number: number, direction?: number) => {
    if (!count) return;
    const m = model.current;
    const next = ((number % count) + count) % count;
    m.target =
      direction === undefined
        ? m.position + collectionDistance(next, m.position, count)
        : (m.target ?? Math.round(m.position)) + direction;
    m.velocity = 0;
    m.autoElapsed = 0;
    m.autoOrigin = m.target;
    setPaused(true);
    setHasAdvanced(true);
    if (motion.current.reduced) {
      m.position = m.target;
      m.target = null;
      setIndex(collectionIndex(m.position, count));
    }
  };
  const move = (direction: number) => choose(activeIndex + direction, direction);

  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => {
      setReducedMotion(preference.matches);
      if (preference.matches) {
        const m = model.current;
        m.position = Math.round(m.position);
        m.target = null;
        m.velocity = 0;
        m.autoOrigin = m.position;
        m.autoElapsed = 0;
        setIndex(collectionIndex(m.position, count));
      }
    };
    const updateVisibility = () => setVisible(!document.hidden);
    updateMotion();
    updateVisibility();
    preference.addEventListener("change", updateMotion);
    document.addEventListener("visibilitychange", updateVisibility);
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
            threshold: 0.25,
          });
    if (root.current && observer) observer.observe(root.current);
    else setInView(true);
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setHovered(false);
    };
    document.addEventListener("pointermove", outside, { passive: true });
    return () => {
      preference.removeEventListener("change", updateMotion);
      document.removeEventListener("visibilitychange", updateVisibility);
      document.removeEventListener("pointermove", outside);
      observer?.disconnect();
    };
  }, [count]);

  useEffect(() => {
    if (preview || !root.current) return;
    const el = root.current;
    const pieces = [
      ".hero-editorial-masthead",
      ".hero-editorial-heading",
      ".hero-editorial-note",
      ".hero-carousel-bar",
    ].map((selector) => el.querySelector<HTMLElement>(selector));
    const header = document.querySelector<HTMLElement>(".site-header"),
      dock = document.querySelector<HTMLElement>(".mobile-dock");
    const update = () => {
      const css = getComputedStyle(el);
      setViewportClearance(
        Math.ceil(
          el.getBoundingClientRect().top +
            scrollY +
            pieces.reduce((sum, p) => sum + (p?.getBoundingClientRect().height ?? 0), 0) +
            parseFloat(css.paddingTop) +
            parseFloat(css.paddingBottom) +
            (dock?.getBoundingClientRect().height ?? 0) +
            48,
        ),
      );
    };
    const observer = new ResizeObserver(update);
    for (const part of [...pieces, header, dock]) if (part) observer.observe(part);
    window.addEventListener("resize", update);
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [preview, multiple]);

  const signature = slides.map((s) => s.id).join("|");
  useEffect(() => {
    const el = stage.current;
    if (!el || !count) return;
    const m = model.current;
    m.position = 0;
    m.target = null;
    m.velocity = 0;
    m.drag = null;
    m.autoElapsed = 0;
    m.autoOrigin = 0;
    setIndex(0);
    let frame = 0,
      last = 0,
      lastIndex = 0,
      painted = NaN;
    const paint = () => {
      painted = m.position;
      const next = collectionIndex(m.position, count);
      for (const node of el.querySelectorAll<HTMLElement>(".hero-orbit-card")) {
        const pose = collectionPose(Number(node.dataset.slide), m.position, count, el.clientWidth);
        node.style.transform = pose.transform;
        node.style.opacity = String(pose.opacity);
        node.style.filter = pose.filter;
        node.style.zIndex = pose.zIndex;
        node.style.pointerEvents = pose.opacity > 0.2 ? "auto" : "none";
        node.dataset.distance = pose.distance.toFixed(4);
      }
      el.dataset.position = m.position.toFixed(4);
      if (next !== lastIndex) {
        lastIndex = next;
        setIndex(next);
        setHasAdvanced(true);
      }
    };
    const tick = (now: number) => {
      const dt = last ? Math.min(now - last, 36) : 0;
      last = now;
      if (!m.drag && m.target !== null) {
        const delta = m.target - m.position;
        if (motion.current.reduced || Math.abs(delta) < 0.0005) {
          m.position = m.target;
          m.target = null;
          m.autoOrigin = m.position;
          m.autoElapsed = 0;
        } else m.position += delta * (1 - Math.exp(-dt / 170));
      } else if (!m.drag && Math.abs(m.velocity) > 0.000002) {
        m.position += m.velocity * dt;
        m.velocity *= Math.exp(-dt / 210);
        if (Math.abs(m.velocity) < 0.000012) {
          m.velocity = 0;
          m.target = Math.round(m.position);
        }
      } else if (motion.current.playing && !m.drag) {
        m.autoElapsed += dt;
        m.position = m.autoOrigin + collectionAutoplay(m.autoElapsed);
      }
      if (m.position !== painted) paint();
      frame = requestAnimationFrame(tick);
    };
    const resize = new ResizeObserver(paint);
    resize.observe(el);
    paint();
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
    };
    // A changed product selection resets the ring; unrelated text edits preserve its state.
  }, [signature, count]);

  if (!active) return null;
  return (
    <section
      ref={root}
      className={`home-hero-carousel hero-editorial hero-collection${minimalControls ? " hero-minimal" : ""}`}
      data-slide-count={count}
      data-caption-density={richCaption ? "rich" : "normal"}
      data-viewport-fit={preview ? undefined : "true"}
      style={
        viewportClearance === undefined
          ? undefined
          : ({ "--hero-viewport-clearance": `${viewportClearance}px` } as CSSProperties)
      }
      data-rotation-state={
        !autoplay
          ? "manual"
          : paused
            ? "paused"
            : reducedMotion
              ? "reduced-motion"
              : hovered
                ? "hovered"
                : !visible
                  ? "hidden-tab"
                  : !inView
                    ? "offscreen"
                    : "playing"
      }
      aria-label={`مختارات ${branding.name}`}
      aria-roledescription="عارض المنتجات"
      aria-describedby={hint}
      onPointerEnter={(e) => {
        if (e.pointerType !== "touch") setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={(e) => {
        if (e.target.matches(":focus-visible")) setPaused(true);
      }}
      onKeyDownCapture={(e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          move(1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          move(-1);
        }
      }}
    >
      <p id={hint} className="sr-only">
        يتحرك العرض تلقائياً. اسحبوا الصورة أو اختاروا صورة جانبية لوضع المنتج في المقدمة. يتوقف
        العرض عند التفاعل، وتظهر أزرار التنقل والإيقاف عند استخدامها بلوحة المفاتيح.
      </p>
      <div className="hero-editorial-masthead">
        <bdi>{brand}</bdi>
        <span>المختارات</span>
      </div>
      <div className="editorial-hero">
        <p className="hero-editorial-heading" dir="auto">
          {headline}
        </p>
        <div
          ref={stage}
          className="hero-orbit-stage"
          data-motion="collection-3d"
          onPointerDown={(e) => {
            if (
              !multiple ||
              e.button !== 0 ||
              !(e.target instanceof Element) ||
              !e.target.closest(".hero-visual,.hero-supporting-visual")
            )
              return;
            const card = e.target.closest<HTMLElement>(".hero-orbit-card");
            model.current.drag = {
              id: e.pointerId,
              x: e.clientX,
              y: e.clientY,
              lastX: e.clientX,
              time: performance.now(),
              moved: false,
              horizontal: false,
              slide: card ? Number(card.dataset.slide) : null,
            };
            model.current.target = null;
            model.current.velocity = 0;
            model.current.autoElapsed = 0;
            model.current.autoOrigin = model.current.position;
            setPaused(true);
          }}
          onPointerMove={(e) => {
            const m = model.current,
              d = m.drag;
            if (!d || d.id !== e.pointerId) return;
            const dx = e.clientX - d.x,
              dy = e.clientY - d.y;
            if (!d.horizontal) {
              if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) {
                m.drag = null;
                return;
              }
              if (Math.abs(dx) < 6) return;
              d.horizontal = true;
              d.moved = true;
              e.currentTarget.setPointerCapture(e.pointerId);
            }
            const now = performance.now(),
              delta = e.clientX - d.lastX,
              sensitivity = e.currentTarget.clientWidth < 640 ? 0.0048 : 0.0024;
            m.position -= delta * sensitivity;
            m.velocity = Math.max(
              -0.0015,
              Math.min(0.0015, (-delta * sensitivity) / Math.max(now - d.time, 8)),
            );
            d.lastX = e.clientX;
            d.time = now;
          }}
          onPointerUp={(e) => {
            const m = model.current,
              d = m.drag;
            if (!d || d.id !== e.pointerId) return;
            m.drag = null;
            if (e.currentTarget.hasPointerCapture(e.pointerId))
              e.currentTarget.releasePointerCapture(e.pointerId);
            if (!d.moved && d.slide !== null) choose(d.slide);
            else if (motion.current.reduced || Math.abs(m.velocity) < 0.00004) {
              m.velocity = 0;
              m.target = Math.round(m.position);
            }
          }}
          onPointerCancel={(e) => {
            const m = model.current;
            if (m.drag?.id === e.pointerId) {
              m.drag = null;
              m.velocity = 0;
              m.target = Math.round(m.position);
            }
          }}
        >
          {slides.map((slide, number) => {
            const central = number === activeIndex;
            const distance = collectionDistance(number, activeIndex, count);
            return (
              <article
                key={slide.id}
                className={`hero-orbit-card${central ? " is-central" : " hero-supporting"}`}
                data-slide={number}
                data-slot={central ? 0 : distance}
                data-initial-slot={collectionDistance(number, 0, count)}
                data-product-id={slide.id}
                aria-hidden={central ? undefined : true}
              >
                <div className={central ? "hero-visual" : "hero-supporting-visual"}>
                  <ProductPhoto
                    images={slide.images}
                    name={central ? (slide.id === "collection" ? `اكتشفوا مجموعة ${brand}` : slide.name) : ""}
                    preload={central && activeIndex === 0}
                    eager={central && activeIndex !== 0}
                    sizes="(max-width:639px) 60vw, (max-width:1200px) 28vw, 355px"
                    className={
                      central
                        ? `hero-photo${hasAdvanced ? " hero-photo-arrival" : ""}`
                        : "hero-supporting-photo"
                    }
                  />
                  <button
                    className="hero-select-photo"
                    tabIndex={-1}
                    type="button"
                    aria-hidden="true"
                    aria-label={`عرض ${slide.name}`}
                    onClick={(e) => {
                      if (e.detail === 0) choose(number);
                    }}
                  />
                </div>
                {central &&
                  (slide.price !== undefined ? (
                    <div className="hero-copy hero-showcase-copy">
                      <div
                        className="hero-product-summary"
                        aria-live={playing ? "off" : "polite"}
                        aria-atomic="true"
                      >
                        <div
                          key={slide.id}
                          className={`hero-product-content${hasAdvanced ? " hero-copy-arrival" : ""}`}
                        >
                          <h1 dir="auto" title={slide.name} aria-label={slide.name}>
                            {heroDisplayName(slide.name)}
                          </h1>
                          {slide.description && (
                            <p className="hero-product-description" dir="auto">
                              {slide.description}
                            </p>
                          )}
                          <div className="hero-price-row">
                            <span className="hero-product-price" dir="ltr">
                              {formatStoreMoney(slide.price)}
                            </span>
                            {slide.compareAtPrice !== undefined &&
                              slide.compareAtPrice > slide.price && (
                                <del dir="ltr">{formatStoreMoney(slide.compareAtPrice)}</del>
                              )}
                          </div>
                          {!!slide.colors?.length && (
                            <div
                              className="hero-product-colors"
                              role="group"
                              aria-label="الألوان المتوفرة"
                            >
                              <span className="hero-colors-label">الألوان</span>
                              {slide.colors.slice(0, 4).map((color) => (
                                <span
                                  key={color.value}
                                  className="hero-color-swatch"
                                  role="img"
                                  aria-label={color.label}
                                  title={color.label}
                                >
                                  {/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color.value) ? (
                                    <i
                                      style={{ backgroundColor: color.value }}
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <span>{color.label}</span>
                                  )}
                                </span>
                              ))}
                              {slide.colors.length > 4 && (
                                <span
                                  className="hero-colors-more"
                                  aria-label={`${slide.colors.length - 4} ألوان إضافية`}
                                >
                                  <bdi>+{slide.colors.length - 4}</bdi>
                                </span>
                              )}
                            </div>
                          )}
                          <div className="hero-actions">
                            <Link
                              prefetch={false}
                              href={slide.href}
                              className="btn-primary hero-product-link"
                              target={preview ? "_blank" : undefined}
                              rel={preview ? "noopener noreferrer" : undefined}
                            >
                              اكتشفوا هذا المنتج <ArrowUpLeft size={18} aria-hidden="true" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    children
                  ))}
              </article>
            );
          })}
          {multiple && minimalControls && (
            <div className="hero-image-arrows" dir="ltr">
              <button type="button" onClick={() => move(-1)} aria-label="المنتج السابق">
                <ChevronLeft size={20} aria-hidden="true" />
              </button>
              <button type="button" onClick={() => move(1)} aria-label="المنتج التالي">
                <ChevronRight size={20} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
        <aside className="hero-editorial-note">
          {introduction && <p dir="auto">{introduction}</p>}
          {collectionHref.startsWith("#") ? (
            <a className="hero-collection-link" href={collectionHref}>
              شاهدوا المجموعة كاملة
            </a>
          ) : (
            <Link
              prefetch={false}
              className="hero-collection-link"
              href={collectionHref}
              target={preview ? "_blank" : undefined}
              rel={preview ? "noopener noreferrer" : undefined}
            >
              شاهدوا المجموعة كاملة
            </Link>
          )}
        </aside>
      </div>
      {multiple && (
        <div className="hero-carousel-bar">
          <div
            className="hero-carousel-controls"
            role="group"
            aria-label="التحكم في عرض المنتجات"
            dir="ltr"
          >
            {!minimalControls && (
              <button type="button" onClick={() => move(-1)} aria-label="المنتج السابق">
                <ChevronLeft size={20} aria-hidden="true" />
              </button>
            )}
            <span
              className={`hero-slide-count${minimalControls ? " sr-only" : ""}`}
              aria-label={`المنتج ${activeIndex + 1} من ${count}`}
            >
              {activeIndex + 1} / {count}
            </span>
            {!minimalControls && (
              <button type="button" onClick={() => move(1)} aria-label="المنتج التالي">
                <ChevronRight size={20} aria-hidden="true" />
              </button>
            )}
            {minimalControls && (
              <div className="hero-slide-dots" role="group" aria-label="اختيار منتج من العرض">
                {slides.map((slide, number) => (
                  <button
                    type="button"
                    key={slide.id}
                    aria-label={`عرض المنتج ${number + 1} من ${count}`}
                    aria-pressed={number === activeIndex}
                    onClick={() => choose(number)}
                  >
                    <span aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
            {autoplay && !reducedMotion && (
              <button
                className="hero-pause-toggle"
                type="button"
                onClick={() => setPaused((current) => !current)}
                aria-label={paused ? "تشغيل العرض التلقائي" : "إيقاف العرض التلقائي"}
              >
                {paused ? (
                  <Play size={17} aria-hidden="true" />
                ) : (
                  <Pause size={17} aria-hidden="true" />
                )}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
