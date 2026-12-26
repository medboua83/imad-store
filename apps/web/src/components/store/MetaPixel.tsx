"use client";
import { createPortal } from "react-dom";
import { Suspense, useEffect, useState } from "react";
import { campaignConsent, campaignAllowed, campaignChoiceNeeded, captureCampaign, chooseCampaignConsent } from "@/lib/campaign-attribution";
import { usePathname, useSearchParams } from "next/navigation";
import { usePixelSettings } from "@/components/BrandingProvider";
import {
    choosePixelConsent,
    configurePixel,
    metaPage,
    pixelExcluded, pixelConsent, metaOrderConsent,
} from "@/lib/meta-pixel";

export function MetaPixel() {
    return <Suspense fallback={null}><MetaPixelTracking /></Suspense>;
}
function MetaPixelTracking() {
    const path = usePathname();
    const search = useSearchParams().toString();
    const data = usePixelSettings();
    const settingsReady = Boolean(data);
    const [expanded, setExpanded] = useState(false);
    const [manual, setManual] = useState(false);
    const [server, setServer] = useState(false);
    const [eligible, setEligible] = useState(false),
        [opened, setOpened] = useState(false);
    useEffect(() => {
        configurePixel(Boolean(data?.metaPixelEnabled), data?.metaPixelId || "", data?.metaPixelMadPerUsd);
        const permitted = Boolean(data?.metaPixelEnabled && data.metaPixelId && !pixelExcluded());
        if (permitted) metaPage(path);
        captureCampaign();
        const task = setTimeout(() => {
            setEligible(settingsReady && (permitted || campaignAllowed()));
            if (settingsReady && pixelConsent() !== "denied" &&
                (campaignChoiceNeeded() || (permitted && campaignConsent()?.allowed !== false &&
                    (!campaignConsent() || pixelConsent() !== "granted")))) setOpened(true);
        }, 0);
        return () => clearTimeout(task);
    }, [settingsReady, data?.metaPixelEnabled, data?.metaPixelId, data?.metaPixelMadPerUsd, path, search]);
    if (!eligible) return null;
    function choose(allow: boolean) {
        chooseCampaignConsent(allow);
        choosePixelConsent(allow, server && data?.metaConversionsEnabled === true);
        setServer(false);
        setExpanded(false);
        setOpened(false);
        if (allow) metaPage(path);
    }
    const slot = opened && !manual && path === "/" ? document.getElementById("store-consent-slot") : null;
    const choice = opened && (
        <section className="pixel-choice" aria-label="ملفات الارتباط الإعلانية">
            <div className="pixel-choice-head">
                <span>قياس الإعلانات عبر Meta</span>
                <button type="button" className="pixel-details" aria-expanded={expanded}
                    onClick={() => setExpanded(value => !value)}>تفاصيل التتبع</button>
                <button type="button" className="pixel-close" aria-label="إغلاق"
                    onClick={() => { setServer(false); setExpanded(false); setOpened(false); }}>×</button>
            </div>
            {expanded && (
                <p>
                    بموافقتكم، نحفظ مصدر الإعلان لمدة 30 يوماً لربطه بطلبكم، ثم نحفظ هذا الربط مع الطلب لمدة 90 يوماً.
                    نستخدم Meta Pixel لقياس زياراتكم ومشاهدات المنتجات والإضافة للسلة والطلب وقيمته. يمكنكم الرفض أو تغيير اختياركم في أي وقت؛ الشراء متاح دون موافقة.
                </p>
            )}
            {data?.metaConversionsEnabled && <label>
                <input type="checkbox" checked={server} onChange={e => setServer(e.target.checked)} />
                أوافق أيضاً على إرسال قيمة الطلب ومعرّف الحدث ومعرّفات المتصفح والنقرة ومعلومات المتصفح من الخادم إلى Meta عند تفعيل التتبع.
            </label>}
            <div className="pixel-choice-actions">
                <button type="button" onClick={() => choose(true)}>تفعيل التتبع</button>
                <button type="button" onClick={() => choose(false)}>إيقاف التتبع</button>
            </div>
        </section>
    );
    return (
        <>
            <button className="pixel-preference" onClick={() => {
                setManual(true);
                setServer(Boolean(metaOrderConsent()));
                setOpened(true);
            }}>
                خيارات ملفات الارتباط الإعلانية
            </button>
            {slot ? createPortal(choice, slot) : choice}
        </>
    );
}
