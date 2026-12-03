import { canonicalProductReference } from "@imad-store/shared";
import { publicProducts } from "@/lib/server-api";
import { notFound, redirect } from "next/navigation";
export const dynamic = "force-dynamic";
export default async function ProductReferencePage({
  params,
  searchParams,
}: {
  params: Promise<{ reference: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const reference = canonicalProductReference((await params).reference);
  if (!reference) notFound();
  const result = await publicProducts({ reference, limit: 1 });
  const product = result.data.find((p) => p.reference === reference);
  if (!product) notFound();
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams))
    if (
      /^(utm_(source|medium|campaign|content|term|id)|campaign_id|adset_id|ad_id|fbclid|stats_test)$/.test(
        key,
      ) &&
      typeof value === "string" &&
      value.length <= 500
    )
      query.set(key, value);
  redirect(`/products/${encodeURIComponent(product.slug)}${query.size ? "?" + query : ""}`);
}
