import type { Response } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import type { AuthRequest } from "../middleware/auth.middleware";
import { AppError } from "../middleware/error.middleware";
import { prisma } from "../lib/prisma";
import { objectIdSchema } from "../lib/validation";
import { canAdmin } from "@imad-store/shared";

const query = z
  .object({
    queue: z.enum(["READY", "LATER", "INVALID"]).default("READY"),
    mine: z.enum(["0", "1"]).default("0"),
    page: z.coerce.number().int().positive().max(1000000).default(1),
  })
  .strict();

type Row = {
  id: string;
  customerName: string | null;
  customerPhone: string | null;
  city: string | null;
  totalAmount: number;
  createdAt: Date;
  assigneeName: string | null;
  remindAt: Date | null;
  outcome: string;
  revision: number;
};
export async function worklist(req: AuthRequest, res: Response) {
  const q = query.parse(req.query);
  const now = new Date();
  // Take the latest snapshot BEFORE filtering the assignee. Never paginate pending orders first.
  const eligible = Prisma.sql`
    FROM orders o LEFT JOIN LATERAL (
      SELECT f.* FROM order_followups f WHERE f."orderId"=o.id ORDER BY revision DESC LIMIT 1
    ) f ON TRUE
    WHERE o.status='PENDING' AND o."deletedAt" IS NULL
    ${q.mine === "1" ? Prisma.sql`AND f."assigneeId"=${req.user!.id}` : Prisma.empty}`;
  const bucket = Prisma.sql`CASE WHEN f.outcome='WRONG_NUMBER' THEN 'INVALID'
    WHEN f."remindAt" > ${now} THEN 'LATER' ELSE 'READY' END`;
  const data = await prisma.$transaction(
    async (tx) => {
      const counts = { READY: 0, LATER: 0, INVALID: 0 };
      for (const row of await tx.$queryRaw<{ queue: keyof typeof counts; n: number }[]>`
        SELECT ${bucket} AS queue,count(*)::int AS n ${eligible} GROUP BY 1`)
        counts[row.queue] = row.n;
      const pages = Math.max(1, Math.ceil(counts[q.queue] / 6)),
        page = Math.min(q.page, pages);
      const rows = await tx.$queryRaw<Row[]>`
        SELECT o.id,COALESCE(o."customerName",o."fullName") AS "customerName",
          COALESCE(o."customerPhone",o.phone) AS "customerPhone",o.city,o."totalAmount",o."createdAt",
          f."assigneeName",f."remindAt",COALESCE(f.outcome,'NEW') AS outcome,COALESCE(f.revision,0) AS revision
        ${eligible} AND (${bucket})=${q.queue}
        ORDER BY f."remindAt" ASC NULLS LAST,o."createdAt",o.id LIMIT 6 OFFSET ${(page - 1) * 6}`;
      return { counts, rows, page, pages, now };
    },
    { isolationLevel: "RepeatableRead" },
  );
  res.json({ success: true, data });
}
const person = { id: true, firstName: true, lastName: true } as const;
const name = (p: { firstName: string; lastName: string }) =>
  [p.firstName, p.lastName].join(" ").trim();
const eligibleTeam: Prisma.UserWhereInput = {
  isActive: true,
  mustSetPassword: false,
  OR: [
    { role: "ADMIN" },
    { role: "STAFF", permissions: { hasEvery: ["orders.read", "orders.write"] } },
  ],
};
export async function followUp(req: AuthRequest, res: Response) {
  const order = await prisma.order.findFirst({
    where: { id: req.params.id, deletedAt: null },
    select: { status: true, followups: { orderBy: { revision: "desc" } } },
  });
  if (!order) throw new AppError("Commande introuvable", 404);
  const team =
    order.status === "PENDING" && canAdmin(req.user!, "orders.write")
      ? await prisma.user.findMany({
          where: eligibleTeam,
          select: person,
          orderBy: [{ firstName: "asc" }, { id: "asc" }],
        })
      : [];
  res.json({
    success: true,
    data: {
      history: order.followups,
      pending: order.status === "PENDING",
      team: team.map((p) => ({ id: p.id, name: name(p) })),
      me: req.user!.id,
    },
  });
}
const action = z
  .object({
    revision: z.number().int().nonnegative(),
    assigneeId: objectIdSchema.nullable(),
    outcome: z.enum(["NEW", "CALLBACK", "WRONG_NUMBER", "NO_ANSWER"]),
    remindAt: z.iso.datetime().nullable(),
    note: z.string().trim().max(500),
  })
  .strict();

export async function recordFollowUp(req: AuthRequest, res: Response) {
  const body = action.parse(req.body),
    orderId = req.params.id;
  const remindAt = body.remindAt ? new Date(body.remindAt) : null;
  if (
    (body.outcome === "CALLBACK" && !remindAt) ||
    (remindAt &&
      (!["CALLBACK", "NO_ANSWER"].includes(body.outcome) || remindAt.getTime() <= Date.now()))
  )
    throw new AppError("Vérifiez la date du rappel", 400);
  const data = await prisma.$transaction(
    async (tx) => {
      // Serialize competing edits and order transitions, without writing to orders or triggering dispatch.
      const [order] = await tx.$queryRaw<{ status: string }[]>`SELECT status FROM orders
      WHERE id=${orderId} AND "deletedAt" IS NULL FOR UPDATE`;
      if (!order) throw new AppError("Commande introuvable", 404);
      const previous = await tx.orderFollowUp.findFirst({
        where: { orderId },
        orderBy: { revision: "desc" },
      });
      if (order.status !== "PENDING" || (previous?.revision ?? 0) !== body.revision)
        throw new AppError("Suivi modifié ou commande déjà traitée", 409);
      const actor = await tx.user.findFirst({
        where: { ...eligibleTeam, id: req.user!.id },
        select: person,
      });
      if (!actor) throw new AppError("Accès refusé", 403);
      const assignee = body.assigneeId
        ? await tx.user.findFirst({
            where: { ...eligibleTeam, id: body.assigneeId },
            select: person,
          })
        : null;
      if (body.assigneeId && !assignee) throw new AppError("Responsable indisponible", 400);
      return tx.orderFollowUp.create({
        data: {
          ...body,
          remindAt,
          revision: body.revision + 1,
          orderId,
          actorId: actor.id,
          actorName: name(actor),
          assigneeName: assignee ? name(assignee) : null,
        },
      });
    },
    { isolationLevel: "ReadCommitted" },
  );
  res.status(201).json({ success: true, data });
}
