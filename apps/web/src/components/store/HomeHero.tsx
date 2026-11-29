"use client";
import { useBranding } from "@/components/BrandingProvider";
import { defaultStoreBranding } from "@imad-store/shared";

import Link from "next/link";
import { formatStoreMoney } from "@/lib/store-money";
import { useEffect, useId, useRef, useState, type ReactNode, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, ArrowUpLeft } from "lucide-react";
import { orbitPose, orbitFrames } from "@/lib/hero-orbit";
import { heroDisplayName } from "@/lib/hero-title";
import { ProductPhoto } from "./ProductPhoto";

export type HeroSlide = {
  id: string;
  images: string[];
  name: string;
  href: string;
  price?: number;
  compareAtPrice?: number;
  description?: string;
  colors?: { value: string; label: string }[];
};

/** Photo and merchandise copy always resolve from the same active slide. */
export function HomeHero({
  slides,
  children,
  brand,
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
  if (branding.name !== defaultStoreBranding.name) brand = branding.name;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(preview);
  const [hovered, setHovered] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [visible, setVisible] = useState(false);
  const [inView, setInView] = useState(false);
  const [hasAdvanced, setHasAdvanced] = useState(false);
  const hint = useId();
  const touch = useRef<{ id: number; x: number; y: number } | null>(null);
  const root = useRef<HTMLElement>(null);
  const activeIndex = index % Math.max(1, slides.length);
  const active = slides[activeIndex];
  const multiple = slides.length > 1;
  // Reserve the same caption space for every slide, including real promotions/text colours.
  const richCaption = slides.some(
    (slide) =>
      slide.price === undefined ||
      (slide.compareAtPrice !== undefined &&
        slide.price !== undefined &&
        slide.compareAtPrice > slide.price) ||
      slide.colors
        ?.slice(0, 4)
        .some((color) => !/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color.value)),
  );
  const stage = useRef<HTMLDivElement>(null);
  const direction = useRef(1);
  const previousIndex = useRef(activeIndex);
  const [stageWidth, setStageWidth] = useState(0);
  const [viewportClearance, setViewportClearance] = useState<number>();
  const [cardWidths, setCardWidths] = useState({ central: 0, supporting: 0 });
  const cardRatio = stageWidth < 640 ? (multiple ? 0.5 : 0.76) : multiple ? 0.36 : 0.44;
  const cards = slides.flatMap((slide, number) => {
    const slot =
      number === activeIndex
        ? 0
        : number === (activeIndex + 1) % slides.length
          ? 1
          : number === (activeIndex + slides.length - 1) % slides.length
            ? -1
            : null;
    return slot === null ? [] : [{ slide, slot }];
  });
  useEffect(() => {
    if (!stage.current) return;
    const element = stage.current;
    const update = () => {
      setStageWidth(element.clientWidth);
      const cards = [...element.querySelectorAll<HTMLElement>(".hero-orbit-card")];
      // Animated widths must not become the next resting geometry.
      if (cards.some((card) => card.getAnimations().length > 0)) return;
      const central = cards.find((card) => card.dataset.slot === "0");
      const supporting = cards.find((card) => card.dataset.slot !== "0");
      const next = {
        central: central ? parseFloat(getComputedStyle(central).width) : 0,
        supporting: supporting ? parseFloat(getComputedStyle(supporting).width) : 0,
      };
      setCardWidths((current) =>
        current.central === next.central && current.supporting === next.supporting ? current : next,
      );
    };
    const observer = new ResizeObserver(update);
    observer.observe(element);
    for (const card of element.querySelectorAll(".hero-orbit-card")) observer.observe(card);
    update();
    return () => observer.disconnect();
  }, [activeIndex, slides.length]);
  // Measure only chrome outside the photos, so resizing a photo cannot feed back
  // into this calculation. Scroll position never changes the first-screen budget.
  useEffect(() => {
    if (preview || !root.current) return;
    const element = root.current;
    const masthead = element.querySelector<HTMLElement>(".hero-editorial-masthead");
    const heading = element.querySelector<HTMLElement>(".hero-editorial-heading");
    const note = element.querySelector<HTMLElement>(".hero-editorial-note");
    const header = document.querySelector<HTMLElement>(".site-header");
    const dock = document.querySelector<HTMLElement>(".mobile-dock");
    const update = () => {
      const chrome = [masthead, heading, note].reduce(
        (total, part) => total + (part?.getBoundingClientRect().height ?? 0),
        0,
      );
      setViewportClearance(
        Math.ceil(
          element.getBoundingClientRect().top +
            window.scrollY +
            chrome +
            (dock?.getBoundingClientRect().height ?? 0) +
            28,
        ),
      );
    };
    const observer = new ResizeObserver(update);
    for (const part of [masthead, heading, note, header, dock]) if (part) observer.observe(part);
    window.addEventListener("resize", update);
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [preview]);
  useEffect(() => {
    const changed = previousIndex.current !== activeIndex;
    previousIndex.current = activeIndex;
    if (!changed || reducedMotion || !stage.current || !stageWidth) return;
    const animations = Array.from(
      stage.current.querySelectorAll<HTMLElement>(".hero-orbit-card"),
    ).map((card) =>
      card.animate(
        orbitFrames(
          Number(card.dataset.slot),
          direction.current,
          stageWidth,
          parseFloat(getComputedStyle(card).width),
          Number(card.dataset.slot) + direction.current === 0
            ? cardWidths.central || undefined
            : cardWidths.supporting || undefined,
        ),
        { duration: 1500, easing: "cubic-bezier(.22,.68,.2,1)" },
      ),
    );
    return () => animations.forEach((animation) => animation.cancel());
  }, [activeIndex, reducedMotion, stageWidth, cardWidths]);
  const playing =
    multiple && autoplay && !paused && !reducedMotion && !hovered && visible && inView;

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setReducedMotion(motion.matches);
    const updateVisibility = () => setVisible(!document.hidden);
    updateMotion();
    updateVisibility();
    motion.addEventListener("change", updateMotion);
    document.addEventListener("visibilitychange", updateVisibility);
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
            threshold: 0.25,
          });
    if (root.current && observer) observer.observe(root.current);
    return () => {
      motion.removeEventListener("change", updateMotion);
      document.removeEventListener("visibilitychange", updateVisibility);
      observer?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      direction.current = 1;
      setHasAdvanced(true);
      setIndex((current) => (current + 1) % slides.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [playing, slides.length]);

  // Warm only the next original while rotating; do not fetch every slide at startup.
  useEffect(() => {
    if (!playing || preview) return;
    const source = slides[(activeIndex + 1) % slides.length]?.images[0];
    if (!source) return;
    const nextPhoto = new window.Image();
    nextPhoto.decoding = "async";
    nextPhoto.fetchPriority = "low";
    nextPhoto.src = source;
  }, [activeIndex, playing, preview, slides]);

  // Replacing the play/pause SVG under the pointer can detach the mouseout target.
  // Check the actual pointer target as well, so hover never remains latched outside.
  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setHovered(false);
    };
    document.addEventListener("pointermove", outside, { passive: true });
    return () => document.removeEventListener("pointermove", outside);
  }, []);

  const move = (step: number) => {
    direction.current = step;
    setPaused(true);
    setHasAdvanced(true);
    setIndex((current) => (current + step + slides.length) % slides.length);
  };

  if (!active) return null;
  return (
    <section
      ref={root}
      className={`home-hero-carousel hero-editorial${minimalControls ? " hero-minimal" : ""}`}
      data-slide-count={slides.length}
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
      onPointerDownCapture={(event) => {
        if (event.pointerType !== "touch") return;
        setPaused(true);
        if (
          multiple &&
          event.target instanceof Element &&
          event.target.closest(".hero-visual") &&
          !event.target.closest("button, a")
        )
          touch.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
      }}
      onPointerUpCapture={(event) => {
        const start = touch.current;
        touch.current = null;
        if (!start || start.id !== event.pointerId) return;
        const dx = event.clientX - start.x,
          dy = event.clientY - start.y;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) move(dx < 0 ? 1 : -1);
      }}
      onPointerCancelCapture={() => {
        touch.current = null;
      }}
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch") setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={(event) => {
        if (event.target.matches(":focus-visible")) setPaused(true);
      }}
    >
      <p id={hint} className="sr-only">
        على الهاتف، يوقف اللمس العرض التلقائي ويمكن السحب على الصورة لتغيير المنتج. تظهر أزرار
        التنقل والإيقاف عند استخدامها بلوحة المفاتيح.
      </p>
      <div className="hero-editorial-masthead">
        <bdi>{brand}</bdi>
        <span>المختارات</span>
      </div>
      <div className="editorial-hero">
        <p className="hero-editorial-heading" dir="auto">
          {headline}
        </p>
        <div ref={stage} className="hero-orbit-stage" data-motion="circular-3d">
          {cards.map(({ slide, slot }) => (
            <article
              key={slide.id}
              className={`hero-orbit-card${slot === 0 ? " is-central" : " hero-supporting"}`}
              data-slot={slot}
              data-product-id={slide.id}
              aria-hidden={slot === 0 ? undefined : true}
              style={
                stageWidth
                  ? ({
                      ...orbitPose(
                        slot * 120,
                        stageWidth,
                        (slot === 0 ? cardWidths.central : cardWidths.supporting) ||
                          stageWidth * cardRatio,
                      ),
                      "--hero-arch-rise": `${((slot === 0 ? cardWidths.central : cardWidths.supporting) || stageWidth * cardRatio) / 2}px`,
                    } as CSSProperties)
                  : undefined
              }
            >
              <div className={slot === 0 ? "hero-visual" : "hero-supporting-visual"}>
                <ProductPhoto
                  images={slide.images}
                  name={slot === 0 ? slide.name : ""}
                  preload={slot === 0 && activeIndex === 0}
                  eager={slot === 0 && activeIndex !== 0}
                  sizes="(max-width: 639px) 50vw, 36vw"
                  className={
                    slot === 0
                      ? `hero-photo${hasAdvanced ? " hero-photo-arrival" : ""}`
                      : "hero-supporting-photo"
                  }
                />
              </div>
              {slot === 0 &&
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
                                  <i style={{ backgroundColor: color.value }} aria-hidden="true" />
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
          ))}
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
              aria-label={`المنتج ${activeIndex + 1} من ${slides.length}`}
            >
              {activeIndex + 1} / {slides.length}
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
                    aria-label={`عرض المنتج ${number + 1} من ${slides.length}`}
                    aria-pressed={number === activeIndex}
                    onClick={() => {
                      direction.current = number < activeIndex ? -1 : 1;
                      setPaused(true);
                      setHasAdvanced(true);
                      setIndex(number);
                    }}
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
