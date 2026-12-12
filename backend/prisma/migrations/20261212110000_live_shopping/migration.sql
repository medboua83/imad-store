CREATE TABLE "live_sessions" (
 "id" TEXT PRIMARY KEY DEFAULT substr(replace(gen_random_uuid()::text, '-', ''), 1, 24),
 "title" TEXT NOT NULL,
 "status" TEXT NOT NULL DEFAULT 'DRAFT' CHECK ("status" IN ('DRAFT','SCHEDULED','LIVE','ENDED')),
 "activeSlot" TEXT UNIQUE CHECK ("activeSlot" IS NULL OR "activeSlot" = 'live'),
 "videoId" TEXT,
 "scheduledAt" TIMESTAMP(3), "startedAt" TIMESTAMP(3), "endedAt" TIMESTAMP(3),
 "productIds" TEXT[] NOT NULL,
 "currentIndex" INTEGER NOT NULL DEFAULT 0 CHECK ("currentIndex" >= 0),
 "revision" INTEGER NOT NULL DEFAULT 0,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "live_active_status" CHECK (("status" = 'LIVE') = ("activeSlot" = 'live' AND "activeSlot" IS NOT NULL))
);
CREATE INDEX "live_sessions_status_createdAt_idx" ON "live_sessions"("status", "createdAt");
CREATE TABLE "live_presentations" (
 "id" TEXT PRIMARY KEY DEFAULT substr(replace(gen_random_uuid()::text, '-', ''), 1, 24),
 "sessionId" TEXT NOT NULL REFERENCES "live_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "productId" TEXT NOT NULL,
 "productName" TEXT NOT NULL,
 "productReference" TEXT NOT NULL,
 "revision" INTEGER NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE ("sessionId", "revision")
);
ALTER TABLE "orders" ADD COLUMN "liveSessionId" TEXT REFERENCES "live_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 ADD COLUMN "livePresentationId" TEXT REFERENCES "live_presentations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "orders_liveSessionId_createdAt_idx" ON "orders"("liveSessionId", "createdAt");
ALTER TABLE "orders" ADD CONSTRAINT "orders_live_selection_pair" CHECK (("liveSessionId" IS NULL) = ("livePresentationId" IS NULL));
