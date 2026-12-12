ALTER TABLE "live_sessions" ADD COLUMN "videoProvider" TEXT NOT NULL DEFAULT 'YOUTUBE';
ALTER TABLE "live_sessions" ADD CONSTRAINT "live_sessions_video_provider_check"
  CHECK ("videoProvider" IN ('YOUTUBE', 'MEDIAMTX'));
