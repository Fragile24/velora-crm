-- Enforce one active session per user at the database level.
CREATE UNIQUE INDEX "user_sessions_one_active_per_user"
  ON "user_sessions"("user_id")
  WHERE "revoked_at" IS NULL;
