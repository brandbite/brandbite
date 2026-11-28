-- A reminder someone left for themselves on Home is told to them once, around
-- the start of its day.
ALTER TYPE "NotificationType" ADD VALUE 'PERSONAL_REMINDER';

ALTER TABLE "PersonalReminder" ADD COLUMN "notifiedAt" TIMESTAMP(3);

-- Reminders written before this existed and already due are not announced late.
UPDATE "PersonalReminder" SET "notifiedAt" = CURRENT_TIMESTAMP WHERE "dueAt" <= CURRENT_TIMESTAMP;
