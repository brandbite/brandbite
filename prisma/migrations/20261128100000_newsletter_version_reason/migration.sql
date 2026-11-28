-- Why a newsletter version was kept: NULL for the regular copy made while
-- saving, 'ai' right after AI wrote into the newsletter, 'restore' for the
-- state someone had just before going back to an earlier version, 'manual'
-- for one a person saved on purpose, which can carry a name.
ALTER TABLE "NewsletterVersion" ADD COLUMN "reason" TEXT;
ALTER TABLE "NewsletterVersion" ADD COLUMN "name" TEXT;
