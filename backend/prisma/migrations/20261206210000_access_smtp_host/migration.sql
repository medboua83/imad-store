-- Existing Gmail settings and encrypted secrets are preserved.
ALTER TABLE "gmail_config" ADD COLUMN "smtpHost" TEXT NOT NULL DEFAULT 'smtp.gmail.com';
