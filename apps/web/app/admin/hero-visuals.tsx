"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { SiteContent } from "@imad-store/shared";
import { getCutoutStatus, prepareHeroCutout, uploadProductImage, type Product } from "@/lib/api";
import { ProductPhoto } from "@/components/store/ProductPhoto";
import { useAdminLocale } from "./admin-locale";

export function HeroVisuals({
  ids,
  products,
  visuals,
  busy,
  onChange,
  onBusyChange,
  automatic = false,
  onAutomaticChange,
}: {
  ids: string[];
  products: Product[];
  visuals: NonNullable<SiteContent["heroProductVisuals"]>;
  busy: boolean;
  onChange: (id: string, image: string | null, sourceImage?: string) => void;
  onBusyChange: (busy: boolean) => void;
  automatic?: boolean;
  onAutomaticChange?: (enabled: boolean) => void;
}) {
  const { t, locale } = useAdminLocale();
  const [message, setMessage] = useState("");
  const [available, setAvailable] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const attempted = useRef(new Set<string>()),
    running = useRef(false),
    mounted = useRef(true);
  const controller = useRef<AbortController | null>(null);
  const latest = useRef({ ids, products, visuals, onChange, onBusyChange });
  useEffect(() => {
    latest.current = { ids, products, visuals, onChange, onBusyChange };
  });
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      controller.current?.abort();
    };
  }, []);
  useEffect(() => {
    let current = true;
    void getCutoutStatus()
      .then((value) => {
        if (current) setAvailable(value.available);
      })
      .catch(() => {
        if (current) setAvailable(false);
      });
    return () => {
      current = false;
    };
  }, []);
  const generate = useCallback(
    async (product: Product) => {
      if (running.current) return;
      const source = product.images[0];
      attempted.current.add(`${product.id}:${source}`);
      running.current = true;
      controller.current = new AbortController();
      latest.current.onBusyChange(true);
      setProcessingId(product.id);
      setErrors((old) => ({ ...old, [product.id]: "" }));
      try {
        const image = await prepareHeroCutout(product.id, controller.current.signal);
        if (!mounted.current) return;
        const current = latest.current;
        if (
          !current.ids.includes(product.id) ||
          current.products.find((p) => p.id === product.id)?.images[0] !== source
        )
          return;
        current.onChange(product.id, image, source);
        setMessage(t("Détourage ajouté au brouillon. Vérifiez les contours avant de publier."));
      } catch (error) {
        if (!mounted.current || controller.current?.signal.aborted) return;
        const detail = (error as { response?: { data?: { error?: string } } }).response?.data
          ?.error;
        setErrors((old) => ({
          ...old,
          [product.id]:
            detail ||
            (error instanceof Error ? error.message : t("Le détourage n’a pas abouti. Réessayez.")),
        }));
      } finally {
        running.current = false;
        if (mounted.current) {
          setProcessingId(null);
          latest.current.onBusyChange(false);
        }
      }
    },
    [t],
  );
  useEffect(() => {
    if (!automatic || !available || busy || running.current) return;
    const product = ids
      .map((id) => products.find((p) => p.id === id))
      .find(
        (p) =>
          p &&
          p.images[0] &&
          !visuals.some((v) => v.productId === p.id) &&
          !attempted.current.has(`${p.id}:${p.images[0]}`),
      );
    if (product) void generate(product);
  }, [automatic, available, busy, ids, products, visuals, generate]);
  if (!ids.length) return null;
  return (
    <div className="hero-dedicated-visuals">
      <h4>{t("Photos du défilé couture")}</h4>
      <p className="admin-muted">
        {t(
          "Importez une photo PNG ou WebP à fond transparent pour chaque produit. La photo du catalogue reste intacte. Sans photo dédiée, le bandeau conserve la photo originale avec son fond.",
        )}
      </p>
      {onAutomaticChange && (
        <label className="hero-setting-toggle">
          <input
            type="checkbox"
            checked={automatic}
            disabled={busy || (!available && !automatic)}
            onChange={(event) => onAutomaticChange(event.target.checked)}
          />
          {t("Détourer automatiquement les produits choisis pour le bandeau")}
        </label>
      )}
      <p className="admin-muted">
        {available
          ? t(
              "Le fond est retiré sur le serveur. Les originaux sont conservés et les résultats restent dans le brouillon.",
            )
          : t(
              "Détourage automatique indisponible. L’import d’une photo transparente reste possible.",
            )}
      </p>
      <div className="hero-visual-list">
        {ids.map((id) => {
          const product = products.find((p) => p.id === id);
          if (!product) return null;
          const name =
            locale === "ar" ? product.nameAr || product.nameFr : product.nameFr || product.nameAr;
          const image = visuals.find((v) => v.productId === id)?.image;
          return (
            <div key={id} className="hero-visual-editor">
              <div className="hero-visual-preview">
                <ProductPhoto
                  images={image ? [image, ...product.images] : product.images}
                  name={name}
                  sizes="90px"
                />
              </div>
              <div className="hero-visual-fields">
                <strong dir="auto">{name}</strong>
                <label>
                  {t("Photo dédiée au bandeau")}
                  <input
                    type="file"
                    accept="image/png,image/webp,image/jpeg"
                    aria-label={`${t("Photo dédiée au bandeau")} · ${name}`}
                    disabled={busy}
                    onChange={async (event) => {
                      const input = event.currentTarget,
                        file = input.files?.[0];
                      if (!file) return;
                      setMessage("");
                      onBusyChange(true);
                      try {
                        const uploaded = await uploadProductImage(file);
                        onChange(id, uploaded);
                        setMessage(
                          t("Photo ajoutée au brouillon. Vérifiez l’aperçu avant de publier."),
                        );
                      } catch {
                        setMessage(t("Image invalide : PNG, JPEG ou WebP, 5 Mo maximum."));
                      } finally {
                        input.value = "";
                        onBusyChange(false);
                      }
                    }}
                  />
                </label>
                <button
                  type="button"
                  className="admin-button"
                  disabled={busy || !available || !product.images.length}
                  aria-label={`${t("Détourer la photo")} · ${name}`}
                  onClick={() => void generate(product)}
                >
                  {processingId === id
                    ? t("Détourage en cours…")
                    : image
                      ? t("Refaire le détourage")
                      : t("Détourer la photo")}
                </button>
                {processingId === id && (
                  <small role="status">
                    {t("Préparation de la photo, cela peut prendre quelques instants.")}
                  </small>
                )}
                {errors[id] && <small role="alert">{errors[id]}</small>}
                {image ? (
                  <button
                    type="button"
                    className="admin-button"
                    disabled={busy || automatic}
                    title={
                      automatic
                        ? t(
                            "Désactivez le détourage automatique pour revenir à la photo du catalogue.",
                          )
                        : undefined
                    }
                    onClick={() => onChange(id, null)}
                  >
                    {t("Revenir à la photo du catalogue")}
                  </button>
                ) : (
                  <small>{t("Photo du catalogue utilisée")}</small>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
