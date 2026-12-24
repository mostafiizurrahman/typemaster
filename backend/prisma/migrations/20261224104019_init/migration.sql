-- CreateTable
CREATE TABLE "public"."guests" (
    "id" UUID NOT NULL,
    "credential_hash" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "last_seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "guests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "guests_credential_hash_key" ON "public"."guests"("credential_hash");

-- CreateIndex
CREATE INDEX "guests_expires_at_idx" ON "public"."guests"("expires_at");
