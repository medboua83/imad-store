import { operationsRouter } from "./operations";
import { Router } from "express";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import type { AuthRequest } from "../middleware/auth.middleware";
import { AppError } from "../middleware/error.middleware";
import { prisma } from "../lib/prisma";

type Tx = Prisma.TransactionClient;
const text = z
  .string()
  .trim()
  .min(2)
  .max(100)
  .regex(/^[^<>\x00-\x1F]+$/);
const id = z.uuid(),
  revision = z.number().int().positive();
const contact = z
  .object({
    name: text,
    email: z.string().trim().toLowerCase().max(254).email(),
    phone: z
      .string()
      .trim()
      .refine((v) => !v || /^\+?\d{8,15}$/.test(v.replace(/ /g, "")))
      .max(24),
  })
  .strict();
const offer = {
  plan: z.enum(["Starter", "Pro", "Business"]),
  price: z.number().int().min(1).max(99999999),
};
const domain = z
  .string()
  .trim()
  .toLowerCase()
  .max(253)
  .regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/);
const create = z
  .object({
    name: text,
    domain,
    owner: z.union([contact, id]),
    ...offer,
    trial: z.boolean(),
    due: z.iso.date(),
  })
  .strict();
const changes = z.discriminatedUnion("action", [
  z.object({ action: z.literal("suspend"), revision, note: text }).strict(),
  z.object({ action: z.literal("resume"), revision, note: text }).strict(),
  z.object({ action: z.literal("renew"), revision, ...offer, due: z.iso.date() }).strict(),
]);
function validDate(value: string, today: string) {
  if (value <= today || value > "2099-12-31")
    throw new AppError("Choisissez une échéance future, à l’heure du Maroc.");
}
function today() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Africa/Casablanca",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
type Shop = {
  id: string;
  merchant: string;
  name: string;
  domain: string;
  plan: string;
  price: number;
  trial: boolean;
  suspended: boolean;
  due: string;
  revision: number;
};
type Merchant = { id: string; name: string; email: string; phone: string; revision: number };
export function status(s: Shop, date: string) {
  return s.suspended ? "paused" : s.due <= date ? "expired" : s.trial ? "trial" : "active";
}
export function summary(rows: Shop[], date: string) {
  const shops = rows.map((s) => ({
    ...s,
    status: status(s, date),
    days: (Date.parse(s.due) - Date.parse(date)) / 86400000,
  }));
  const active = shops.filter((s) => s.status === "active");
  return {
    today: date,
    shops,
    mrr: active.reduce((a, s) => a + s.price, 0),
    active: active.length,
    dueSoon: shops.filter((s) => s.days > 0 && s.days <= 7 && !s.suspended).length,
  };
}
async function event(
  tx: Tx,
  actor: string,
  merchant: string,
  shop: string | null,
  action: string,
  note: string,
) {
  await tx.$executeRaw`INSERT INTO operator_business_events(actor,merchant,shop,action,note) VALUES (${actor},${merchant}::uuid,${shop}::uuid,${action},${note})`;
}
const stale = () =>
  new AppError("Cette fiche a changé. Actualisez la liste avant de continuer.", 409);
