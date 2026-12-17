import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { cartStorage, recoverCart } from "../lib/cart-recovery";
import { isAmbiguousSize, priceCart, productVariantImages, type QuantityDiscount } from "@imad-store/shared";
import { getProduct, ProductVariant, Product } from "../lib/api";
import { metaAddToCart } from "../lib/meta-pixel";
import { trackCart } from "../lib/store-analytics";

export interface CartItem {
    variantId: string;
    productId: string;
    productSlug: string;
    nameFr: string;
    nameAr: string;
    nameEn: string;
    image: string;
    images?: string[];
    colorNameFr: string;
    colorNameAr: string;
    colorNameEn: string;
    size?: string;
    price: number;
    quantityDiscounts?: QuantityDiscount[];
    freeShipping?: boolean;
    quantity: number;
    stock: number;
}

interface CartStore {
    items: CartItem[];
    cartRecovered: boolean;
    dismissRecovery: () => void;
    isOpen: boolean;
    openCart: () => void;
    closeCart: () => void;
    addItem: (product: Product, variant: ProductVariant, quantity?: number) => void;
    removeItem: (variantId: string) => void;
    updateQty: (variantId: string, quantity: number) => void;
    refreshCart: () => Promise<boolean>;
    clearCart: () => void;
    total: () => number;
    itemCount: () => number;
}

