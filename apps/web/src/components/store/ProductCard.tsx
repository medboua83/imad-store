import { CardActions } from "./CardActions";
import { formatStoreAmount } from "@/lib/store-money";
import { ProductPhoto } from "./ProductPhoto";
import Link from "next/link";
import { ArrowUpLeft } from "lucide-react";
import type { Product } from "@/lib/api";
import {
    cleanProductText,
    sellableVariants,
    orderedSizes,
    sizeKey,
    sizeLabel,
} from "@/lib/product-presentation";
import { catalogColorValues, productColorKey, quantityDiscounts } from "@imad-store/shared";
import { productDetailsHref } from "@/lib/catalog-return";

const squarePhotoCategories = new Set(["mens-clogs", "womens-shoes", "bags"]);

export function ProductCard({
    product: p,
    headingLevel = 2,
    eagerImage = false,
    thumbnail = true,
    preferredSize,
    preferredColor,
    returnTo,
    openInNewTab = false,
    framed = false,
}: {
    product: Product;
    headingLevel?: 2 | 3;
    eagerImage?: boolean;
    thumbnail?: boolean;
    preferredSize?: string;
    preferredColor?: string;
    returnTo?: string;
    openInNewTab?: boolean;
    framed?: boolean;
}) {
    const Heading = headingLevel === 3 ? "h3" : "h2";
    const name = p.nameAr || p.nameFr;
    const summary = framed
        ? cleanProductText(p.descriptionAr || p.descriptionFr || p.descriptionEn || "")
              .replace(/\s+/g, " ")
              .trim()
              .slice(0, 150)
        : "";
    const caption =
        summary && summary !== name ? summary : p.category?.nameAr || p.category?.nameFr || "";
    const preferredColors = preferredColor
        ? (catalogColorValues(preferredColor) ?? []).map((color) => color.toLowerCase())
        : undefined;
    const variants = sellableVariants(p.variants).filter(
        (v) =>
            (!preferredSize || sizeKey(v.size) === sizeKey(preferredSize)) &&
            (!preferredColors || preferredColors.includes(v.color.toLowerCase())),
    );
    const available = variants.some((v) => v.stock > 0);
    const offered = available ? variants.filter((v) => v.stock > 0) : variants;
    const colors = [...new Map(offered.map((v) => [v.color, v])).values()];
    const sizes = orderedSizes(offered).filter(Boolean);
    const selectedColorKey = preferredColor && offered[0] ? productColorKey(offered[0]) : undefined;
    const matchingPhoto = p.colorPhotos?.find(
        (entry) => entry.colorKey === selectedColorKey && p.images.includes(entry.image),
    )?.image;
    const photos = matchingPhoto
        ? [matchingPhoto, ...p.images.filter((image) => image !== matchingPhoto)]
        : p.images;
    const href = productDetailsHref(p.slug, preferredSize, returnTo, preferredColor);
    const linkTarget = openInNewTab ? { target: "_blank", rel: "noopener noreferrer" } : {};
    return (
        <article
            className={`catalog-card${framed ? " catalog-card-framed" : ""}`}
            data-photo-shape={
                squarePhotoCategories.has(p.category?.slug ?? "") ? "square" : undefined
            }
        >
            <Link
                {...linkTarget}
                prefetch={false}
                href={href}
                className="catalog-card-image"
                aria-label={`عرض تفاصيل ${name}`}
            >
                <ProductPhoto
                    images={photos}
                    name={name}
                    eager={eagerImage}
                    thumbnail={thumbnail}
                    alternate={framed && !preferredColor}
                />
                <span className={`stock-pill ${available ? "" : "stock-pill-empty"}`}>
                    {available
                        ? "متوفر الآن"
                        : preferredSize
                          ? "هذا المقاس غير متوفر"
                          : "نفدت الكمية"}
                </span>
                <span className="card-image-arrow" aria-hidden="true">
                    <ArrowUpLeft size={21} />
                </span>
            </Link>
            {framed && !openInNewTab && (
                <CardActions
                    name={name} slug={p.slug} reference={p.reference} photos={photos}
                    href={href} price={p.price} available={available}
                    colors={colors.map(v => v.colorNameAr || v.colorNameFr || v.colorNameEn).filter((v): v is string => !!v)}
                    sizes={sizes.map(sizeLabel)}
                />
            )}
            <div className="catalog-card-body">
                {p.reference && <p className="product-reference" dir="ltr">{p.reference}</p>}
                <p className="card-category">{p.category?.nameAr || p.category?.nameFr}</p>
                <div className="card-title-row">
                    <Heading>
                        <Link {...linkTarget} prefetch={false} href={href}>
                            {name}
                        </Link>
                    </Heading>
                    {framed && (
                        <p
                            className="card-description"
                            dir="auto"
                            aria-hidden={!caption || undefined}
                        >
                            {caption}
                        </p>
                    )}
                    <p className="card-price" dir="ltr">
                        {p.freeShipping && (
                            <span className="product-shipping-badge">توصيل مجاني</span>
                        )}
                        {p.compareAtPrice && p.compareAtPrice > p.price ? (
                            <del>{formatStoreAmount(p.compareAtPrice)} MAD</del>
                        ) : null}
                        <span className="product-current-price">
                            {formatStoreAmount(p.price)} <span>MAD</span>
                        </span>
                    </p>
                </div>
                <div className="product-option-preview" aria-label="خيارات المنتج">
                    {framed && colors.length > 0 && (
                        <span className="card-colors-heading">الألوان</span>
                    )}
                    {colors.slice(0, framed ? 4 : 2).map((v) => (
                        <span
                            key={v.color}
                            className="product-color-label"
                            title={v.colorNameAr || v.colorNameFr || v.color}
                        >
                            {/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(v.color) && (
                                <i style={{ backgroundColor: v.color }} aria-hidden="true" />
                            )}
                            <span className="product-color-name">
                                {v.colorNameAr || v.colorNameFr || v.color}
                            </span>
                        </span>
                    ))}
                    {colors.length > (framed ? 4 : 2) && (
                        <span>+{colors.length - (framed ? 4 : 2)}</span>
                    )}
                </div>
                {quantityDiscounts(p.price, p.quantityDiscounts)
                    .slice(0, 1)
                    .map((tier) => (
                        <p className="quantity-card-hint" key={tier.minQuantity}>
                            عرض {tier.minQuantity} قطع،{" "}
                            <bdi>
                                {formatStoreAmount(
                                    tier.totalPrice ?? tier.unitPrice * tier.minQuantity,
                                )}{" "}
                                MAD
                            </bdi>{" "}
                            للمجموع
                        </p>
                    ))}
                {sizes.length > 0 && (
                    <p className="product-size-preview">
                        المقاسات:{" "}
                        <bdi>
                            {sizes.slice(0, 4).map(sizeLabel).join(" · ")}
                            {sizes.length > 4 ? ` +${sizes.length - 4}` : ""}
                        </bdi>
                    </p>
                )}
                <div className="card-bottom">
                    <p className="variant-hint">
                        {colors.length} {colors.length === 1 ? "لون" : "ألوان"} · {offered.length}{" "}
                        {offered.length === 1 ? "خيار" : "خيارات"}
                    </p>
                    <Link {...linkTarget} prefetch={false} href={href} className="text-link">
                        اختيار التفاصيل <ArrowUpLeft size={16} aria-hidden="true" />
                    </Link>
                </div>
            </div>
        </article>
    );
}
