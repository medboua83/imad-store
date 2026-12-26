import { productColorKey, type SiteContent } from "@imad-store/shared";
import type { Product } from "./api";

/** Automatic cutouts remember the original gallery image even if the gallery is reordered.
 * Older automatic visuals used the first image. A manual upload has no known source. */
export function heroProductHref(
  product: Pick<Product, "slug" | "images" | "variants" | "colorPhotos">,
  content: Pick<SiteContent, "heroLayout" | "heroAutoCutout">,
  visual?: { image: string; sourceImage?: string | null },
) {
  const path = `/products/${product.slug}`;
  const source = content.heroLayout !== "couture" || !visual ? product.images[0]
    : visual.sourceImage !== undefined ? visual.sourceImage
    : content.heroAutoCutout ? product.images[0] : null;
  if (!source || !product.images.includes(source)) return path;
  const matches = product.colorPhotos?.filter(link => link.image === source);
  if (matches?.length !== 1) return path;
  const variant = product.variants.find(v => productColorKey(v) === matches[0].colorKey);
  const color = variant?.color.trim();
  if (!color || color.startsWith("group:") || color.length > 80) return path;
  // The product route accepts a colour, not a colour name. Avoid ambiguous duplicate codes.
  if (product.variants.some(v => v.color.trim().toLowerCase() === color.toLowerCase()
      && productColorKey(v) !== matches[0].colorKey)) return path;
  return path + "?color=" + encodeURIComponent(color);
}

/** Stable product identities; never clone a product to fill a small selection. */
export function coutureIndex(index: number, count: number) {
  return count > 0 ? ((index % count) + count) % count : 0;
}
export function coutureSlots(active: number, count: number) {
  if (count < 1) return [];
  const centre = coutureIndex(active, count);
  return [
    { index: centre, slot: 0 },
    ...(count > 1 ? [{ index: coutureIndex(centre + 1, count), slot: -1 }] : []),
    ...(count > 2 ? [{ index: coutureIndex(centre - 1, count), slot: 1 }] : []),
  ];
}
