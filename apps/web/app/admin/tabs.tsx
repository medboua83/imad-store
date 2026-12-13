"use client";
import { ConfirmationDesk } from "./confirmation-desk";
import { useAdminLocale } from "./admin-locale";

import { useEffect, useMemo, useRef, useState } from "react";
import { isAxiosError } from "axios";
import { productSlug, type InventoryStatus } from "./product-utils";
import { TriangleAlert, ArrowUpRight, Boxes, Package, RefreshCw, ShoppingBag, Truck } from "lucide-react";
import { getOperationsSummary, type OperationsSummary, type Product, type Category } from "@/lib/api";
import { money, statusLabels } from "./admin-utils";
type Order = {
    id: string;
    customerName: string | null;
    customerPhone: string | null;
    city: string | null;
    status: string;
    paymentMethod: string;
    paymentStatus: string;
    totalAmount: number;
    createdAt: string;
};
export function OverviewTab({
    orders,
    products,
    onOrders,
    onOrder,
    onInventory,
}: {
    orders: Order[];
    products: Product[];
    orderTotal: number;
    productTotal: number;
    onOrders: (status: "ALL" | "PENDING" | "CONFIRMED", tracking?: "ALL" | "ATTENTION") => void;
    onOrder: (id: string) => void;
    onInventory: (status: InventoryStatus) => void;
}) {
    const { t, locale } = useAdminLocale();
    const dateLocale = locale === "ar" ? "ar-MA" : "fr-MA";
    const [overview,setOverview]=useState<OperationsSummary|null>(null),[overviewError,setOverviewError]=useState(false);
    useEffect(()=>{
        const controller=new AbortController();
        getOperationsSummary(controller.signal).then(value=>{if(!controller.signal.aborted){setOverview(value);setOverviewError(false);}})
            .catch(()=>{if(!controller.signal.aborted)setOverviewError(true);});
        return ()=>controller.abort();
    },[orders,products]);
    const days = useMemo(()=>(overview?.days??[]).map(d=>({
        ...d,label:new Date(d.date+"T12:00:00Z").toLocaleDateString(dateLocale,{timeZone:"Africa/Casablanca",weekday:"short"})
    })),[overview,dateLocale]);
    const max = Math.max(1, ...days.map((d) => d.count));
    const cards = [
        {
            label: "Commandes au total",
            value: String(overview?.orderTotal??"—"),
            sub: t("Tout l’historique hors corbeille"),
            icon: Package,
        },
        {
            label: "Commandes du jour",
            value: String(overview?.days?.[6]?.count ?? "—"),
            sub: "Depuis minuit, heure du Maroc.",
            icon: RefreshCw,
        },
        {
            label: "Montant des commandes livrées",
            value: overview?.deliveredAmount == null ? "—" : money(overview.deliveredAmount),
            sub: "Livraison incluse · encaissement non vérifié",
            icon: Truck,
        },
        {
            label: "Produits en vente",
            value: String(overview?.activeProducts??"—"),
            sub: t("Catalogue complet"),
            icon: ShoppingBag,
        },
    ];
    const tasks = [
        { label: "Commandes à confirmer", count: overview?.pending??"—", icon: RefreshCw, open: () => onOrders("PENDING") },
        { label: "Commandes à expédier", count: overview?.confirmed??"—",
            icon: Truck, open: () => onOrders("CONFIRMED") },
        { label: "Variantes en stock faible", count: overview?.low??"—",
            icon: Boxes, open: () => onInventory("LOW") },
        { label: "Variantes en rupture", count: overview?.out??"—",
            icon: ShoppingBag, open: () => onInventory("OUT") },
    ];
    return (
        <div className="admin-overview">
            <section className="admin-panel desk-summary">
                <div className="admin-panel-heading">
                    <div>
                        <h2>{t("Centre de travail")}</h2>
                        <p>{t("Tout l’historique hors corbeille")}</p>
                    </div>
                </div>
                <div className="admin-task-grid">
                    {tasks.map(({ label, count, icon: Icon, open }) => (
                        <button type="button" key={label} onClick={open} className="admin-task">
                            <Icon size={18} aria-hidden="true" />
                            <span>{t(label)}</span>
                            <strong>{count}</strong>
                            <ArrowUpRight size={16} aria-hidden="true" />
                        </button>
                    ))}
                    <button type="button" className="admin-task admin-delivery-task"
                        data-attention={!!overview?.deliveryAttention} onClick={() => onOrders("ALL", "ATTENTION")}>
                        <TriangleAlert size={18} aria-hidden="true" />
                        <span>{t("Livraisons à surveiller")}</span>
                        <strong>{overview?.deliveryAttention ?? "—"}</strong>
                        <ArrowUpRight size={16} aria-hidden="true" />
                    </button>
                </div>
                {overviewError && <p role="alert">{t("Les indicateurs globaux n’ont pas pu être actualisés. Les derniers chiffres reçus sont conservés.")}</p>}

            </section>
            <ConfirmationDesk onOrder={onOrder} />
            <div className="admin-kpi-grid">
                {cards.map(({ label, value, sub, icon: Icon }) => (
                    <section className="admin-kpi" key={label}>
                        <div>
                            <p>{t(label)}</p>
                            <span>
                                <Icon size={19} aria-hidden="true" />
                            </span>
                        </div>
                        <strong>{value}</strong>
                        <p>{t(sub)}</p>
                    </section>
                ))}
            </div>
            <section className="admin-panel">
                <div className="admin-panel-heading">
                    <div>
                        <h2>{t("L’activité de votre boutique")}</h2>
                        <p>{t("Commandes reçues · 7 derniers jours · heure du Maroc")}</p>
                    </div>
                    <span className="admin-tag">
                        {days.reduce((s, d) => s + d.count, 0)}
                        {t(" commandes")}
                    </span>
                </div>
                <div
                    className="admin-activity-chart"
                    role="img"
                    aria-label={days
                        .map((d) => t("{0} : {1} commandes", { "0": d.date, "1": d.count }))
                        .join(" ; ")}
                >
                    {days.map((d) => (
                        <div key={d.date}>
                            <span className="admin-bar-count">{d.count}</span>
                            <div className="admin-bar-track">
                                <span
                                    style={{ height: `${d.count === 0 ? 0 : Math.max(2, (d.count / max) * 100)}%` }}
                                />
                            </div>
                            <span>{d.label}</span>
                        </div>
                    ))}
                </div>
                <p className="admin-scope">{t("Historique complet hors corbeille. Les annulations restent dans l’activité ; elles sont exclues du montant livré.")}</p>
            </section>
            <section className="admin-panel">
                <div className="admin-panel-heading">
                    <div>
                        <h2>{t("Dernières commandes")}</h2>
                        <p>{t("Les cinq dernières demandes reçues.")}</p>
                    </div>
                    <button className="admin-text-button" onClick={() => onOrders("ALL")}>
                        {t("Tout consulter")}
                        <ArrowUpRight size={16} />
                    </button>
                </div>
                {orders.length ? (
                    <div className="admin-recent-list">
                        {orders.slice(0, 5).map((o) => (
                            <div key={o.id}>
                                <span className="admin-order-icon">
                                    <Package size={19} />
                                </span>
                                <div>
                                    <button type="button" className="admin-recent-order-link"
                                        onClick={() => onOrder(o.id)}
                                        aria-label={t("Ouvrir la commande #{reference}", {
                                            reference: o.id.slice(-8).toUpperCase(),
                                        })}>
                                        <strong><bdi>#{o.id.slice(-8).toUpperCase()}</bdi></strong>
                                        <ArrowUpRight size={15} aria-hidden="true" />
                                    </button>
                                    <span>
                                        {o.customerName || t("Client invité")} ·{" "}
                                        {o.city || t("Ville non renseignée")}
                                    </span>
                                </div>
                                <span className={`admin-status status-${o.status.toLowerCase()}`}>
                                    {t(statusLabels[o.status] || o.status)}
                                </span>
                                <strong>{money(o.totalAmount)}</strong>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="admin-empty">{t("Votre première commande apparaîtra ici.")}</p>
                )}
            </section>
        </div>
    );
}
export { OrdersTab } from "./orders-tab";
export function CategoriesTab({
    categories,
    onCreate,
    onDelete,
}: {
    categories: Category[];
    onCreate: (d: Record<string, unknown>) => Promise<void>;
    onDelete: (id: string) => Promise<void>;
}) {
    const { t } = useAdminLocale();
    const [form, setForm] = useState({ slug: "", nameFr: "", nameAr: "", nameEn: "" }),
        [busy, setBusy] = useState(false),
        [message, setMessage] = useState("");
    const [failed, setFailed] = useState(false);
    const lock = useRef(false);
    const address = productSlug(form.slug.trim() || form.nameFr);
    const requiredNames = {
        nameFr: "Renseignez le nom français.",
        nameAr: "Renseignez le nom arabe.",
        nameEn: "Renseignez le nom anglais.",
    };
    return (
        <div className="admin-category-grid">
            <section className="admin-panel">
                <h2>{t("Ajouter une catégorie")}</h2>
                <p className="admin-muted">
                    {t(
                        "Les trois noms sont obligatoires. L’adresse est générée à partir du nom français si vous la laissez vide.",
                    )}
                </p>
                <form
                    className="admin-category-form"
                    onSubmit={async (e) => {
                        e.preventDefault();
                        if (busy || lock.current) return;
                        const payload = {
                            slug: address,
                            nameFr: form.nameFr.trim(),
                            nameAr: form.nameAr.trim(),
                            nameEn: form.nameEn.trim(),
                        };
                        for (const key of ["nameFr", "nameAr", "nameEn"] as const) {
                            if (!payload[key]) {
                                const input = e.currentTarget.elements.namedItem(
                                    key,
                                ) as HTMLInputElement;
                                input.setCustomValidity(t(requiredNames[key]));
                                input.reportValidity();
                                return;
                            }
                        }
                        if (!address) {
                            setFailed(true);
                            setMessage(
                                "Renseignez une adresse avec des lettres latines ou des chiffres, par exemple manteau-categorie.",
                            );
                            (
                                e.currentTarget.elements.namedItem("slug") as HTMLInputElement
                            ).focus();
                            return;
                        }
                        lock.current = true;
                        setBusy(true);
                        setFailed(false);
                        setMessage("");
                        try {
                            await onCreate(payload);
                            setForm({ slug: "", nameFr: "", nameAr: "", nameEn: "" });
                            setMessage("Catégorie ajoutée.");
                        } catch (error) {
                            setFailed(true);
                            setMessage(
                                isAxiosError(error) && error.response?.status === 409
                                    ? "Cette adresse est déjà utilisée. Choisissez une autre adresse ou actualisez la liste des catégories."
                                    : "Impossible d’ajouter cette catégorie. Vos informations sont conservées ; réessayez.",
                            );
                        } finally {
                            lock.current = false;
                            setBusy(false);
                        }
                    }}
                >
                    {(
                        [
                            ["nameFr", "Nom français"],
                            ["nameAr", "Nom arabe"],
                            ["nameEn", "Nom anglais"],
                            ["slug", "Adresse de la catégorie"],
                        ] as const
                    ).map(([key, label]) => (
                        <label key={key}>
                            {t(label)}
                            <input
                                name={key}
                                required={key !== "slug"}
                                disabled={busy}
                                dir={key === "nameAr" ? "rtl" : "ltr"}
                                value={form[key]}
                                aria-describedby={
                                    key === "slug" ? "category-address-help" : undefined
                                }
                                placeholder={
                                    key === "slug" ? address || t("exemple-categorie") : undefined
                                }
                                onInvalid={(e) => {
                                    if (key !== "slug" && e.currentTarget.validity.valueMissing)
                                        e.currentTarget.setCustomValidity(t(requiredNames[key]));
                                }}
                                onBlur={() => {
                                    if (key === "slug" && form.slug)
                                        setForm((v) => ({
                                            ...v,
                                            slug: productSlug(v.slug) || v.slug,
                                        }));
                                }}
                                onChange={(e) => {
                                    e.currentTarget.setCustomValidity("");
                                    setMessage("");
                                    setForm((v) => ({ ...v, [key]: e.target.value }));
                                }}
                            />
                        </label>
                    ))}
                    <p id="category-address-help" className="category-address-preview">
                        {t("Majuscules, accents et espaces sont convertis automatiquement.")}
                        {address && <bdi dir="ltr">/shop?category={address}</bdi>}
                    </p>
                    <button className="admin-button primary" disabled={busy}>
                        {busy ? t("Enregistrement…") : t("Créer la catégorie")}
                    </button>
                </form>
                {message && (
                    <p
                        className={failed ? "admin-alert" : "admin-feedback"}
                        role={failed ? "alert" : "status"}
                    >
                        {t(message)}
                    </p>
                )}
            </section>
            <section className="admin-panel">
                <div className="admin-panel-heading">
                    <div>
                        <h2>{t("Vos catégories")}</h2>
                        <p>
                            {categories.length}
                            {t(" catégorie(s)")}
                        </p>
                    </div>
                </div>
                <div className="admin-category-list">
                    {categories.map((c) => (
                        <div key={c.id}>
                            <div>
                                <strong>{c.nameFr}</strong>
                                <span dir="rtl">{c.nameAr}</span>
                                <small>/{c.slug}</small>
                            </div>
                            <button
                                className="admin-button danger"
                                disabled={busy}
                                aria-label={t("Supprimer {0}", { "0": c.nameFr })}
                                onClick={async () => {
                                    if (
                                        !confirm(
                                            t("Supprimer la catégorie « {name} » ?", {
                                                name: c.nameFr,
                                            }),
                                        )
                                    )
                                        return;
                                    setBusy(true);
                                    setFailed(false);
                                    try {
                                        await onDelete(c.id);
                                        setMessage("Catégorie supprimée.");
                                    } catch {
                                        setFailed(true);
                                        setMessage(
                                            "Suppression impossible. Vérifiez que cette catégorie ne contient aucun produit.",
                                        );
                                    } finally {
                                        setBusy(false);
                                    }
                                }}
                            >
                                {t("Supprimer")}
                            </button>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}
