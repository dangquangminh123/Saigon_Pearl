-- Upgrade Admin Authentication to Short-Lived Access Token + Rotating Refresh Token + Anti-Hijack Security
DELETE FROM "admin_sessions";

ALTER TABLE "admin_users"
    ADD COLUMN "failed_login_count" INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN "locked_until" TIMESTAMPTZ(6),
    ADD COLUMN "password_changed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ADD CONSTRAINT "chk_admin_users_failed_login_nonneg" CHECK ("failed_login_count" >= 0);

ALTER TABLE "admin_sessions"
    ADD COLUMN "access_expires_at" TIMESTAMPTZ(6) NOT NULL,
    ADD COLUMN "refresh_token_hash" VARCHAR(128) NOT NULL,
    ADD COLUMN "prev_refresh_token_hash" VARCHAR(128),
    ADD COLUMN "user_agent_hash" VARCHAR(64),
    ADD COLUMN "device_label" VARCHAR(120) NOT NULL DEFAULT 'Trình duyệt quản trị',
    ADD COLUMN "last_used_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN "revoke_reason" VARCHAR(64),
    ADD CONSTRAINT "chk_admin_sessions_refresh_len" CHECK (
        char_length("refresh_token_hash") = 64
        AND ("prev_refresh_token_hash" IS NULL OR char_length("prev_refresh_token_hash") = 64)
    );

CREATE UNIQUE INDEX "admin_sessions_refresh_token_hash_key" ON "admin_sessions"("refresh_token_hash");
CREATE INDEX "idx_admin_sessions_prev_refresh_hash" ON "admin_sessions"("prev_refresh_token_hash");
