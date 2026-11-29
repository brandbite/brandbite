-- Personal reminders get a time of day, a lead time for their notification,
-- the moment the owner is told next, and an optional request they are about.
ALTER TABLE "PersonalReminder" ADD COLUMN "hasTime" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "PersonalReminder" ADD COLUMN "notifyBeforeMinutes" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "PersonalReminder" ADD COLUMN "notifyAt" TIMESTAMP(3);
ALTER TABLE "PersonalReminder" ADD COLUMN "ticketId" TEXT;

CREATE INDEX "PersonalReminder_notifyAt_idx" ON "PersonalReminder"("notifyAt");

ALTER TABLE "PersonalReminder" ADD CONSTRAINT "PersonalReminder_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "Ticket"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Reminders written before this existed and not yet announced: nine in the
-- morning of their day, the rule day-only reminders follow from now on.
UPDATE "PersonalReminder"
SET "notifyAt" = "dueAt" + INTERVAL '9 hours'
WHERE "doneAt" IS NULL AND "notifiedAt" IS NULL AND "dueAt" + INTERVAL '9 hours' > CURRENT_TIMESTAMP;
