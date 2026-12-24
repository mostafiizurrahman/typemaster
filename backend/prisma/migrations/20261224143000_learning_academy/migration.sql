-- CreateEnum
CREATE TYPE "public"."LessonProgressStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED');

-- CreateEnum
CREATE TYPE "public"."TypingTestMode" AS ENUM ('TIMED', 'ASSESSMENT');

-- CreateTable
CREATE TABLE "public"."courses" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "courses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."stages" (
    "id" TEXT NOT NULL,
    "course_id" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."lessons" (
    "id" TEXT NOT NULL,
    "stage_id" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "minimum_accuracy" DOUBLE PRECISION NOT NULL DEFAULT 85,
    "minimum_net_wpm" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "minimum_correct_chars" INTEGER NOT NULL DEFAULT 5,
    "estimated_minutes" INTEGER NOT NULL DEFAULT 3,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lessons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."lesson_progress" (
    "id" UUID NOT NULL,
    "guest_id" UUID NOT NULL,
    "lesson_id" TEXT NOT NULL,
    "status" "public"."LessonProgressStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "best_net_wpm" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "best_accuracy" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "lesson_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."typing_test_results" (
    "id" UUID NOT NULL,
    "guest_id" UUID NOT NULL,
    "lesson_id" TEXT,
    "client_result_id" TEXT NOT NULL,
    "mode" "public"."TypingTestMode" NOT NULL,
    "target_length" INTEGER NOT NULL,
    "total_typed_characters" INTEGER NOT NULL,
    "correct_keystrokes" INTEGER NOT NULL,
    "incorrect_keystrokes" INTEGER NOT NULL,
    "uncorrected_errors" INTEGER NOT NULL,
    "elapsed_ms" INTEGER NOT NULL,
    "gross_wpm" DOUBLE PRECISION NOT NULL,
    "net_wpm" DOUBLE PRECISION NOT NULL,
    "accuracy" DOUBLE PRECISION NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "typing_test_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."wpm_samples" (
    "id" UUID NOT NULL,
    "test_result_id" UUID NOT NULL,
    "second" INTEGER NOT NULL,
    "wpm" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "wpm_samples_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."bigram_timings" (
    "id" UUID NOT NULL,
    "guest_id" UUID NOT NULL,
    "test_result_id" UUID NOT NULL,
    "previous_key" TEXT NOT NULL,
    "current_key" TEXT NOT NULL,
    "interval_ms" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bigram_timings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "stages_course_id_order_key" ON "public"."stages"("course_id", "order");

-- CreateIndex
CREATE UNIQUE INDEX "lessons_stage_id_order_key" ON "public"."lessons"("stage_id", "order");

-- CreateIndex
CREATE INDEX "lesson_progress_guest_id_status_idx" ON "public"."lesson_progress"("guest_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "lesson_progress_guest_id_lesson_id_key" ON "public"."lesson_progress"("guest_id", "lesson_id");

-- CreateIndex
CREATE INDEX "typing_test_results_guest_id_created_at_idx" ON "public"."typing_test_results"("guest_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "typing_test_results_guest_id_client_result_id_key" ON "public"."typing_test_results"("guest_id", "client_result_id");

-- CreateIndex
CREATE UNIQUE INDEX "wpm_samples_test_result_id_second_key" ON "public"."wpm_samples"("test_result_id", "second");

-- CreateIndex
CREATE INDEX "bigram_timings_guest_id_previous_key_current_key_idx" ON "public"."bigram_timings"("guest_id", "previous_key", "current_key");

-- AddForeignKey
ALTER TABLE "public"."stages" ADD CONSTRAINT "stages_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."lessons" ADD CONSTRAINT "lessons_stage_id_fkey" FOREIGN KEY ("stage_id") REFERENCES "public"."stages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."lesson_progress" ADD CONSTRAINT "lesson_progress_guest_id_fkey" FOREIGN KEY ("guest_id") REFERENCES "public"."guests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."lesson_progress" ADD CONSTRAINT "lesson_progress_lesson_id_fkey" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."typing_test_results" ADD CONSTRAINT "typing_test_results_guest_id_fkey" FOREIGN KEY ("guest_id") REFERENCES "public"."guests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."typing_test_results" ADD CONSTRAINT "typing_test_results_lesson_id_fkey" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."wpm_samples" ADD CONSTRAINT "wpm_samples_test_result_id_fkey" FOREIGN KEY ("test_result_id") REFERENCES "public"."typing_test_results"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."bigram_timings" ADD CONSTRAINT "bigram_timings_guest_id_fkey" FOREIGN KEY ("guest_id") REFERENCES "public"."guests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."bigram_timings" ADD CONSTRAINT "bigram_timings_test_result_id_fkey" FOREIGN KEY ("test_result_id") REFERENCES "public"."typing_test_results"("id") ON DELETE CASCADE ON UPDATE CASCADE;
