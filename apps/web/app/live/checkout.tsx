"use client";
import { useEffect, useRef, useState } from "react";
import { isAxiosError } from "axios";
import {
  canonicalShippingCity,
  normalizeShippingPhone,
  priceCart,
  productVariantImages,
  shippingFee,
} from "@imad-store/shared";
import {
  createOrder,
  getProduct,
  getSettings,
  type AdminOrder,
  type GuestCheckoutPayload,
} from "@/lib/api";
import type { LivePin } from "@/lib/live-shopping";
import type { CartItem } from "@/store/cart.store";
import { useShipping } from "@/hooks/useShipping";
import { CheckoutCityInput } from "../checkout/city-input";
import { formatCheckoutPhone } from "../checkout/phone-input";
import { CheckoutReview } from "@/components/store/CheckoutReview";
import { OrderReceipt } from "@/components/store/OrderReceipt";
import { formatStoreAmount } from "@/lib/store-money";
import { metaPurchase } from "@/lib/meta-pixel";

export default function LiveCheckout({ pin, onClose }: { pin: LivePin; onClose: () => void }) {
  const [product, setProduct] = useState(pin.product),
    [variantId, setVariantId] = useState("");
  const [quantity, setQuantity] = useState(1),
    [review, setReview] = useState(false),
    [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ fullName: "", phone: "", city: "", address: "" });
  const [message, setMessage] = useState(""),
    [receipt, setReceipt] = useState<AdminOrder | null>(null);
  const [uncertain, setUncertain] = useState(false);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (
        e.key === "Escape" &&
        !e.defaultPrevented &&
        !busy &&
        !uncertain &&
        e.target instanceof HTMLElement &&
        panel.current?.contains(e.target) &&
        !e.target.closest("dialog")
      ) {
        e.preventDefault();
        onClose();
      }
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [busy, uncertain, onClose]);
  const submitting = useRef(false),
    attempt = useRef<{ key: string; payload: GuestCheckoutPayload } | null>(null);
  const variant = product.variants.find((v) => v.id === variantId);
  const image = variant
    ? (productVariantImages(product, variant)[0] ?? product.images[0])
    : product.images[0];
  const items: CartItem[] = variant
    ? [
        {
          productId: product.id,
          productSlug: product.slug,
          variantId: variant.id,
          nameFr: product.nameFr,
          nameAr: product.nameAr,
          nameEn: product.nameEn,
          price: product.price,
          quantityDiscounts: product.quantityDiscounts,
          freeShipping: product.freeShipping,
          colorNameFr: variant.colorNameFr,
          colorNameAr: variant.colorNameAr,
          colorNameEn: variant.colorNameEn,
          size: variant.size,
          stock: variant.stock,
          image,
          images: [image],
          quantity,
        },
      ]
    : [];
  const subtotal = priceCart(items).subtotal,
    shipping = useShipping(subtotal, items);
  function field(name: keyof typeof form, value: string) {
    setForm((v) => ({ ...v, [name]: value }));
    setReview(false);
    setMessage("");
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting.current) return;
    if (!uncertain) {
      if (!variant || variant.stock < quantity) {
        setMessage("اختاروا لوناً ومقاساً بكمية متوفرة.");
        return;
      }
      if (
        form.fullName.trim().length < 3 ||
        !normalizeShippingPhone(formatCheckoutPhone(form.phone)) ||
        !canonicalShippingCity(form.city) ||
        form.address.trim().length < 5 ||
        form.address.trim().length > 124
      ) {
        setMessage("تحققوا من الاسم ورقم الهاتف المغربي والمدينة والعنوان الكامل.");
        return;
      }
      if (!shipping.settings || shipping.total === null) {
        setMessage("تعذر تحميل رسوم التوصيل. أعيدوا المحاولة.");
        return;
      }
      if (Date.now() >= new Date(pin.expiresAt).getTime()) {
        setMessage("انتهت مهلة الاختيار. أغلقوا هذا الطلب واختاروا المنتج مجدداً.");
        return;
      }
      if (!review) {
        setReview(true);
        requestAnimationFrame(() => document.getElementById("checkout-final-review")?.focus());
        return;
      }
    }
    submitting.current = true;
    setBusy(true);
    setMessage("");
    try {
      if (!attempt.current) {
        const [fresh, settings] = await Promise.all([getProduct(product.slug), getSettings()]);
        const chosen = fresh.variants.find((v) => v.id === variantId);
        if (!chosen || chosen.stock < quantity) {
          setProduct(fresh);
          setReview(false);
          setMessage("تغير المخزون. راجعوا الكمية أو الاختيار.");
          return;
        }
        const freshSubtotal = priceCart([
          { ...items[0], price: fresh.price, quantityDiscounts: fresh.quantityDiscounts },
        ]).subtotal;
        const freshTotal =
          freshSubtotal +
          shippingFee(freshSubtotal, [{ freeShipping: fresh.freeShipping, quantity }], settings);
        if (
          Math.abs(freshTotal - shipping.total!) > 0.005 ||
          settings.directSiteConfirmation !== shipping.settings?.directSiteConfirmation
        ) {
          setProduct(fresh);
          await shipping.retry();
          setReview(false);
          setMessage("تغير السعر أو التوصيل أو طريقة التأكيد. راجعوا الملخص مجدداً.");
          return;
        }
        attempt.current = {
          key: crypto.randomUUID(),
          payload: {
            liveCheckoutToken: pin.token,
            paymentMethod: "COD",
            ...(settings.directSiteConfirmation ? { confirmationMode: "SITE" } : {}),
            aiServiceConsent: false,
            expectedTotal: freshTotal,
            customer: {
              fullName: form.fullName.trim(),
              phone: formatCheckoutPhone(form.phone).replace(/[\s().-]/g, ""),
              city: canonicalShippingCity(form.city)!,
              region: canonicalShippingCity(form.city)!,
              street: form.address.trim(),
            },
            items: [{ productId: product.id, variantId, quantity }],
          },
        };
      }
      const result = await createOrder(attempt.current.payload, attempt.current.key);
      if (!result?.id) throw new Error("Receipt unavailable");
      setReceipt(result);
      setUncertain(false);
      metaPurchase(result.id, result.totalAmount);
    } catch (error) {
      const definitive =
        isAxiosError(error) &&
        error.response &&
        error.response.status >= 400 &&
        error.response.status < 500;
      if (definitive) {
        attempt.current = null;
        setUncertain(false);
        setReview(false);
      } else if (attempt.current) setUncertain(true);
      setMessage(
        definitive
          ? "تعذر تأكيد الطلب. راجعوا المخزون والمبلغ ومهلة الاختيار ثم أعيدوا المحاولة."
          : attempt.current
            ? "لم يصل تأكيد الحفظ بعد. أعيدوا التحقق بنفس الطلب؛ لا تنشئوا طلباً آخر."
            : "تعذر تحديث البيانات. أعيدوا المحاولة.",
      );
    } finally {
      setBusy(false);
      submitting.current = false;
    }
  }
  return (
    <section
      className="live-checkout"
      ref={panel}
      id="live-checkout"
      tabIndex={-1}
      aria-labelledby="live-order-title"
    >
      <div className="live-checkout-heading">
        <div>
          <p className="live-eyebrow">اختياركم محفوظ لمدة 20 دقيقة</p>
          <h2 id="live-order-title">طلب {product.nameAr || product.nameFr}</h2>
        </div>
        {!receipt && (
          <button
            type="button"
            className="live-secondary"
            disabled={busy || uncertain}
            onClick={onClose}
          >
            إغلاق الطلب
          </button>
        )}
      </div>
      <p>
        هذا الطلب يخص المنتج الذي اخترتموه، حتى لو عرض البائع منتجاً آخر. السعر والمخزون يتحققان عند
        التأكيد. سلتكم الأخرى تبقى كما هي.
      </p>
      {receipt ? (
        <>
          <OrderReceipt order={receipt} />
          <p role="status">
            تم تسجيل الطلب رقم <bdi>{receipt.id.slice(-8).toUpperCase()}</bdi>.
          </p>
          <button className="live-secondary" onClick={onClose}>
            متابعة البث
          </button>
        </>
      ) : (
        <form onSubmit={submit}>
          <fieldset disabled={busy || uncertain} className="live-order-fields">
            <legend>اختيار المنتج والتوصيل</legend>
            <div className="live-field">
              <label htmlFor="live-variant">اللون والمقاس</label>
              <select
                id="live-variant"
                value={variantId}
                required
                onChange={(e) => {
                  setVariantId(e.target.value);
                  setReview(false);
                }}
              >
                <option value="">اختاروا…</option>
                {product.variants.map((v) => (
                  <option key={v.id} value={v.id} disabled={v.stock <= 0}>
                    {[v.colorNameAr || v.colorNameFr, v.size, v.stock <= 0 ? "نفد المخزون" : ""]
                      .filter(Boolean)
                      .join(" · ")}
                  </option>
                ))}
              </select>
            </div>
            <label>
              الكمية
              <input
                type="number"
                min="1"
                max={Math.max(1, Math.min(99, variant?.stock ?? 1))}
                value={quantity}
                required
                onChange={(e) => {
                  setQuantity(Number(e.target.value));
                  setReview(false);
                }}
              />
            </label>
            <label>
              الاسم الكامل
              <input
                autoComplete="name"
                required
                minLength={3}
                maxLength={120}
                value={form.fullName}
                onChange={(e) => field("fullName", e.target.value)}
              />
            </label>
            <label>
              الهاتف
              <input
                type="tel"
                autoComplete="tel"
                dir="ltr"
                inputMode="tel"
                required
                maxLength={30}
                value={form.phone}
                onChange={(e) => field("phone", e.target.value)}
              />
            </label>
            <div className="live-field">
              <label htmlFor="checkout-city">المدينة</label>
              <CheckoutCityInput
                value={form.city}
                onChange={(value) => field("city", value)}
                onBlur={() => {}}
                disabled={busy || uncertain}
                invalid={false}
              />
            </div>
            <label>
              العنوان الكامل
              <input
                autoComplete="street-address"
                required
                minLength={5}
                maxLength={124}
                value={form.address}
                onChange={(e) => field("address", e.target.value)}
              />
            </label>
          </fieldset>
          {shipping.error && (
            <p role="alert">
              تعذر تحميل التوصيل.{" "}
              <button type="button" onClick={() => void shipping.retry()}>
                إعادة المحاولة
              </button>
            </p>
          )}
          {review && (
            <CheckoutReview
              customer={form}
              items={items}
              subtotal={subtotal}
              shipping={shipping}
              direct={shipping.settings?.directSiteConfirmation === true}
              disabled={busy || uncertain}
              onEdit={() => setReview(false)}
            />
          )}
          <p className="live-total">
            الإجمالي مع التوصيل{" "}
            <strong dir="ltr">
              {shipping.total === null ? "—" : `${formatStoreAmount(shipping.total)} MAD`}
            </strong>
          </p>
          {message && (
            <p className="live-notice" role="alert">
              {message}
            </p>
          )}
          <button className="live-button" disabled={busy || shipping.total === null}>
            {busy
              ? "جارٍ التحقق…"
              : uncertain
                ? "التحقق من نفس الطلب"
                : review
                  ? "أؤكد طلبي"
                  : "مراجعة طلبي"}
          </button>
          <p className="live-small">
            الدفع عند الاستلام. تأكيد الطلب حسب إعدادات المتجر.{" "}
            <a href="/terms" target="_blank" rel="noopener noreferrer">
              الشروط
            </a>{" "}
            ·{" "}
            <a href="/privacy" target="_blank" rel="noopener noreferrer">
              الخصوصية
            </a>
          </p>
        </form>
      )}
    </section>
  );
}
