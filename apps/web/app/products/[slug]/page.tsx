import { formatStoreAmount } from "@/lib/store-money";
import { publicBranding } from "@/lib/server-api";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ProductPresentation } from "@/components/store/ProductPresentation";
import { Suspense } from "react";
import { ProductSuggestions } from "@/components/store/ProductSuggestions";
import { ArrowRight, PackageCheck, Truck } from "lucide-react";
import Link from "next/link";
import { publicProduct, publicSettings, requestSiteOrigin } from "@/lib/server-api";
import { productDescription, descriptionBlocks, sellableVariants, orderedSizes, sizeKey, sizeLabel } from "@/lib/product-presentation";
import { ProductShare } from "@/components/store/ProductShare";
import { productShareMetadata } from "@/lib/share-metadata";
import { shippingFee, catalogColorValues, isAmbiguousSize, publicProductInformation } from "@imad-store/shared";
import { catalogReturnPath, productDetailsHref } from "@/lib/catalog-return";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await publicProduct(slug);
  if (!product) notFound();
  return productShareMetadata(product, await requestSiteOrigin(), await publicBranding());
}
export default async function ProductPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const product = await publicProduct(slug);
  if (!product) notFound();
  const origin = await requestSiteOrigin();
  const name = product.nameAr || product.nameFr;
  const variants = sellableVariants(product.variants);
  const raw = await searchParams;
  const returnTo = catalogReturnPath(raw.returnTo);
  const requestedSize = typeof raw.size === "string" && raw.size.length <= 40 && !isAmbiguousSize(raw.size) ? raw.size : undefined;
  const requestedColor = typeof raw.color === "string" && catalogColorValues(raw.color) ? raw.color : undefined;
  const requestedColors = requestedColor ? catalogColorValues(requestedColor)!.map(color => color.toLowerCase()) : [];
  const hasRequestedOptions = Boolean(raw.size || raw.color);
  const matchingVariant = variants.find((v) => v.stock > 0 &&
    (!raw.size || (requestedSize !== undefined && sizeKey(v.size) === sizeKey(requestedSize))) &&
    (!raw.color || requestedColors.includes(v.color.toLowerCase())));
  const optionsUnavailable = hasRequestedOptions && !matchingVariant;
  const initialVariant = matchingVariant ?? (!hasRequestedOptions ? variants[0] : undefined);
  const inStock = variants.some((v) => v.stock > 0);
  const settings = await publicSettings();
  const delivery = shippingFee(product.price, [{ quantity: 1, freeShipping: product.freeShipping }], settings);
  const description = productDescription(product);
  const information = publicProductInformation(product.productInformation);
  const colors = [...new Set(variants.map(v => v.colorNameAr || v.colorNameFr || v.colorNameEn).filter(Boolean))];
  const sizes = orderedSizes(variants).filter(Boolean);
  const structured = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description,
    image: product.images.map((image) => new URL(image, origin).toString()),
    sku: product.reference || variants.find(v => v.stock > 0)?.sku || variants[0]?.sku,
    offers: {
      "@type": "Offer",
      price: product.price,
      priceCurrency: "MAD",
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: new URL(`/products/${slug}`, origin).toString(),
    },
  };
  return (
    <section className="page-shell product-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structured).replace(/</g, "\\u003c"),
        }}
      />
      <nav aria-label="مسار التصفح" className="mb-7 product-breadcrumb">
        <Link className={returnTo ? "product-catalog-return" : "underline"} href={returnTo || "/shop"}>
          {returnTo && <ArrowRight size={17} aria-hidden="true" />}
          {returnTo ? "العودة إلى النتائج" : "المتجر"}
        </Link>{" "}
        / {name}
      </nav>
      <ProductPresentation
        key={`${product.id}:${requestedSize || ""}:${requestedColor || ""}:${optionsUnavailable}`}
        product={product}
        initialVariant={initialVariant}
        identity={
          <div className="product-identity">
            <div className="product-heading-tools">
              <Link
                className="product-category-label"
                href={`/shop?category=${product.category.slug}`}
              >
                {product.category.nameAr || product.category.nameFr}
              </Link>
              <ProductShare key={product.id} name={name}
                url={new URL(product.reference ? `/p/${product.reference}` : `/products/${encodeURIComponent(product.slug)}`, origin).href} />
            </div>
            <h1>{name}</h1>
            {product.reference && <p className="product-reference">المرجع: <bdi>{product.reference}</bdi></p>}
            <div className="product-price-row">
              {product.compareAtPrice && product.compareAtPrice > product.price ? (
                <del>{formatStoreAmount(product.compareAtPrice)} MAD</del>
              ) : null}
              <p dir="ltr">
                {formatStoreAmount(product.price)} <span>MAD</span>
              </p>
              <span className="product-stock-label">
                {inStock ? "متوفر الآن" : "غير متوفر حالياً"}
              </span>
            </div>
            <div className="product-service-note">
              <PackageCheck size={17} aria-hidden="true" />
              <span>
                {delivery === 0 ? "التوصيل مجاني لهذا المنتج" : delivery > 0 ? (
                  <>التوصيل <bdi dir="ltr">{formatStoreAmount(delivery)} MAD</bdi> · مجاني ابتداءً من <bdi dir="ltr">{formatStoreAmount(settings.freeShippingMin)} MAD</bdi></>
                ) : "تظهر رسوم التوصيل في السلة"}
                {!settings.codEnabled && " · راجعوا طرق الدفع المتاحة مع المتجر"}
              </span>
            </div>
          </div>
        }
        unavailable={optionsUnavailable ? (
            <div className="product-size-unavailable" role="status" aria-label={raw.color ? "الخيار المطلوب" : "المقاس المطلوب"}>
              <p>{raw.color
                ? "الخيار المطلوب غير متوفر حالياً. راجعوا الألوان والمقاسات الأخرى قبل الإضافة."
                : "المقاس المطلوب غير متوفر حالياً. راجعوا المقاسات الأخرى قبل الإضافة."}</p>
              <Link href={productDetailsHref(product.slug, undefined, returnTo)} prefetch={false}>
                {raw.color ? "عرض الخيارات الأخرى" : "عرض المقاسات الأخرى"}
              </Link>
            </div>
        ) : null}
      >
          <div className="product-information">
            <details open>
              <summary>تفاصيل القطعة</summary>
              <dl className="product-facts">
                <div><dt>الفئة</dt><dd>{product.category.nameAr || product.category.nameFr}</dd></div>
                {!!colors.length && <div><dt>الألوان</dt><dd>{colors.join(" · ")}</dd></div>}
                {!!sizes.length && <div><dt>المقاسات</dt><dd><bdi>{sizes.map(sizeLabel).join(" · ")}</bdi></dd></div>}
              </dl>
              {information && [information.composition, information.fit, information.care].some(value => value?.trim()) && <dl className="product-facts product-information-facts">
                {information.composition?.trim() && <div><dt>الخامة والتركيب</dt><dd dir="auto">{information.composition}</dd></div>}
                {information.fit?.trim() && <div><dt>القصة والتفاصيل</dt><dd dir="auto">{information.fit}</dd></div>}
                {information.care?.trim() && <div><dt>العناية بالقطعة</dt><dd dir="auto">{information.care}</dd></div>}
              </dl>}
              {descriptionBlocks(description).map((block, index) => block.type === "list" ? (
                <ul key={index} className="product-description-list" dir="auto">
                  {block.lines.map((line, item) => <li key={item}>{line}</li>)}
                </ul>
              ) : <p key={index} className="product-description" dir="auto">{block.lines[0]}</p>)}
            </details>
            <details>
              <summary>التوصيل والاستبدال</summary>
              <p>{product.freeShipping ? "التوصيل مجاني عند إضافة هذا المنتج إلى السلة." : `رسوم التوصيل ${formatStoreAmount(settings.shippingCost)} MAD، وتصبح مجانية من ${formatStoreAmount(settings.freeShippingMin)} MAD أو عند إضافة منتج مؤهل.`}</p>
              {settings.deliveryMaxDays && <p>التوصيل خلال {settings.deliveryMaxDays} أيام كحد أقصى.</p>}
              {settings.returnWindowDays && <p>طلب الاستبدال أو الإرجاع خلال {settings.returnWindowDays} أيام من الاستلام.</p>}
              {settings.returnFeePayer === "STORE" && <p>يتحمل المتجر رسوم الشحن الخاصة بالإرجاع.</p>}
              {settings.returnFeePayer === "DELIVERY_TRY_ON" && <p>الإرجاع المؤكد أثناء التجربة عند التسليم على حساب المتجر. بعد الدفع ومغادرة المندوب، يتحمل العميل رسوم الإرجاع ضمن المدة المحددة.</p>}
              <p>تُحسب الرسوم النهائية في ملخص الطلب. راجعوا آجال التوصيل وشروط الاستبدال والإرجاع قبل تأكيد طلبكم.</p>
              <nav aria-label="معلومات التوصيل والاستبدال">
                <Link href="/delivery">
                  <Truck size={17} aria-hidden="true" />
                  معلومات التوصيل
                </Link>
                <Link href="/returns">الاستبدال والإرجاع</Link>
              </nav>
            </details>
          </div>
      </ProductPresentation>
      <Suspense fallback={null}><ProductSuggestions slug={slug} /></Suspense>
    </section>
  );
}
