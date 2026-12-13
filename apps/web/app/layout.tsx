import { demonstrationEnabled } from "@/lib/demonstration";
import { BrandingProvider } from "@/components/BrandingProvider";
import { publicBranding } from "@/lib/server-api";
import type { Metadata } from "next";
import "./globals.css";
import "./storefront.css";
import "./checkout.css";
import "./footer.css";
import "./header.css";
import "./product.css";
import "./design-polish.css";
import "./shop-polish.css";
import "./gold-theme.css";
import "./photo-presentation.css";
import "./quantity-offers.css";
import "./product-compact.css";
import "./recommendations.css";
import "./store-refinements.css";
import "./home-polish.css";
import "./catalog-product-polish.css";
import "./branding.css";
import "./home-editorial.css";
import "./framed-product-cards.css";
import "./storefront-harmony.css";
import "./merchant-mobile.css";
import "./fashion.css";
import { Providers } from "@/components/Providers";
import StoreLayoutWrapper from "@/components/layout/StoreLayoutWrapper";

import { normalizeMetaDomainVerification } from "@imad-store/shared";
import { publicSettings, requestSiteOrigin } from "@/lib/server-api";

export async function generateMetadata(): Promise<Metadata> {
  const brand = await publicBranding();
  return {
    metadataBase: await requestSiteOrigin(),
    ...(demonstrationEnabled() ? { robots: { index: false, follow: false } } : {}),
    title: { default: `${brand.name} — أناقة محتشمة`, template: `%s | ${brand.name}` },
    description: `تصفحوا منتجات ${brand.name} واختاروا اللون والمقاس مع ملخص واضح لطلبكم.`,
    alternates: { canonical: "/" },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Await before producing <head>: ownership crawlers must not require client JavaScript
  // or streamed body metadata. This optional feature must not block an unavailable store.
  const settings = await publicSettings().catch(() => null);
  const verification = normalizeMetaDomainVerification(settings?.metaDomainVerification) || "";
  return (
    <html lang="ar" dir="rtl" data-scroll-behavior="smooth">
      <head>
        {verification && <meta name="facebook-domain-verification" content={verification} />}
        <link
          rel="preload"
          href="/fonts/900a7f3430df5f05.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/tajawal-400-arabic.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/images/brand/imad-mode-selected-v1.webp"
          as="image"
          type="image/webp"
          fetchPriority="high"
          crossOrigin="anonymous"
        />
      </head>
      <body className="font-arabic">
        <Providers>
          <BrandingProvider initialSettings={settings}><StoreLayoutWrapper demonstration={demonstrationEnabled()}>{children}</StoreLayoutWrapper></BrandingProvider>
        </Providers>
      </body>
    </html>
  );
}