export const useCartStore = create<CartStore>()(
    persist(
        (set, get) => {
            let sequence = 0;
            const applied = new Map<string, number>();
            return {
                items: [],
                cartRecovered: false,
                dismissRecovery: () => set({ cartRecovered: false }),
                isOpen: false,
                openCart: () => set({ isOpen: true }),
                closeCart: () => set({ isOpen: false }),

                addItem: (product, variant, quantity = 1) => {
                    if (
                        !Number.isFinite(quantity) ||
                        quantity < 1 ||
                        variant.stock < 1 ||
                        isAmbiguousSize(variant.size)
                    )
                        return;
                    const before = get().items.find((i) => i.variantId === variant.id)?.quantity ?? 0;
                    applied.set(variant.id, ++sequence);
                    set((state) => {
                        const existing = state.items.find((i) => i.variantId === variant.id);
                        if (existing) {
                            return {
                                items: state.items.map((i) =>
                                    i.variantId === variant.id
                                        ? {
                                              ...i,
                                              stock: variant.stock,
                                              price: product.price,
                                              quantityDiscounts: product.quantityDiscounts ?? [],
                                              freeShipping: Boolean(product.freeShipping),
                                              image: productVariantImages(product, variant)[0] ?? "",
                                              images: productVariantImages(product, variant),
                                              quantity: Math.min(
                                                  variant.stock,
                                                  i.quantity + Math.floor(quantity),
                                              ),
                                          }
                                        : i,
                                ),
                                isOpen: true,
                            };
                        }
                        const newItem: CartItem = {
                            variantId: variant.id,
                            productId: product.id,
                            productSlug: product.slug,
                            nameFr: product.nameFr,
                            nameAr: product.nameAr,
                            nameEn: product.nameEn,
                            image: productVariantImages(product, variant)[0] ?? "",
                            images: productVariantImages(product, variant),
                            colorNameFr: variant.colorNameFr,
                            colorNameAr: variant.colorNameAr,
                            colorNameEn: variant.colorNameEn,
                            size: variant.size,
                            price: product.price,
                            quantityDiscounts: product.quantityDiscounts ?? [],
                            freeShipping: Boolean(product.freeShipping),
                            quantity: Math.min(variant.stock, Math.floor(quantity)),
                            stock: variant.stock,
                        };
                        return { items: [...state.items, newItem], isOpen: true };
                    });
                    const items = get().items;
                    const added = (items.find((i) => i.variantId === variant.id)?.quantity ?? 0) - before;
                    if (added > 0) {
                        trackCart(product.slug);
                        try {
                            const line = priceCart(items).lines.find(({ item }) => item.variantId === variant.id);
                            if (line) metaAddToCart(product.slug, added, line.unitPrice * added);
                        } catch {
                            // Optional conversion reporting must not change the cart.
                        }
                    }
                },

                removeItem: (variantId) => {
                    applied.delete(variantId);
                    set((state) => ({
                        items: state.items.filter((i) => i.variantId !== variantId),
                    }));
                },

                updateQty: (variantId, quantity) => {
                    if (!Number.isFinite(quantity)) return;
                    if (quantity <= 0) {
                        get().removeItem(variantId);
                        return;
                    }
                    set((state) => ({
                        items: state.items.map((i) =>
                            i.variantId === variantId
                                ? { ...i, quantity: Math.min(i.stock || 0, Math.floor(quantity)) }
                                : i,
                        ),
                    }));
                },

                refreshCart: async () => {
                    const request = ++sequence;
                    const before = get().items;
                    const products = new Map(
                        await Promise.all(
                            [...new Set(before.map((i) => i.productSlug))].map(async (slug) => {
                                try {
                                    return [slug, await getProduct(slug)] as const;
                                } catch (error) {
                                    if (
                                        (error as { response?: { status: number } }).response
                                            ?.status === 404
                                    )
                                        return [slug, null] as const;
                                    throw error;
                                }
                            }),
                        ),
                    );
                    let changed = false;
                    set((state) => ({
                        items: state.items.map((item) => {
                            if (!products.has(item.productSlug)) return item;
                            // New successful reads and explicit re-additions supersede this snapshot.
                            if (request < (applied.get(item.variantId) ?? 0)) return item;
                            applied.set(item.variantId, request);
                            const product = products.get(item.productSlug),
                                variant = product?.variants.find((v) => v.id === item.variantId);
                            const stock =
                                    variant && !isAmbiguousSize(variant.size) ? variant.stock : 0,
                                price = product?.price ?? item.price;
                            const quantity = Math.min(item.quantity, stock);
                            if (
                                price !== item.price ||
                                JSON.stringify(product?.quantityDiscounts ?? []) !==
                                    JSON.stringify(item.quantityDiscounts ?? []) ||
                                quantity !== item.quantity ||
                                stock === 0 ||
                                (product?.nameFr ?? item.nameFr) !== item.nameFr ||
                                (product?.nameAr ?? item.nameAr) !== item.nameAr ||
                                (product?.nameEn ?? item.nameEn) !== item.nameEn ||
                                (variant?.size ?? "") !== (item.size ?? "") ||
                                (variant?.colorNameFr ?? item.colorNameFr) !== item.colorNameFr ||
                                (variant?.colorNameAr ?? item.colorNameAr) !== item.colorNameAr ||
                                (variant?.colorNameEn ?? item.colorNameEn) !== item.colorNameEn ||
                                Boolean(product?.freeShipping) !== Boolean(item.freeShipping)
                            )
                                changed = true;
                            return {
                                ...item,
                                nameFr: product?.nameFr ?? item.nameFr,
                                nameAr: product?.nameAr ?? item.nameAr,
                                nameEn: product?.nameEn ?? item.nameEn,
                                price,
                                quantityDiscounts: product?.quantityDiscounts ?? [],
                                stock,
                                quantity,
                                size: variant?.size ?? item.size,
                                colorNameFr: variant?.colorNameFr ?? item.colorNameFr,
                                colorNameAr: variant?.colorNameAr ?? item.colorNameAr,
                                colorNameEn: variant?.colorNameEn ?? item.colorNameEn,
                                freeShipping: Boolean(product?.freeShipping),
                                image: product ? (productVariantImages(product, variant)[0] ?? "") : item.image,
                                images: product ? productVariantImages(product, variant) : item.images,
                            };
                        }),
                    }));
                    return changed;
                },
                clearCart: () => {
                    applied.clear();
                    set({ items: [], isOpen: false });
                },
                total: () => priceCart(get().items).subtotal,
                itemCount: () => get().items.reduce((acc, i) => acc + i.quantity, 0),
            };
        },
        {
            name: "imad-store-cart",
            storage: createJSONStorage(() => cartStorage),
            partialize: (state) => ({ items: state.items }),
            merge: (saved, current) => {
                const restored = recoverCart(saved);
                return { ...current, items: restored.items, cartRecovered: restored.recovered };
            },
            // Rehydrate after React attaches to the identical empty server snapshot.
            skipHydration: true,
        },
    ),
);
