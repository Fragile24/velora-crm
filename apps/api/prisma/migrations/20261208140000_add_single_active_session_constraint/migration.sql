-- Keep only the most recently seen session active per user before enforcing uniqueness.
UPDATE "user_sessions"
SET "revoked_at" = NOW(), "revoked_reason" = 'DUPLICATE_SESSION_CLEANUP'
WHERE "revoked_at" IS NULL
  AND "id" NOT IN (
    SELECT DISTINCT ON ("user_id") "id"
    FROM "user_sessions"
    WHERE "revoked_at" IS NULL
    ORDER BY "user_id", "last_seen_at" DESC, "created_at" DESC
  );

-- Enforce one active session per user at the database level.
CREATE UNIQUE INDEX "user_sessions_one_active_per_user"
  ON "user_sessions"("user_id")
  WHERE "revoked_at" IS NULL;
