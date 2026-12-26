"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type ComponentProps, type CSSProperties } from "react";
import { ArrowUpLeft, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { defaultStoreBranding } from "@imad-store/shared";
import { useBranding } from "@/components/BrandingProvider";
import { formatStoreMoney } from "@/lib/store-money";
import { heroDisplayName } from "@/lib/hero-title";
import { coutureIndex, coutureSlots } from "@/lib/hero-couture";
import type { HomeHero } from "./HomeHero";
import { ProductPhoto } from "./ProductPhoto";
import "./couture-hero.css";

/** Every figure is an independent merchant image; new selections need no montage. */
export function CoutureHero({
  slides,
  children,
  brand,
  collectionHref,
  preview = false,
  autoplay = true,
  minimalControls = true,
  headline = "أناقة لكل يوم",
}: ComponentProps<typeof HomeHero>) {
  const branding = useBranding();
  const identity = branding.name !== defaultStoreBranding.name ? branding.name : brand;
  const [index, setIndex] = useState(0),
    [paused, setPaused] = useState(preview),
    [hovered, setHovered] = useState(false),
    [focused, setFocused] = useState(false);
  const [reduced, setReduced] = useState(true),
    [visible, setVisible] = useState(false),
    [inView, setInView] = useState(false);
  const [height, setHeight] = useState<number>(),
    [hold, setHold] = useState(false);
  const root = useRef<HTMLElement>(null),
    drag = useRef<{ id: number; x: number; y: number } | null>(null),
    swiped = useRef(false),
    cooldown = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hint = useId(),
    count = slides.length,
    activeIndex = coutureIndex(index, count),
    active = slides[activeIndex];
  const playing =
    count > 1 &&
    autoplay &&
    !paused &&
    !hovered &&
    !focused &&
    !reduced &&
    visible &&
    inView &&
    !hold;
  const waitAfterInteraction = () => {
    setHold(true);
    clearTimeout(cooldown.current);
    cooldown.current = setTimeout(() => setHold(false), 10000);
  };
  const select = (number: number) => {
    if (!count) return;
    setIndex(coutureIndex(number, count));
    waitAfterInteraction();
  };
  useEffect(() => () => clearTimeout(cooldown.current), []);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const motion = () => setReduced(media.matches),
      visibility = () => setVisible(!document.hidden);
    motion();
    visibility();
    media.addEventListener("change", motion);
    document.addEventListener("visibilitychange", visibility);
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
            threshold: 0.25,
          });
    if (root.current && observer) observer.observe(root.current);
    else setInView(true);
    return () => {
      media.removeEventListener("change", motion);
      document.removeEventListener("visibilitychange", visibility);
      observer?.disconnect();
    };
  }, []);
  useEffect(() => {
    if (preview || !root.current) return;
    const element = root.current,
      header = document.querySelector(".site-header"),
      dock = document.querySelector(".mobile-dock");
    const resize = () =>
      setHeight(
        Math.max(
          innerWidth > innerHeight && innerHeight <= 480 ? 240 : 315,
          innerHeight -
            (element.getBoundingClientRect().top + scrollY) -
            (dock?.getBoundingClientRect().height ?? 0) -
            12,
        ),
      );
    const observer = new ResizeObserver(resize);
    if (header) observer.observe(header);
    if (dock) observer.observe(dock);
    addEventListener("resize", resize);
    resize();
    return () => {
      observer.disconnect();
      removeEventListener("resize", resize);
    };
  }, [preview]);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setIndex((i) => coutureIndex(i + 1, count)), 6500);
    return () => clearTimeout(timer);
  }, [playing, index, count]);
  if (!active) return null;
  const slots = coutureSlots(activeIndex, count);
  return (
    <section
      ref={root}
      className={`couture-hero${preview ? " couture-preview" : ""}${minimalControls ? " couture-minimal" : ""}`}
      dir="rtl"
      aria-label="مختارات المتجر"
      aria-roledescription="عرض منتجات"
      aria-describedby={hint}
      data-layout="couture"
      data-active={active.id}
      data-count={count}
      data-rotation-state={playing ? "playing" : "paused"}
      data-interacting={hold || paused || focused ? "true" : undefined}
      style={height ? ({ "--couture-height": `${height}px` } as CSSProperties) : undefined}
      onFocusCapture={(e) =>
        setFocused(e.target instanceof Element && e.target.matches(":focus-visible"))
      }
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
      }}
      onKeyDownCapture={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          select(activeIndex + (e.key === "ArrowLeft" ? 1 : -1));
        }
      }}
    >
      {slides.every(slide => slide.price !== undefined) && !preview && <h1 className="sr-only">{identity} — {headline}</h1>}
      <p id={hint} className="sr-only">
        يتغير المنتج تلقائياً. اسحبوا الصورة أو اختاروا منتجاً جانبياً. يتوقف العرض أثناء التفاعل،
        ويمكن إيقافه بلوحة المفاتيح.
      </p>
      <div className="couture-heading">
        <span />
        <p dir="auto">{headline}</p>
        <span />
      </div>
      <div className="couture-wordmark" aria-hidden="true">
        <bdi>{identity}</bdi>
      </div>
      <div
        className="couture-stage"
        aria-label="صور المنتجات"
        onPointerDown={(e) => {
          if (e.button > 0 || !(e.target instanceof Element) || !e.target.closest(".couture-photo"))
            return;
          drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          swiped.current = false;
          setHold(true);
          clearTimeout(cooldown.current);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (
            d &&
            d.id === e.pointerId &&
            Math.abs(e.clientX - d.x) > 10 &&
            Math.abs(e.clientX - d.x) > Math.abs(e.clientY - d.y)
          )
            e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerUp={(e) => {
          const start = drag.current;
          drag.current = null;
          if (!start || start.id !== e.pointerId) return;
          const dx = e.clientX - start.x,
            dy = e.clientY - start.y;
          swiped.current = Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy);
          if (swiped.current) {
            e.preventDefault();
            select(activeIndex + (dx < 0 ? 1 : -1));
          } else waitAfterInteraction();
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            e.currentTarget.releasePointerCapture(e.pointerId);
        }}
        onPointerLeave={(e) => {
          if (drag.current && !e.currentTarget.hasPointerCapture(drag.current.id)) {
            drag.current = null;
            waitAfterInteraction();
          }
        }}
        onPointerCancel={() => {
          drag.current = null;
          waitAfterInteraction();
        }}
      >
        {slides.map((slide, number) => {
          const slot = slots.find((s) => s.index === number)?.slot,
            central = slot === 0,
            shown = slot !== undefined;
          return (
            <article
              key={slide.id}
              className={`couture-figure${central ? " is-central" : ""}${slide.presentationImage ? " has-dedicated-photo" : ""}`}
              data-slot={slot ?? "hidden"}
              data-product-id={slide.id}
              aria-hidden={!central || undefined}
            >
              <div className="couture-photo">
                <ProductPhoto
                  images={
                    slide.presentationImage
                      ? [slide.presentationImage, ...slide.images]
                      : slide.images
                  }
                  name={central ? slide.name : ""}
                  preload={number === 0}
                  eager={shown && number !== 0}
                  priority={central ? "high" : "low"}
                  sizes="(max-width:700px) 48vw, (max-width:1200px) 36vw, 480px"
                  className="couture-product-image"
                />
                {!central && shown && (
                  <button
                    className="couture-select"
                    type="button"
                    tabIndex={-1}
                    aria-hidden="true"
                    aria-label={`عرض ${slide.name}`}
                    onClick={(e) => {
                      if (e.detail === 0 || !swiped.current) select(number);
                    }}
                  />
                )}
              </div>
            </article>
          );
        })}
      </div>
      <div
        className="couture-info"
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") setHovered(true);
        }}
        onPointerLeave={() => setHovered(false)}
      >
        {active.price !== undefined ? (
          <div
            className="couture-product-info"
            aria-live={playing ? "off" : "polite"}
            aria-atomic="true"
          >
            <h2 dir="auto" title={active.name} aria-label={active.name}>
              {heroDisplayName(active.name)}
            </h2>
            <div className="couture-price-row">
              <strong dir="ltr">{formatStoreMoney(active.price)}</strong>
              {active.compareAtPrice !== undefined && active.compareAtPrice > active.price && (
                <del dir="ltr">{formatStoreMoney(active.compareAtPrice)}</del>
              )}
            </div>
            {!!active.colors?.length && (
              <div className="couture-colors" role="group" aria-label="الألوان المتوفرة">
                <span className="couture-colors-label" aria-hidden="true">
                  الألوان المتوفرة
                </span>
                {active.colors.slice(0, 3).map((color) => (
                  <span
                    key={color.value}
                    role="img"
                    aria-label={color.label}
                    title={color.label}
                    className={
                      /^#(?:[a-f0-9]{3}|[a-f0-9]{6})$/i.test(color.value)
                        ? "couture-swatch"
                        : "couture-color-name"
                    }
                    style={
                      /^#(?:[a-f0-9]{3}|[a-f0-9]{6})$/i.test(color.value)
                        ? { backgroundColor: color.value }
                        : undefined
                    }
                  >
                    {!/^#(?:[a-f0-9]{3}|[a-f0-9]{6})$/i.test(color.value) && color.label}
                  </span>
                ))}
                {active.colors.length > 3 && (
                  <span
                    className="couture-more-colors"
                    aria-label={`${active.colors.length - 3} ألوان إضافية`}
                  >
                    +{active.colors.length - 3}
                  </span>
                )}
              </div>
            )}
            <Link
              prefetch={false}
              className="couture-discover"
              href={active.href}
              target={preview ? "_blank" : undefined}
              rel={preview ? "noopener noreferrer" : undefined}
            >
              اكتشفوا هذا المنتج
              <ArrowUpLeft size={18} aria-hidden="true" />
            </Link>
          </div>
        ) : (
          children
        )}
      </div>
      <div className="couture-footer">
        {count > 1 && (
          <div className="couture-navigation">
            <div className="couture-controls" dir="ltr">
              <button
                type="button"
                aria-label="المنتج السابق"
                onClick={() => select(activeIndex - 1)}
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                aria-label={paused ? "تشغيل العرض التلقائي" : "إيقاف العرض التلقائي"}
                aria-pressed={paused}
                onClick={() => setPaused((p) => !p)}
              >
                {paused ? <Play size={18} /> : <Pause size={18} />}
              </button>
              <button
                type="button"
                aria-label="المنتج التالي"
                onClick={() => select(activeIndex + 1)}
              >
                <ChevronRight size={18} />
              </button>
            </div>
            <div className="couture-dots" aria-label="اختيار المنتج">
              {slides.map((slide, number) => (
                <button
                  type="button"
                  key={slide.id}
                  aria-label={`عرض المنتج ${number + 1} من ${count}`}
                  aria-pressed={number === activeIndex}
                  onClick={() => select(number)}
                >
                  <span />
                </button>
              ))}
            </div>
          </div>
        )}
        {collectionHref.startsWith("#") ? (
          <a className="couture-collection" href={collectionHref}>
            المجموعة كاملة
          </a>
        ) : (
          <Link
            prefetch={false}
            className="couture-collection"
            href={collectionHref}
            target={preview ? "_blank" : undefined}
            rel={preview ? "noopener noreferrer" : undefined}
          >
            المجموعة كاملة
          </Link>
        )}
      </div>
    </section>
  );
}
