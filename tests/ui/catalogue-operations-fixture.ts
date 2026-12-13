import type { Page, Route } from "@playwright/test";
import type { Product } from "../../apps/web/src/lib/api";
import { inventoryStatus, inventoryVariants, stockMatches, stockSummary } from "../../apps/web/app/admin/product-utils";
import { canonicalProductReference, orderTrackingMatches } from "@imad-store/shared";
import { matchesCatalogueSearch } from "../../apps/web/app/admin/catalogue-search";
/** Read-only contract adapter for existing UI fixtures after server pagination was introduced. */
export async function catalogueOperationsRead(
  route: Route,
  products: Product[],
  orders: { status: string; totalAmount: number; shipment?: Parameters<typeof orderTrackingMatches>[0]; deletedAt?: string | null; createdAt?: string }[] = [],
): Promise<boolean> {
  const req = route.request(),
    url = new URL(req.url());
  if (req.method() !== "GET") return false;
  if (url.pathname === "/api/products/admin/search") {
    const search=url.searchParams.get("search")??"", publication=url.searchParams.get("publication")??"ALL";
    const sort=url.searchParams.get("sort")??"recent",stock=url.searchParams.get("stock")??"ALL";
    const labels=(p:Product)=>[p.nameFr,p.nameAr,p.nameEn,p.slug,p.reference,p.category.nameFr,p.category.nameAr,p.category.nameEn];
    const rows=products.filter(p=>(publication==="ALL"||p.status===publication)&&stockMatches(p,stock)&&
      (canonicalProductReference(search)===p.reference&&!!p.reference||matchesCatalogueSearch(labels(p),search)||p.variants.some(v=>matchesCatalogueSearch([...labels(p),v.sku,v.size,v.color,v.colorNameFr,v.colorNameAr,v.colorNameEn],search))))
      .slice().sort((a,b)=>sort==="name"?a.nameFr.localeCompare(b.nameFr,"fr"):sort==="stock"?a.variants.reduce((n,v)=>n+v.stock,0)-b.variants.reduce((n,v)=>n+v.stock,0):0);
    const total=rows.length,totalPages=Math.max(1,Math.ceil(total/24)),page=Math.min(Number(url.searchParams.get("page")??1),totalPages);
    await route.fulfill({json:{success:true,data:rows.slice((page-1)*24,page*24),total,totalPages,page,pageSize:24,summary:stockSummary(products)}});
    return true;
  }
  if (url.pathname === "/api/products/admin/inventory") {
    const search = url.searchParams.get("search") ?? "",
      stock = url.searchParams.get("stock") ?? "ALL";
    const all = inventoryVariants(products)
      .filter(({ product: p, variant: v }) =>
        matchesCatalogueSearch(
          [
            p.reference,
            p.nameFr,
            p.nameAr,
            p.nameEn,
            p.category.nameFr,
            p.category.nameAr,
            p.category.nameEn,
            v.sku,
            v.size,
            v.color,
            v.colorNameFr,
            v.colorNameAr,
            v.colorNameEn,
          ],
          search,
        ),
      )
      .sort(
        (a, b) => a.variant.stock - b.variant.stock || a.variant.id.localeCompare(b.variant.id),
      );
    const counts = {
      ALL: all.length,
      LOW: all.filter((r) => inventoryStatus(r.variant.stock) === "LOW").length,
      OUT: all.filter((r) => inventoryStatus(r.variant.stock) === "OUT").length,
    };
    const rows = all.filter((r) => stock === "ALL" || inventoryStatus(r.variant.stock) === stock),
      total = rows.length,
      totalPages = Math.max(1, Math.ceil(total / 30)),
      page = Math.min(Number(url.searchParams.get("page") ?? 1), totalPages);
    await route.fulfill({
      json: {
        success: true,
        data: rows.slice((page - 1) * 30, page * 30),
        total,
        totalPages,
        page,
        counts,
      },
    });
    return true;
  }
  if (url.pathname.startsWith("/api/products/admin/by-id/")) {
    const product = products.find((p) => p.id === url.pathname.split("/").pop());
    await route.fulfill({
      status: product ? 200 : 404,
      json: { success: !!product, data: product ?? null },
    });
    return true;
  }
  if (url.pathname === "/api/products/admin/overview") {
    const rows = orders.filter((o) => !o.deletedAt),
      variants = inventoryVariants(products);
    const day = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Casablanca", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
    const today = day(new Date());
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today + "T12:00:00Z");
      d.setUTCDate(d.getUTCDate() - 6 + i);
      const date = d.toISOString().slice(0, 10);
      return { date, count: rows.filter((o) => o.createdAt && day(new Date(o.createdAt)) === date).length };
    });
    await route.fulfill({
      json: {
        success: true,
        data: {
          orderTotal: rows.length,
          deliveryAttention: rows.filter((o) => orderTrackingMatches(o.shipment, "ATTENTION")).length,
          pending: rows.filter((o) => o.status === "PENDING").length,
          confirmed: rows.filter((o) => o.status === "CONFIRMED").length,
          deliveredAmount: rows
            .filter((o) => o.status === "DELIVERED")
            .reduce((s, o) => s + o.totalAmount, 0),
          activeProducts: products.filter((p) => p.status === "ACTIVE").length,
          low: variants.filter((r) => inventoryStatus(r.variant.stock) === "LOW").length,
          out: variants.filter((r) => inventoryStatus(r.variant.stock) === "OUT").length,
          days,
        },
      },
    });
    return true;
  }
  return false;
}
export async function openOrderTools(page: Page) {
  const toggle = page.locator('[aria-controls="daily-filters"]');
  if ((await toggle.getAttribute("aria-expanded")) === "false") await toggle.click();
}
