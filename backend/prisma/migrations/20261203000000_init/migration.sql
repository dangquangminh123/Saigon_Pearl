-- Saigon Purrs Admin Dashboard Initial Schema & Integrity Constraints
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enum for media lifecycle
CREATE TYPE "media_asset_state" AS ENUM ('PENDING', 'READY', 'FAILED', 'DELETING');

-- 1. Admin Users
CREATE TABLE "admin_users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "email" VARCHAR(254) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "admin_users_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "chk_admin_users_email_normalized" CHECK (char_length(btrim("email")) >= 3 AND "email" = lower(btrim("email"))),
    CONSTRAINT "chk_admin_users_password_hash_nonempty" CHECK (char_length("password_hash") >= 32)
);

CREATE UNIQUE INDEX "admin_users_email_key" ON "admin_users"("email");

-- 2. Admin Sessions
CREATE TABLE "admin_sessions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "admin_id" UUID NOT NULL,
    "token_hash" VARCHAR(128) NOT NULL,
    "csrf_token_hash" VARCHAR(128) NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "admin_sessions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "chk_admin_sessions_token_len" CHECK (char_length("token_hash") = 64 AND char_length("csrf_token_hash") = 64)
);

CREATE UNIQUE INDEX "admin_sessions_token_hash_key" ON "admin_sessions"("token_hash");
CREATE INDEX "idx_admin_sessions_admin_id" ON "admin_sessions"("admin_id");
CREATE INDEX "idx_admin_sessions_expires_at" ON "admin_sessions"("expires_at");

ALTER TABLE "admin_sessions"
    ADD CONSTRAINT "admin_sessions_admin_id_fkey"
    FOREIGN KEY ("admin_id") REFERENCES "admin_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 3. Facebook Posts (2-field external link directory)
CREATE TABLE "facebook_posts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "title" VARCHAR(200) NOT NULL,
    "facebook_url" VARCHAR(1024) NOT NULL,
    "normalized_url" VARCHAR(1024) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "facebook_posts_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "chk_facebook_posts_title_nonempty" CHECK (char_length(btrim("title")) BETWEEN 1 AND 200),
    CONSTRAINT "chk_facebook_posts_https_url" CHECK ("facebook_url" LIKE 'https://%' AND "normalized_url" LIKE 'https://%')
);

CREATE UNIQUE INDEX "facebook_posts_normalized_url_key" ON "facebook_posts"("normalized_url");
CREATE INDEX "idx_facebook_posts_created_id" ON "facebook_posts"("created_at" DESC, "id" DESC);

-- 4. Media Assets (Supabase Storage metadata)
CREATE TABLE "media_assets" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "bucket" VARCHAR(128) NOT NULL,
    "object_key" VARCHAR(512) NOT NULL,
    "mime_type" VARCHAR(64) NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "alt_text" VARCHAR(240),
    "state" "media_asset_state" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "chk_media_assets_positive_dims" CHECK ("size_bytes" > 0 AND "size_bytes" <= 5242880 AND "width" > 0 AND "width" <= 8000 AND "height" > 0 AND "height" <= 8000),
    CONSTRAINT "chk_media_assets_object_key_nonempty" CHECK (char_length(btrim("object_key")) >= 5)
);

CREATE UNIQUE INDEX "media_assets_object_key_key" ON "media_assets"("object_key");
CREATE INDEX "idx_media_assets_state_created" ON "media_assets"("state", "created_at" DESC);

-- 5. Site Sections (Versioned per-page/per-section content & slot config)
CREATE TABLE "site_sections" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "page_key" VARCHAR(64) NOT NULL,
    "section_key" VARCHAR(64) NOT NULL,
    "content_vi" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "content_en" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "site_sections_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "chk_site_sections_positive_version" CHECK ("version" >= 1),
    CONSTRAINT "chk_site_sections_keys_nonempty" CHECK (char_length(btrim("page_key")) >= 1 AND char_length(btrim("section_key")) >= 1)
);

CREATE UNIQUE INDEX "uq_site_sections_page_section" ON "site_sections"("page_key", "section_key");

-- 6. Section Media Slot Bindings (ON DELETE RESTRICT prevents deleting active media)
CREATE TABLE "section_media" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "section_id" UUID NOT NULL,
    "slot_key" VARCHAR(64) NOT NULL,
    "media_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "section_media_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "chk_section_media_slot_nonempty" CHECK (char_length(btrim("slot_key")) >= 1)
);

CREATE UNIQUE INDEX "uq_section_media_section_slot" ON "section_media"("section_id", "slot_key");
CREATE INDEX "idx_section_media_media_id" ON "section_media"("media_id");

ALTER TABLE "section_media"
    ADD CONSTRAINT "section_media_section_id_fkey"
    FOREIGN KEY ("section_id") REFERENCES "site_sections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "section_media"
    ADD CONSTRAINT "section_media_media_id_fkey"
    FOREIGN KEY ("media_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Privilege & RLS Defense-in-Depth for Supabase / PostgREST roles
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
        REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        REVOKE ALL ON ALL TABLES IN SCHEMA public FROM authenticated;
    END IF;
END
$$;

ALTER TABLE "admin_users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "admin_sessions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "facebook_posts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "media_assets" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "site_sections" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "section_media" ENABLE ROW LEVEL SECURITY;
