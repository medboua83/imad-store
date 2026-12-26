"use client";
import { BrandName } from "@/components/BrandingProvider";
import Image from "next/image";
import { useState } from "react";
export function ProductPhoto({
    images,
    name,
    className = "object-cover",
    sizes = "(max-width:767px) 100vw, (max-width:1023px) 50vw, 25vw",
    preload = false,
    eager = false,
    priority = "high",
    thumbnail = false,
    alternate = false,
}: {
    images: string[];
    name: string;
    className?: string;
    sizes?: string;
    preload?: boolean;
    eager?: boolean;
    priority?: "high" | "low";
    thumbnail?: boolean;
    alternate?: boolean;
}) {
    const [failed, setFailed] = useState<Set<string>>(() => new Set());
    const sources = thumbnail
        ? images.flatMap((source) => {
              const upload = /^\/uploads\/([a-f0-9]{64}\.webp)$/.exec(source);
              return upload ? [`/api/uploads/preview-v1/${upload[1]}`, source] : [source];
          })
        : images;
    const src = sources.find((src) => src && !failed.has(src));
    const [hovered, setHovered] = useState(false);
    return src ? (
        <>
            <Image
                src={src}
                onPointerEnter={
                    alternate
                        ? (event) => {
                              if (event.pointerType === "mouse") setHovered(true);
                          }
                        : undefined
                }
                onPointerLeave={alternate ? () => setHovered(false) : undefined}
                alt={name}
                fill
                sizes={sizes}
                className={className}
                preload={preload}
                loading={preload ? undefined : eager ? "eager" : "lazy"}
                fetchPriority={!preload && eager ? priority : undefined}
                onError={() =>
                    setFailed((previous) =>
                        previous.has(src) ? previous : new Set([...previous, src]),
                    )
                }
            />
            {hovered && images[1] && (src === images[0] || src === sources[0]) && (
                <span className="piece-alternate" aria-hidden="true">
                    <ProductPhoto
                        name=""
                        images={[images[1], images[0]]}
                        sizes={sizes}
                        thumbnail={thumbnail}
                    />
                </span>
            )}
        </>
    ) : (
        <span
            className="product-photo-placeholder"
            role={name ? "img" : undefined}
            aria-hidden={!name || undefined}
            aria-label={name ? `${name} — الصورة قيد التحضير` : undefined}
        >
            <BrandName original="IMAD" />
        </span>
    );
}
