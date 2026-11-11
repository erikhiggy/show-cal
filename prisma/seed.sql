-- Seeds the single hardcoded user. Idempotent: run with `npm run db:seed`.
INSERT INTO "User" ("id", "name", "timezone")
VALUES ('linds', 'Lindsey Higginbotham', 'America/New_York')
ON CONFLICT ("id") DO NOTHING;
