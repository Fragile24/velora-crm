-- English and Vietnamese are the supported interface languages.
UPDATE "tenants"
SET "default_locale" = 'en'
WHERE "default_locale" NOT IN ('en', 'vi');

UPDATE "users"
SET "preferred_locale" = NULL
WHERE "preferred_locale" IS NOT NULL
  AND "preferred_locale" NOT IN ('en', 'vi');