function describe(s: { plan: string; price: number; due: string; trial: boolean }) {
  return (
    (s.trial ? "Essai · " : "") +
    s.plan +
    " · " +
    (s.price / 100).toFixed(2) +
    " MAD/mois · " +
    s.due
  );
}
export function commercialRouter(
  check: (tx: Tx, req: AuthRequest) => Promise<void>,
  portalOrigin: string,
) {
  const router = Router();
  router.use(operationsRouter(check));
  // check() acquires the team transaction lock. Read fresh versions after waiting for it.
  function change<T>(req: AuthRequest, fn: (tx: Tx, actor: string) => Promise<T>) {
    return prisma.$transaction(
      async (tx) => {
        await check(tx, req);
        return fn(tx, req.user!.id);
      },
      { isolationLevel: "ReadCommitted" },
    );
  }
  router.get("/", async (_req, res) => {
    const data = await prisma.$transaction(
      async (tx) => {
        const rows = await tx.$queryRaw<
          Shop[]
        >`SELECT id,merchant,name,domain,plan,price,trial,suspended,to_char(due,'YYYY-MM-DD') AS due,revision FROM operator_businesses ORDER BY suspended,due,domain`;
        const merchants = await tx.$queryRaw<
          Merchant[]
        >`SELECT id,name,email,phone,revision FROM operator_merchants ORDER BY name,id`;
        const report = summary(rows, today());
        const [installed] = await tx.$queryRaw<
          { ok: boolean }[]
        >`SELECT to_regclass('public.operator_hosting') IS NOT NULL AS ok`;
        if (!installed.ok) return { ...report, merchants };
        const [policy] = await tx.$queryRaw<
          { ok: boolean }[]
        >`SELECT to_regclass('public.operator_hosting_policy') IS NOT NULL AS ok`;
        const zone = policy.ok
          ? (
              await tx.$queryRaw<
                { zone: string; capacity: number }[]
              >`SELECT zone,capacity FROM public.operator_hosting_policy`
            )[0]
          : undefined;
        type Hosting = {
          domain: string;
          shop: string | null;
          state: string;
          revision: number;
          fresh: boolean;
          privateTls: boolean;
          expires: string | null;
        };
        const slots = await tx.$queryRaw<
          Hosting[]
        >`SELECT domain,shop,revision,state,private_tls AS "privateTls",to_char(expires,'YYYY-MM-DD') AS expires,coalesce(checked > now()-interval '90 seconds',false) AS fresh FROM public.operator_hosting`;
        return {
          ...report,
          merchants,
          ...(zone
            ? {
                hostingZone: zone.zone,
                remainingSlots: Math.max(
                  0,
                  zone.capacity - slots.filter((v) => v.domain.endsWith("." + zone.zone)).length,
                ),
              }
            : {}),
          availableDomains: slots
            .filter((h) => !rows.some((s) => s.domain === h.domain) && !h.shop)
            .map((h) => h.domain),
          shops: report.shops.map((s) => {
            const h = slots.find((v) => v.domain === s.domain && (!v.shop || v.shop === s.id));
            if (!h) return s;
            const blocked = s.status === "expired" || s.suspended;
            const state =
              h.state === "reserved"
                ? "preparing"
                : !h.fresh
                  ? "stale"
                  : ["error", "dns", "certificate"].includes(h.state) && !blocked
                    ? h.state
                    : h.state === "error"
                      ? "error"
                      : h.revision !== s.revision || h.state !== (blocked ? "blocked" : "online")
                        ? "preparing"
                        : h.state;
            return { ...s, hosting: { state, privateTls: h.privateTls, expires: h.expires } };
          }),
        };
      },
      { isolationLevel: "RepeatableRead" },
    );
    res.json({ success: true, data });
  });
  router.get("/shops/:id/history", async (req, res) => {
    const key = id.parse(req.params.id);
    const data =
      await prisma.$queryRaw`SELECT e.recorded,e.action,e.note,u."firstName" AS actor FROM operator_business_events e
  JOIN operator_businesses b ON b.id=${key}::uuid AND (e.shop=b.id OR (e.shop IS NULL AND e.merchant=b.merchant))
  LEFT JOIN users u ON u.id=e.actor ORDER BY e.id DESC LIMIT 50`;
    res.json({ success: true, data });
  });
  router.post("/shops", async (req, res) => {
    const b = create.parse(req.body);
    if ("https://" + b.domain === portalOrigin)
      throw new AppError("Le domaine du portail est réservé.");
    if (b.domain === "boutiques.imadmode.com")
      throw new AppError("Domaine réservé à la plateforme.");
    const data = await change(req, async (tx, actor) => {
      if (b.domain.endsWith(".boutiques.imadmode.com")) {
        const slug = b.domain.split(".")[0];
        if (
          !/^[a-z][a-z0-9-]{0,39}[a-z0-9]\.boutiques\.imadmode\.com$/.test(b.domain) ||
          slug.startsWith("xn--") ||
          "www admin api mail smtp imap operateur demo support login imadmode autodiscover webmail ns1 ns2 ftp"
            .split(" ")
            .includes(slug)
        )
          throw new AppError("Choisissez une autre adresse de boutique.");
        const [available] = await tx.$queryRaw<
          { ok: boolean }[]
        >`SELECT to_regclass('public.operator_hosting_policy') IS NOT NULL AS ok`;
        if (!available.ok) throw new AppError("Installation automatique indisponible.", 409);
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(228013)`;
        const [capacity] = await tx.$queryRaw<
          { ok: boolean }[]
        >`SELECT capacity > (SELECT count(*) FROM public.operator_hosting WHERE domain LIKE '%.boutiques.imadmode.com') AS ok FROM public.operator_hosting_policy`;
        if (!capacity?.ok)
          throw new AppError(
            "Capacité atteinte. Vérifiez les ressources avant toute nouvelle installation.",
            409,
          );
      }
      validDate(b.due, today());
      const owner = b.owner;
      const [m] =
        typeof owner === "string"
          ? await tx.$queryRaw<
              { id: string }[]
            >`SELECT id FROM operator_merchants WHERE id=${owner}::uuid`
          : await tx.$queryRaw<
              { id: string }[]
            >`INSERT INTO operator_merchants(name,email,phone) VALUES (${owner.name},${owner.email},${owner.phone}) ON CONFLICT DO NOTHING RETURNING id`;
      if (!m)
        throw new AppError("Choisissez un marchand existant ou vérifiez l’adresse e-mail.", 409);
      const [shop] = await tx.$queryRaw<
        { id: string }[]
      >`INSERT INTO operator_businesses(name,domain,merchant,plan,price,trial,due)
     VALUES (${b.name},${b.domain},${m.id}::uuid,${b.plan},${b.price},${b.trial},${b.due}::date) ON CONFLICT DO NOTHING RETURNING id`;
      if (!shop) throw new AppError("Cette boutique existe déjà pour ce domaine.", 409);
      await event(tx, actor, m.id, shop.id, "create", describe(b));
      return shop;
    });
    res.status(201).json({ success: true, data });
  });
  router.post("/merchants/:id", async (req, res) => {
    const key = id.parse(req.params.id),
      b = contact.extend({ revision }).parse(req.body);
    await change(req, async (tx, actor) => {
      if (
        (
          await tx.$queryRaw<
            unknown[]
          >`SELECT 1 FROM operator_merchants WHERE email=${b.email} AND id<>${key}::uuid`
        ).length
      )
        throw new AppError("Cet e-mail est déjà associé à un autre marchand.", 409);
      if (
        (await tx.$executeRaw`UPDATE operator_merchants SET name=${b.name},phone=${b.phone},email=${b.email},revision=revision+1 WHERE id=${key}::uuid AND revision=${b.revision}`) !==
        1
      )
        throw stale();
      await event(tx, actor, key, null, "contact", "Coordonnées mises à jour");
    });
    res.json({ success: true });
  });
  router.post("/shops/:id", async (req, res) => {
    const key = id.parse(req.params.id),
      b = changes.parse(req.body);
    await change(req, async (tx, actor) => {
      const [s] = await tx.$queryRaw<
        Shop[]
      >`SELECT id,merchant,name,domain,plan,price,trial,suspended,to_char(due,'YYYY-MM-DD') AS due,revision FROM operator_businesses WHERE id=${key}::uuid FOR UPDATE`;
      if (!s || s.revision !== b.revision) throw stale();
      const date = today();
      if (b.action === "renew") {
        validDate(b.due, date);
        if (!s.trial && b.due <= s.due)
          throw new AppError("La nouvelle échéance doit prolonger l’abonnement.");
        await tx.$executeRaw`UPDATE operator_businesses SET plan=${b.plan},price=${b.price},due=${b.due}::date,trial=false,revision=revision+1 WHERE id=${key}::uuid`;
        await event(tx, actor, s.merchant, key, b.action, describe({ ...b, trial: false }));
      } else {
        const pause = b.action === "suspend";
        if (s.suspended === pause) throw stale();
        if (s.due <= date) throw new AppError("Renouvelez d’abord l’abonnement expiré.", 409);
        await tx.$executeRaw`UPDATE operator_businesses SET suspended=${pause},revision=revision+1 WHERE id=${key}::uuid`;
        await event(tx, actor, s.merchant, key, b.action, b.note);
      }
    });
    res.json({ success: true });
  });
  return router;
}
