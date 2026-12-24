import { LessonProgressStatus } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import { getLessonContent } from "./lesson-content.js";

export async function getCoursesForGuest(guestId: string) {
  const courses = await prisma.course.findMany({
    orderBy: { title: "asc" },
    include: {
      stages: {
        orderBy: { order: "asc" },
        include: { lessons: { orderBy: { order: "asc" }, include: { progress: { where: { guestId } } } } },
      },
    },
  });

  return courses.map((course) => {
    let previousLessonCompleted = true;
    const stages = course.stages.map((stage) => {
      const lessons = stage.lessons.map((lesson) => {
        const progress = lesson.progress[0] ?? null;
        const view = {
          id: lesson.id,
          order: lesson.order,
          title: lesson.title,
          description: lesson.description,
          estimatedMinutes: lesson.estimatedMinutes,
          unlocked: previousLessonCompleted,
          status: progress?.status ?? "LOCKED",
          attempts: progress?.attempts ?? 0,
          bestAccuracy: progress?.bestAccuracy ?? null,
          bestNetWpm: progress?.bestNetWpm ?? null,
          completedAt: progress?.completedAt?.toISOString() ?? null,
        };
        previousLessonCompleted = progress?.status === LessonProgressStatus.COMPLETED;
        return view;
      });
      return {
        id: stage.id,
        order: stage.order,
        title: stage.title,
        description: stage.description,
        unlocked: lessons.some((lesson) => lesson.unlocked),
        completed: lessons.length > 0 && lessons.every((lesson) => lesson.status === LessonProgressStatus.COMPLETED),
        completedLessons: lessons.filter((lesson) => lesson.status === LessonProgressStatus.COMPLETED).length,
        totalLessons: lessons.length,
        lessons,
      };
    });
    return { id: course.id, title: course.title, description: course.description, stages };
  });
}

export async function getLessonForGuest(guestId: string, lessonId: string) {
  const courses = await getCoursesForGuest(guestId);
  for (const course of courses) {
    for (const stage of course.stages) {
      const lessonView = stage.lessons.find((lesson) => lesson.id === lessonId);
      if (!lessonView) continue;
      const content = await getLessonContent(lessonId);
      if (!content) return null;
      const databaseLesson = await prisma.lesson.findUnique({ where: { id: lessonId } });
      if (!databaseLesson) return null;
      return {
        course: { id: course.id, title: course.title },
        stage: { id: stage.id, title: stage.title, order: stage.order },
        ...content.lesson,
        unlocked: lessonView.unlocked,
        progress: {
          status: lessonView.status,
          attempts: lessonView.attempts,
          bestAccuracy: lessonView.bestAccuracy,
          bestNetWpm: lessonView.bestNetWpm,
          completedAt: lessonView.completedAt,
        },
        completionCriteria: {
          minimumAccuracy: databaseLesson.minimumAccuracy,
          minimumNetWpm: databaseLesson.minimumNetWpm,
          minimumCorrectCharacters: databaseLesson.minimumCorrectChars,
        },
      };
    }
  }
  return null;
}

export async function startLessonForGuest(guestId: string, lessonId: string) {
  const lesson = await getLessonForGuest(guestId, lessonId);
  if (!lesson) return { kind: "not-found" as const };
  if (!lesson.unlocked) return { kind: "locked" as const };
  const existing = await prisma.lessonProgress.findUnique({ where: { guestId_lessonId: { guestId, lessonId } } });
  if (existing?.status === LessonProgressStatus.COMPLETED) return { kind: "started" as const, progress: existing };

  const progress = await prisma.lessonProgress.upsert({
    where: { guestId_lessonId: { guestId, lessonId } },
    create: { guestId, lessonId },
    update: { startedAt: new Date() },
  });
  return { kind: "started" as const, progress };
}

export async function completeLessonForGuest(guestId: string, lessonId: string, typingTestResultId: string) {
  const lesson = await prisma.lesson.findUnique({ where: { id: lessonId } });
  if (!lesson) return { kind: "not-found" as const };

  const view = await getLessonForGuest(guestId, lessonId);
  if (!view) return { kind: "not-found" as const };
  if (!view.unlocked) return { kind: "locked" as const };
  const progress = await prisma.lessonProgress.findUnique({ where: { guestId_lessonId: { guestId, lessonId } } });
  if (!progress) return { kind: "not-started" as const };

  const result = await prisma.typingTestResult.findFirst({
    where: { id: typingTestResultId, guestId, lessonId, mode: "ASSESSMENT" },
  });
  if (!result) return { kind: "result-not-found" as const };

  const passed = result.accuracy >= lesson.minimumAccuracy
    && result.netWpm >= lesson.minimumNetWpm
    && result.correctKeystrokes >= lesson.minimumCorrectChars;
  const completedAt = passed ? progress.completedAt ?? new Date() : progress.completedAt;
  const updated = await prisma.lessonProgress.update({
    where: { id: progress.id },
    data: {
      status: passed ? LessonProgressStatus.COMPLETED : progress.status,
      attempts: { increment: 1 },
      bestAccuracy: Math.max(progress.bestAccuracy, result.accuracy),
      bestNetWpm: Math.max(progress.bestNetWpm, result.netWpm),
      completedAt,
    },
  });

  return {
    kind: "completed" as const,
    passed,
    criteria: {
      minimumAccuracy: lesson.minimumAccuracy,
      minimumNetWpm: lesson.minimumNetWpm,
      minimumCorrectCharacters: lesson.minimumCorrectChars,
    },
    result: {
      accuracy: result.accuracy,
      netWpm: result.netWpm,
      correctKeystrokes: result.correctKeystrokes,
    },
    progress: {
      status: updated.status,
      attempts: updated.attempts,
      bestAccuracy: updated.bestAccuracy,
      bestNetWpm: updated.bestNetWpm,
      completedAt: updated.completedAt?.toISOString() ?? null,
    },
  };
}
