-- Hub tools a person starred on the "All tools" page.
ALTER TABLE "UserAccount" ADD COLUMN "favoriteToolIds" TEXT[] DEFAULT ARRAY[]::TEXT[];
