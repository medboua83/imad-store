"use client";

import { ArrowUpRight, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getInventoryPage, getAdminProduct, type InventoryPage, type Product } from "@/lib/api";
import { useAdminLocale } from "./admin-locale";
import { inventoryStatus } from "./product-utils";
import { initialInventoryListFilters, type InventoryListFilters } from "./inventory-list-context";

const pageSize = 30;
const filters = [
    ["ALL", "Toutes les variantes"],
    ["LOW", "Stock faible"],
    ["OUT", "En rupture"],
] as const;

export default function InventoryTab({
    products, filters: selection, onFilters, onProduct,
}: {
    products: Product[];
    total: number;
    filters: InventoryListFilters;
    onFilters: (value: InventoryListFilters) => void;
    onProduct: (product: Product) => void;
}) {
    const { t, locale } = useAdminLocale();
    const { search, page, stock } = selection;
    const result = useRef<HTMLParagraphElement>(null);
    const pageNavigation = useRef<string | null>(null);
    const [data,setData]=useState<InventoryPage|null>(null),[busy,setBusy]=useState(true),[error,setError]=useState("");
    const [loadedKey,setLoadedKey]=useState("");
    const [retry,setRetry]=useState(0);
    const key=JSON.stringify([search,stock,page]);
    useEffect(()=>{
        const controller=new AbortController();
        const timer=setTimeout(()=>{setBusy(true);setError("");void getInventoryPage({search,stock,page},controller.signal).then(value=>{
            if (!controller.signal.aborted){setData(value);setLoadedKey(key);}
        }).catch(()=>{if(!controller.signal.aborted)setError("Le stock n’a pas pu être actualisé. Réessayez.");})
        .finally(()=>{if(!controller.signal.aborted)setBusy(false);});},180);
        return ()=>{clearTimeout(timer);controller.abort();};
    },[search,stock,page,key,products,retry]);
    const visible=loadedKey===key?data:null;
    const matching=visible?.data??[],total=visible?.total??0;
    const pages=visible?.totalPages??1,current=visible?.page??page;
    const pending=busy || (!visible && !error);
    const mounted=useRef(true);
    useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
    async function openProduct(id:string){
        try {const product=await getAdminProduct(id);if(mounted.current)onProduct(product);}catch {if(mounted.current)setError("La fiche n’a pas pu être ouverte. Réessayez.");}
    }
    useEffect(() => {
        if (!pageNavigation.current) return;
        if (pageNavigation.current !== key) { pageNavigation.current = null; return; }
        // Wait for the requested rows: scrolling while the list is empty is
        // undone by the browser's scroll anchoring when those rows arrive.
        if (pending || !visible) return;
        pageNavigation.current = null;
        result.current?.focus({ preventScroll: true });
        result.current?.scrollIntoView({ block: "start", behavior: "instant" });
    }, [key, pending, visible]);
    function changePage(next: number) {
        pageNavigation.current = JSON.stringify([search, stock, next]);
        onFilters({ ...selection, page: next });
    }
    function pagination(label: string) {
        return pages > 1 && <nav className="admin-inventory-pages" aria-label={t(label)}>
            <button type="button" className="admin-button" disabled={pending || current === 1}
                onClick={() => changePage(current - 1)}>{t("Page précédente")}</button>
            <span>{t("Page {page} sur {total}", { page: current, total: pages })}</span>
            <button type="button" className="admin-button" disabled={pending || current === pages}
                onClick={() => changePage(current + 1)}>{t("Page suivante")}</button>
        </nav>;
    }

    return (
        <section className="admin-panel daily-stock">
            <div className="admin-panel-heading">
                <div>
                    <h2>{t("Inventaire par variante")}</h2>
                    <p>{t("Recherche dans toutes les variantes des produits en vente.")}</p>
                </div>
            </div>
            <div className="order-quick-filters" role="group" aria-label={t("État du stock")}>
                {filters.map(([value, label]) => (
                    <button type="button" className="order-filter" key={value} aria-pressed={stock === value}
                        onClick={() => onFilters({ ...selection, stock: value, page: 1 })}>
                        {t(label)}
                        <span>{visible?.counts[value]??"—"}</span>
                    </button>
                ))}
            </div>
            <div className="admin-toolbar">
                <label className="admin-search">
                    <span>{t("Rechercher dans le stock")}</span>
                    <div>
                        <Search size={17} aria-hidden="true" />
                        <input type="search" dir="auto" placeholder={t("Produit, SKU, taille ou couleur")}
                            value={search} onChange={(e) => onFilters({ ...selection, search: e.target.value, page: 1 })} />
                    </div>
                </label>
                <button type="button" className="admin-text-button"
                    disabled={!search && stock === "ALL" && current === 1}
                    onClick={() => onFilters(initialInventoryListFilters)}>
                    {t("Effacer la recherche et les filtres")}
                </button>
            </div>
            <p ref={result} className="admin-muted admin-inventory-results" role="status" tabIndex={-1}>
                {visible ? t("{count} variante(s) trouvée(s)", { count: total }) : "—"}
                {matching.length > 0 && <> · {t("Affichage")} <bdi dir="ltr">
                    {(current - 1) * pageSize + 1}–{Math.min(current * pageSize, total)}
                </bdi></>}
            </p>
            {pending && <p role="status">{t("Actualisation du stock…")}</p>}
            {error && <p role="alert">{t(error)} <button type="button" className="admin-button" onClick={()=>setRetry(n=>n+1)}>{t("Réessayer")}</button></p>}
            {pagination("Navigation du stock, début")}
            {matching.length > 0 ? (
                <ul className="admin-inventory-list">
                    {matching.map(({ product, variant }) => {
                        const name = locale === "ar" ? product.nameAr || product.nameFr : product.nameFr;
                        const color = locale === "ar" ? variant.colorNameAr || variant.colorNameFr : variant.colorNameFr;
                        return (
                            <li key={variant.id}>
                                <div>
                                    <strong dir="auto">{name}</strong>
                                    <p className="admin-muted">
                                        <bdi>{variant.sku}</bdi>{color && <> · <bdi>{color}</bdi></>}
                                        {variant.size && <> · <bdi>{variant.size}</bdi></>}
                                    </p>
                                </div>
                                <span className="admin-stock-value" data-stock={inventoryStatus(variant.stock)}>
                                    {t("{count} disponible(s)", { count: variant.stock })}
                                </span>
                                <button type="button" className="admin-button" onClick={() => void openProduct(product.id)}
                                    aria-label={t("Voir le produit {name}", { name })}>
                                    {t("Voir la fiche")}
                                    <ArrowUpRight size={15} aria-hidden="true" />
                                </button>
                            </li>
                        );
                    })}
                </ul>
            ) : !pending && !error && <p className="admin-empty">{t("Aucune variante dans cette sélection.")}</p>}
            {pagination("Navigation du stock, fin")}
        </section>
    );
}
