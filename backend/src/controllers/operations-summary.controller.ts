import { Response } from "express";
import { Prisma } from "@prisma/client";
import { canAdmin } from "@imad-store/shared";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AuthRequest } from "../middleware/auth.middleware";
import { storeCalendar } from "../lib/analytics-period";
import { moroccoDayBoundary, orderHistoryQuery, orderHistoryWhere } from "../lib/order-history-query";

const size = Prisma.sql`trim(translate(coalesce(v.size, ''), '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789'))`;
const ambiguousNumeric = String.raw`^\d{1,3}(?:[.,]\d)?(?:\s*[,;/|–—-]\s*|\s+)\d{1,3}(?:[.,]\d)?(?:[\d\s.,;/|–—-]*)$`;
const ambiguousNamed = String.raw`^(?:XXS|XS|S|M|L|XL|XXL|XXXL)(?:[\s,;/|]+(?:XXS|XS|S|M|L|XL|XXL|XXXL))+$`;
const eligible = Prisma.sql`p.status = 'ACTIVE' AND NOT (${size} ~* ${ambiguousNumeric} OR ${size} ~* ${ambiguousNamed})`;
const joined = Prisma.sql`FROM product_variants v JOIN products p ON p.id=v."productId" JOIN categories c ON c.id=p."categoryId"`;
export async function inventory(req: AuthRequest, res: Response) {
  const q = z
    .object({
      search: z.string().trim().max(120).default(""),
      stock: z.enum(["ALL", "LOW", "OUT"]).default("ALL"),
      page: z.coerce.number().int().min(1).max(1000000).default(1),
    })
    .parse(req.query);
  // Match the existing catalogue search: terms may match different labels, accents and Arabic digits are normalized.
  const label = Prisma.sql`lower(translate(regexp_replace(normalize(concat_ws(' ', p.reference, p."nameFr", p."nameAr", p."nameEn", c."nameFr", c."nameAr", c."nameEn", v.sku, v.size, v.color, v."colorNameFr", v."colorNameAr", v."colorNameEn"), NFKD), '[̀-ًͯ-ٰٟـ]', '', 'g'), '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789'))`;
  const terms = q.search
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/ـ/g, "")
    .replace(/[٠-٩۰-۹]/g, (c) => String(c.charCodeAt(0) - (c >= "۰" ? 0x6f0 : 0x660)))
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  const search = terms.length
    ? Prisma.sql`AND ${Prisma.join(
        terms.map(
          (term) => Prisma.sql`${label} LIKE ${"%" + term.replace(/[\\%_]/g, "\\$&") + "%"}`,
        ),
        " AND ",
      )}`
    : Prisma.empty;
  const selected =
    q.stock === "OUT"
      ? Prisma.sql`AND v.stock=0`
      : q.stock === "LOW"
        ? Prisma.sql`AND v.stock BETWEEN 1 AND 3`
        : Prisma.empty;
  const data = await prisma.$transaction(
    async (tx) => {
      const [counts] = await tx.$queryRaw<{ ALL: number; LOW: number; OUT: number }[]>(
        Prisma.sql`SELECT count(*)::int AS "ALL", count(*) FILTER(WHERE v.stock BETWEEN 1 AND 3)::int AS "LOW", count(*) FILTER(WHERE v.stock=0)::int AS "OUT" ${joined} WHERE ${eligible} ${search}`,
      );
      const total = counts[q.stock],
        totalPages = Math.max(1, Math.ceil(total / 30)),
        page = Math.min(q.page, totalPages);
      const ids = await tx.$queryRaw<{ id: string }[]>(
        Prisma.sql`SELECT v.id ${joined} WHERE ${eligible} ${search} ${selected} ORDER BY v.stock, v.id LIMIT 30 OFFSET ${(page - 1) * 30}`,
      );
      const rows = await tx.productVariant.findMany({
        where: { id: { in: ids.map((v) => v.id) } },
        include: { product: { include: { category: true } } },
      });
      const byId = new Map(rows.map((v) => [v.id, v]));
      return {
        data: ids.map(({ id }) => {
          const { product, ...variant } = byId.get(id)!;
          return { product: { ...product, variants: [] }, variant };
        }),
        total,
        totalPages,
        page,
        counts,
      };
    },
    { isolationLevel: "RepeatableRead" },
  );
  res.setHeader("Cache-Control", "private, no-store");
  res.json({ success: true, ...data });
}
export async function overview(req: AuthRequest, res: Response) {
  const orders = canAdmin(req.user!, "orders.read"),
    catalogue = canAdmin(req.user!, "catalogue.manage") || canAdmin(req.user!, "content.manage");
  const today = storeCalendar(),
    dates = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today.day + "T12:00:00Z");
      d.setUTCDate(d.getUTCDate() - 6 + i);
      return d.toISOString().slice(0, 10);
    });
  const data = await prisma.$transaction(
    async (tx) => {
      const status = orders
        ? await tx.order.groupBy({
            by: ["status"],
            where: { deletedAt: null },
            _count: true,
            _sum: { totalAmount: true },
          })
        : [];
      // Use the application calendar for both filtering and bucketing. Database and
      // Node timezone databases can differ; SQL must not reinterpret the same day.
      const periods = Prisma.join(
        dates.map((date) => {
          const start = new Date(moroccoDayBoundary(date).replace(" ", "T") + "Z").toISOString();
          const end = new Date(
            moroccoDayBoundary(date, true).replace(" ", "T") + "Z",
          ).toISOString();
          return Prisma.sql`(${date}::text, ${start}::timestamp, ${end}::timestamp)`;
        }),
      );
      const dayRows = orders
        ? await tx.$queryRaw<{ day: string; count: number }[]>(Prisma.sql`
          WITH periods(day, start_at, end_at) AS (VALUES ${periods})
          SELECT periods.day, count(o.id)::int AS count
          FROM periods LEFT JOIN orders o ON o."deletedAt" IS NULL
            AND o."createdAt" >= periods.start_at AND o."createdAt" < periods.end_at
          GROUP BY periods.day`)
        : [];
      // Same scope as the shortcut, including past pages, excluding trash and closed incidents.
      const [attention] = orders
        ? await tx.$queryRaw<{ count: number }[]>(Prisma.sql`
            SELECT count(*)::int AS count FROM "orders"
            WHERE ${orderHistoryWhere(orderHistoryQuery.parse({ tracking: "ATTENTION" }))}`)
        : [{ count: null }];
      const [stock] = catalogue
        ? await tx.$queryRaw<{ low: number; out: number }[]>(
            Prisma.sql`SELECT count(*) FILTER(WHERE v.stock BETWEEN 1 AND 3)::int AS low,count(*) FILTER(WHERE v.stock=0)::int AS out ${joined} WHERE ${eligible}`,
          )
        : [{ low: null, out: null }];
      const count = (s: string) => status.find((row) => row.status === s)?._count ?? 0;
      return {
        orderTotal: orders ? status.reduce((sum, row) => sum + row._count, 0) : null,
        deliveryAttention: attention.count,
        pending: orders ? count("PENDING") : null,
        confirmed: orders ? count("CONFIRMED") : null,
        deliveredAmount: orders
          ? (status.find((row) => row.status === "DELIVERED")?._sum.totalAmount ?? 0)
          : null,
        activeProducts: catalogue ? await tx.product.count({ where: { status: "ACTIVE" } }) : null,
        low: stock.low,
        out: stock.out,
        days: orders
          ? dates.map((date) => ({
              date,
              count: dayRows.find((row) => row.day === date)?.count ?? 0,
            }))
          : null,
      };
    },
    { isolationLevel: "RepeatableRead" },
  );
  res.setHeader("Cache-Control", "private, no-store");
  res.json({ success: true, data });
}
