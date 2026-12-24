CREATE TABLE "user_sessions" (
    "id" UUID NOT NULL,
    "user_id" INTEGER NOT NULL,
    "auth_version" INTEGER NOT NULL,
    "user_agent" VARCHAR(255),
    "ip_address" VARCHAR(64),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "revoked_at" TIMESTAMP(3),

    CONSTRAINT "user_sessions_pkey"
        PRIMARY KEY ("id")
);

CREATE INDEX "user_sessions_user_id_created_at_idx"
ON "user_sessions" ("user_id", "created_at");

CREATE INDEX "user_sessions_user_id_revoked_at_expires_at_idx"
ON "user_sessions" ("user_id", "revoked_at", "expires_at");

ALTER TABLE "user_sessions"
ADD CONSTRAINT "user_sessions_user_id_fkey"
FOREIGN KEY ("user_id")
REFERENCES "users" ("id")
ON DELETE CASCADE
ON UPDATE CASCADE;