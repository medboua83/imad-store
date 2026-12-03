"use client";
import { useEffect, useState } from "react";
import {
  getAdminCataloguePage,
  type CataloguePage,
  type CatalogueQuery,
  type Product,
} from "@/lib/api";

export function useCataloguePage(
  enabled: boolean,
  active: boolean,
  query: CatalogueQuery,
  products: Product[],
) {
  const { search, publication, stock, sort, page } = query;
  const key = JSON.stringify([search, publication, stock, sort, page]);
  const [data, setData] = useState<CataloguePage | null>(null),
    [loadedKey, setLoadedKey] = useState("");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(false),
    [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!enabled || !active) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setBusy(true);
      setError(false);
      getAdminCataloguePage({ search, publication, stock, sort, page }, controller.signal)
        .then((value) => {
          if (!controller.signal.aborted) {
            setData(value);
            setLoadedKey(key);
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) setError(true);
        })
        .finally(() => {
          if (!controller.signal.aborted) setBusy(false);
        });
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [enabled, active, search, publication, stock, sort, page, key, products, revision]);
  const value = loadedKey === key ? data : null;
  return {
    data: value,
    summary: data?.summary,
    pending: busy || (!value && !error),
    error,
    reload: () => setRevision((n) => n + 1),
  };
}
