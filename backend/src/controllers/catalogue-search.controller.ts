import { Response } from "express";
import { Prisma } from "@prisma/client";
import { canonicalProductReference } from "@imad-store/shared";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AuthRequest } from "../middleware/auth.middleware";

const pageSize = 24;
const label = (value: Prisma.Sql) =>
  Prisma.sql`lower(translate(regexp_replace(normalize(${value}, NFKD), '[̀-ًͯ-ٰٟـ]', '', 'g'), '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789'))`;
const matches = (value: Prisma.Sql, terms: string[]) =>
  Prisma.join(
    terms.map(
      (term) => Prisma.sql`${label(value)} LIKE ${"%" + term.replace(/[\\%_]/g, "\\$&") + "%"}`,
    ),
    " AND ",
  );
const from = Prisma.sql`FROM products p JOIN categories c ON c.id=p."categoryId"
  LEFT JOIN LATERAL (
    SELECT count(*)::int AS variants, coalesce(sum(v.stock),0)::float8 AS units,
      count(*) FILTER(WHERE v.stock<=3)::int AS low,
      count(*) FILTER(WHERE v.stock<>0)::int AS available
    FROM product_variants v WHERE v."productId"=p.id
  ) s ON true`;

/** Manager-only, read-only search. Filters never change a variant or its stock. */
export async function catalogueSearch(req: AuthRequest, res: Response) {
  const q = z
    .object({
      search: z.string().trim().max(120).default(""),
      publication: z.enum(["ALL", "ACTIVE", "DRAFT", "ARCHIVED"]).default("ALL"),
      stock: z.enum(["ALL", "LOW", "OUT", "NONE"]).default("ALL"),
      sort: z.enum(["recent", "name", "stock"]).default("recent"),
      page: z.coerce.number().int().min(1).max(1000000).default(1),
    })
    .parse(req.query);
  const terms = q.search
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/ـ/g, "")
    .replace(/[٠-٩۰-۹]/g, (c) => String(c.charCodeAt(0) - (c >= "۰" ? 0x6f0 : 0x660)))
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  const base = Prisma.sql`concat_ws(' ',p.reference,p.slug,p."nameFr",p."nameAr",p."nameEn",c."nameFr",c."nameAr",c."nameEn")`;
  const variant = Prisma.sql`concat_ws(' ',${base},v.sku,v.size,v.color,v."colorNameFr",v."colorNameAr",v."colorNameEn")`;
  const reference = canonicalProductReference(q.search);
  // All variant-specific terms must match the same variant. A product without
  // variants is still searchable by its own labels and permanent reference.
  const search = terms.length
    ? Prisma.sql`AND (
    ${reference ? Prisma.sql`p.reference=${reference} OR` : Prisma.empty}
    (${matches(base, terms)}) OR EXISTS (
      SELECT 1 FROM product_variants v WHERE v."productId"=p.id AND ${matches(variant, terms)}
    ))`
    : Prisma.empty;
  const publication =
    q.publication === "ALL" ? Prisma.empty : Prisma.sql`AND p.status::text=${q.publication}`;
  const stock =
    q.stock === "LOW"
      ? Prisma.sql`AND s.low>0`
      : q.stock === "OUT"
        ? Prisma.sql`AND s.variants>0 AND s.available=0`
        : q.stock === "NONE"
          ? Prisma.sql`AND s.variants=0`
          : Prisma.empty;
  const order =
    q.sort === "stock"
      ? Prisma.sql`s.units,p.id`
      : q.sort === "name"
        ? Prisma.sql`${label(Prisma.sql`p."nameFr"`)} COLLATE "C",p.id`
        : Prisma.sql`p."createdAt" DESC,p.id DESC`;
  const result = await prisma.$transaction(
    async (tx) => {
      const [count] = await tx.$queryRaw<{ total: number }[]>(
        Prisma.sql`SELECT count(*)::int AS total ${from} WHERE true ${publication} ${stock} ${search}`,
      );
      const total = count.total,
        totalPages = Math.max(1, Math.ceil(total / pageSize)),
        page = Math.min(q.page, totalPages);
      const ids = await tx.$queryRaw<{ id: string }[]>(
        Prisma.sql`SELECT p.id ${from} WHERE true ${publication} ${stock} ${search} ORDER BY ${order} LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`,
      );
      const rows = await tx.product.findMany({
        where: { id: { in: ids.map((p) => p.id) } },
        include: { category: true, variants: true },
      });
      const byId = new Map(rows.map((p) => [p.id, p]));
      // Summary describes the whole catalogue, independently of the list filters.
      // Legacy ambiguous sizes stay visible here so the merchant can correct them.
      const [summary] = await tx.$queryRaw<
        { active: number; units: number; low: number }[]
      >(Prisma.sql`
      SELECT count(*)::int AS active, coalesce(sum(s.units),0)::float8 AS units,
        coalesce(sum(s.low),0)::int AS low ${from} WHERE p.status='ACTIVE'`);
      return {
        data: ids.map(({ id }) => byId.get(id)!),
        total,
        totalPages,
        page,
        pageSize,
        summary,
      };
    },
    { isolationLevel: "RepeatableRead" },
  );
  res.setHeader("Cache-Control", "private, no-store");
  res.json({ success: true, ...result });
}
