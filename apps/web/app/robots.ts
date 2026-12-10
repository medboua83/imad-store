import { demonstrationEnabled } from "@/lib/demonstration";
import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/server-api";
export const dynamic = "force-dynamic";
export default function robots(): MetadataRoute.Robots {
    if (demonstrationEnabled()) return { rules: { userAgent: "*", disallow: "/" } };
    return {
        rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/checkout", "/auth/", "/api/"] },
        sitemap: new URL("/sitemap.xml", siteOrigin()).toString(),
    };
}
