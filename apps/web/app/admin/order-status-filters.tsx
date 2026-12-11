"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useAdminLocale } from "./admin-locale";

/** Keep the cue accurate when language, counts or viewport width change. */
export function OrderStatusFilters({ children }: { children: ReactNode }) {
    const { t } = useAdminLocale();
    const row = useRef<HTMLDivElement>(null);
    const hintId = useId();
    const [overflow, setOverflow] = useState(false);

    useEffect(() => {
        const element = row.current;
        if (!element) return;
        const measure = () => setOverflow(element.scrollWidth > element.clientWidth + 1);
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        for (const child of element.children) observer.observe(child);
        measure();
        return () => observer.disconnect();
    }, [children]);

    return <div className="order-status-filters">
        {overflow && <p id={hintId} className="order-status-scroll-hint">
            <span aria-hidden="true">↔</span> {t("Faites défiler pour voir tous les statuts")}
        </p>}
        {/* eslint-disable jsx-a11y/no-noninteractive-tabindex -- Safari needs an explicit tab stop to scroll this overflow group with the keyboard. */}
        <div ref={row} className="order-quick-filters" role="group"
            aria-label={t("Filtrer par statut")} aria-describedby={overflow ? hintId : undefined}
            tabIndex={overflow ? 0 : undefined}>
            {children}
        </div>
        {/* eslint-enable jsx-a11y/no-noninteractive-tabindex */}
    </div>;
}
