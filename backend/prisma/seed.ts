import { PrismaClient } from "@prisma/client";
import { loadStageContentFiles } from "../src/modules/learning/lesson-content.js";

const prisma = new PrismaClient();

async function main() {
  const files = await loadStageContentFiles();
  const course = files[0]!.course;
  await prisma.course.upsert({
    where: { id: course.id },
    create: course,
    update: { title: course.title, description: course.description },
  });

  for (const file of files) {
    await prisma.stage.upsert({
      where: { id: file.stage.id },
      create: { ...file.stage, courseId: course.id },
      update: { order: file.stage.order, title: file.stage.title, description: file.stage.description, courseId: course.id },
    });
    for (const lesson of file.lessons) {
      const data = {
        stageId: lesson.stageId,
        order: lesson.order,
        title: lesson.title,
        description: lesson.description,
        minimumAccuracy: lesson.completionCriteria.minimumAccuracy,
        minimumNetWpm: lesson.completionCriteria.minimumNetWpm,
        minimumCorrectChars: lesson.completionCriteria.minimumCorrectCharacters,
        estimatedMinutes: lesson.estimatedMinutes,
      };
      await prisma.lesson.upsert({ where: { id: lesson.id }, create: { id: lesson.id, ...data }, update: data });
    }
  }
  console.log(`Seeded ${files.length} stages and ${files.reduce((count, file) => count + file.lessons.length, 0)} lessons.`);
}

main().catch((error) => {
  console.error("Learning academy seed failed.", error);
  process.exitCode = 1;
}).finally(async () => prisma.$disconnect());
