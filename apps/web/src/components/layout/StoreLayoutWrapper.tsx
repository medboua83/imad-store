"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { MetaPixel } from "@/components/store/MetaPixel";
import { StoreAnalytics } from "@/components/store/StoreAnalytics";
import { Footer } from "@/components/layout/Footer";
import { SocialIcon } from "@/components/store/StoreIcons";
import { useStoreContacts } from "@/lib/use-store-contacts";
import { LiveBanner } from "@/components/store/LiveBanner";

export default function StoreLayoutWrapper({ children, demonstration = false }: { children: React.ReactNode; demonstration?: boolean }) {
    const pathname = usePathname();
    const shell = useRef<HTMLDivElement>(null);
    const [footerVisible, setFooterVisible] = useState(false);
    const isPrivacyHelp = pathname === "/privacy/media-buyer" || pathname === "/data-deletion";
    const isReview = pathname === "/meta-review";
    const isAdmin = pathname?.startsWith("/admin") || isReview;
    const contacts = useStoreContacts(!isAdmin);
    const isProduct = pathname?.startsWith("/products/");
    const showWhatsApp = pathname === "/" || pathname === "/shop" || isProduct;

    useEffect(() => {
        if (!showWhatsApp) return;
        const footer = shell.current?.querySelector("footer");
        if (!footer) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                setFooterVisible(entry.isIntersecting);
            },
            { rootMargin: "0px 0px -80px 0px" },
        );
        observer.observe(footer);
        return () => observer.disconnect();
    }, [showWhatsApp]);

    const demoNotice = demonstration ? (
        <aside className="store-demo-notice" aria-label="Démonstration / نسخة تجريبية">
            <div lang="ar" dir="rtl"><strong>نسخة تجريبية</strong><span>{pathname === "/checkout"
                ? "طلب تجريبي — استخدموا بيانات وهمية فقط."
                : "للاختبار فقط — لا تدخلوا بيانات شخصية حقيقية."}</span></div>
            <div lang="fr" dir="ltr"><strong>Démonstration</strong><span>{pathname === "/checkout"
                ? "Commande de test : utilisez uniquement des coordonnées fictives."
                : "Pour les essais uniquement. N’utilisez pas de données personnelles réelles."}</span></div>
        </aside>
    ) : null;

    if (isAdmin) {
        return <>{demoNotice}{children}</>;
    }

    // The live is a viewing room: its own compact controls replace shop navigation.
    if (pathname === "/live") {
        return <div className="live-shell">
            {demoNotice}
            {!demonstration && <StoreAnalytics />}
            <main id="main-content">{children}</main>
            {!demonstration && <MetaPixel />}
        </div>;
    }

    return (
        <div ref={shell} className={`store-shell${isProduct ? " compact-product-shell" : ""}`}>
            {demoNotice}
            {!demonstration && <StoreAnalytics />}
            <a className="skip-link" href="#main-content">
                الانتقال إلى المحتوى
            </a>
            <Navbar whatsappUrl={contacts?.whatsappUrl} />
            {pathname !== "/live" && <LiveBanner />}
            <CartDrawer />
            <div id="store-consent-slot" />
            <main id="main-content">{children}</main>
            {!demonstration && showWhatsApp && contacts?.whatsappUrl && (
                <a
                    className="store-whatsapp-float"
                    data-footer-visible={footerVisible}
                    href={contacts.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="مساعدة عبر واتساب — نافذة جديدة"
                    title="مساعدة عبر واتساب"
                >
                    <SocialIcon network="WhatsApp" size={25} />
                </a>
            )}
            <Footer />
            {!demonstration && !isPrivacyHelp && <MetaPixel />}
        </div>
    );
}
