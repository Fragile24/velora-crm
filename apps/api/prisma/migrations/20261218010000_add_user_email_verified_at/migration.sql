-- Track when a user's email address has been verified by a trusted identity provider.
-- Existing accounts remain unverified (NULL) until an OAuth identity proves ownership.
ALTER TABLE "users" ADD COLUMN "email_verified_at" TIMESTAMP(3);
