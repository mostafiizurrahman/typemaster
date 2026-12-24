-- CreateEnum
CREATE TYPE "public"."TypingTestType" AS ENUM ('QUOTE', 'PARAGRAPH', 'CUSTOM', 'NUMBERS', 'PUNCTUATION', 'MIXED', 'WORD_COUNT', 'ASSESSMENT', 'PRACTICE');

-- CreateEnum
CREATE TYPE "public"."PracticeStage" AS ENUM ('KEYS', 'COMBINATIONS', 'WORDS', 'SENTENCES', 'ASSESSMENT', 'CUSTOM');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "public"."TypingTestMode" ADD VALUE 'WORD_COUNT';
ALTER TYPE "public"."TypingTestMode" ADD VALUE 'PRACTICE';

-- AlterTable
ALTER TABLE "public"."bigram_timings" ADD COLUMN     "is_correct" BOOLEAN;

-- AlterTable
ALTER TABLE "public"."typing_test_results" ADD COLUMN     "duration_seconds" INTEGER,
ADD COLUMN     "practice_session_id" UUID,
ADD COLUMN     "test_type" "public"."TypingTestType" NOT NULL DEFAULT 'PARAGRAPH',
ADD COLUMN     "word_count" INTEGER;

-- CreateTable
CREATE TABLE "public"."key_performance" (
    "id" UUID NOT NULL,
    "guest_id" UUID NOT NULL,
    "test_result_id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "correct_count" INTEGER NOT NULL DEFAULT 0,
    "incorrect_count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "key_performance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."practice_sessions" (
    "id" UUID NOT NULL,
    "guest_id" UUID NOT NULL,
    "stage" "public"."PracticeStage" NOT NULL,
    "target_hash" TEXT NOT NULL,
    "target_length" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "practice_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "key_performance_guest_id_key_idx" ON "public"."key_performance"("guest_id", "key");

-- CreateIndex
CREATE UNIQUE INDEX "key_performance_test_result_id_key_key" ON "public"."key_performance"("test_result_id", "key");

-- CreateIndex
CREATE INDEX "practice_sessions_guest_id_stage_completed_at_idx" ON "public"."practice_sessions"("guest_id", "stage", "completed_at");

-- CreateIndex
CREATE UNIQUE INDEX "typing_test_results_practice_session_id_key" ON "public"."typing_test_results"("practice_session_id");

-- AddForeignKey
ALTER TABLE "public"."typing_test_results" ADD CONSTRAINT "typing_test_results_practice_session_id_fkey" FOREIGN KEY ("practice_session_id") REFERENCES "public"."practice_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."key_performance" ADD CONSTRAINT "key_performance_guest_id_fkey" FOREIGN KEY ("guest_id") REFERENCES "public"."guests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."key_performance" ADD CONSTRAINT "key_performance_test_result_id_fkey" FOREIGN KEY ("test_result_id") REFERENCES "public"."typing_test_results"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."practice_sessions" ADD CONSTRAINT "practice_sessions_guest_id_fkey" FOREIGN KEY ("guest_id") REFERENCES "public"."guests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
