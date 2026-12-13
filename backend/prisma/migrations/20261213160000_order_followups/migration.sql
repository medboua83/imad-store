CREATE TABLE "order_followups" (
    "orderId" TEXT NOT NULL REFERENCES "orders"("id") ON DELETE CASCADE,
    "revision" INTEGER NOT NULL CHECK ("revision" > 0),
    "actorId" TEXT NOT NULL,
    "actorName" TEXT NOT NULL,
    "assigneeId" TEXT,
    "assigneeName" TEXT,
    "outcome" TEXT NOT NULL CHECK ("outcome" IN ('NEW','NO_ANSWER','CALLBACK','WRONG_NUMBER')),
    "remindAt" TIMESTAMP(3),
    "note" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY ("orderId","revision"),
    CHECK (("outcome" = 'CALLBACK' AND "remindAt" IS NOT NULL)
       OR ("outcome" = 'NO_ANSWER') OR ("outcome" IN ('NEW','WRONG_NUMBER') AND "remindAt" IS NULL))
);
