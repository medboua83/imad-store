"use client";

import { Heart, Eye, X, ArrowUpLeft } from "lucide-react";
import Link from "next/link";
import { useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ProductPhoto } from "./ProductPhoto";
import { formatStoreAmount } from "@/lib/store-money";

type Saved = { slug: string; name: string };
const key = "store:saved-products:v1";
let temporary: string | undefined;
function read() {
  try {
    return temporary ?? localStorage.getItem(key) ?? "[]";
  } catch {
    return temporary ?? "[]";
  }
}
function parse(raw: string): Saved[] {
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data)
      ? data.filter((v) => typeof v?.slug === "string" && typeof v.name === "string")
      : [];
  } catch {
    return [];
  }
}
function toggle({ slug, name }: Saved) {
  const list = parse(read());
  const value = JSON.stringify(
    list.some((i) => i.slug === slug)
      ? list.filter((i) => i.slug !== slug)
      : [{ slug, name }, ...list],
  );
  try {
    localStorage.setItem(key, value);
    temporary = undefined;
  } catch {
    temporary = value;
  }
  window.dispatchEvent(new Event(key));
}
function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener(key, update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener(key, update);
  };
}
function useSaved() {
  return parse(useSyncExternalStore(subscribe, read, () => "[]"));
}

function Panel({
  label,
  trigger,
  children,
  kind,
}: {
  label: string;
  trigger: ReactNode;
  children: ReactNode;
  kind: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={kind}
        aria-haspopup="dialog"
        aria-label={label}
        onClick={() => {
          setOpen(true);
          ref.current?.showModal();
        }}
      >
        {trigger}
      </button>
      <dialog
        className="piece-panel"
        ref={ref}
        aria-labelledby={id}
        onClose={() => setOpen(false)}
        closedby="any"
      >
        <div className="piece-content">
          <header>
            <strong id={id}>{label}</strong>
            <button type="button" aria-label="إغلاق" onClick={() => ref.current?.close()}>
              <X size={20} />
            </button>
          </header>
          {open && children}
        </div>
      </dialog>
    </>
  );
}
export function SavedProducts() {
  const list = useSaved();
  return (
    <Panel
      label={"المفضلة (" + list.length + ")"}
      kind="saved-toggle"
      trigger={
        <>
          <Heart size={18} fill={list.length ? "currentColor" : "none"} />
          <span>المفضلة</span>
          {list.length || null}
        </>
      }
    >
      {list.length ? (
        list.map((item) => (
          <div className="saved-row" key={item.slug}>
            <Link prefetch={false} href={"/products/" + encodeURIComponent(item.slug)}>
              {item.name} <ArrowUpLeft size={16} />
            </Link>
            <button
              type="button"
              aria-label={"إزالة " + item.name + " من المفضلة"}
              onClick={() => toggle(item)}
            >
              <X size={18} />
            </button>
          </div>
        ))
      ) : (
        <p>اضغطوا على القلب لحفظ القطع المفضلة على هذا الجهاز.</p>
      )}
    </Panel>
  );
}

export function CardActions({
  slug,
  name,
  photos,
  href,
  price,
  reference,
  colors,
  sizes,
  available,
}: Saved & {
  photos: string[];
  href: string;
  price: number;
  reference?: string | null;
  colors: string[];
  sizes: string[];
  available: boolean;
}) {
  const saved = useSaved().some((item) => item.slug === slug);
  return (
    <div className="piece-actions">
      <button
        type="button"
        aria-label={"حفظ " + name + " في المفضلة"}
        aria-pressed={saved}
        onClick={() => toggle({ slug, name })}
      >
        <Heart size={18} fill={saved ? "currentColor" : "none"} />
      </button>
      <Panel label={"نظرة سريعة · " + name} kind="quick-look" trigger={<Eye size={19} />}>
        <div className="piece-picture">
          <ProductPhoto images={photos} name={name} sizes="400px" eager />
        </div>
        <div className="piece-meta">
          <bdi>{reference}</bdi>
          <strong dir="ltr">{formatStoreAmount(price)} MAD</strong>
        </div>
        {!available ? (
          <p>غير متوفر حالياً</p>
        ) : (
          <>
            {!!colors.length && <p>الألوان · {colors.join("، ")}</p>}
            {!!sizes.length && (
              <p>
                المقاسات · <bdi dir="ltr">{sizes.join(" · ")}</bdi>
              </p>
            )}
          </>
        )}
        <Link className="btn-primary" href={href} prefetch={false}>
          عرض التفاصيل <ArrowUpLeft size={17} />
        </Link>
      </Panel>
    </div>
  );
}
