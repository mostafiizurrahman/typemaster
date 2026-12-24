import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { z } from "zod";

const lessonSchema = z.object({
  id: z.string().min(1),
  stageId: z.string().min(1),
  order: z.number().int().positive(),
  title: z.string().min(1),
  description: z.string().min(1),
  learningObjectives: z.array(z.string().min(1)).min(1),
  instructions: z.string().min(1),
  targetKeys: z.array(z.string().min(1)),
  recommendedFingers: z.array(z.string().min(1)).min(1),
  completionCriteria: z.object({
    minimumAccuracy: z.number().min(0).max(100),
    minimumNetWpm: z.number().min(0),
    minimumCorrectCharacters: z.number().int().positive(),
  }).strict(),
  estimatedMinutes: z.number().int().positive(),
  sections: z.object({
    Learn: z.object({ instructions: z.string().min(1), objectives: z.array(z.string().min(1)).min(1) }).strict(),
    Practice: z.object({ instructions: z.string().min(1), text: z.string().min(1) }).strict(),
    Check: z.object({ instructions: z.string().min(1), assessmentText: z.string().min(1) }).strict(),
  }).strict(),
}).strict();

const stageContentSchema = z.object({
  course: z.object({ id: z.string().min(1), title: z.string().min(1), description: z.string().min(1) }).strict(),
  stage: z.object({ id: z.string().min(1), order: z.number().int().positive(), title: z.string().min(1), description: z.string().min(1) }).strict(),
  lessons: z.array(lessonSchema).length(10),
}).strict();

export type LessonContent = z.infer<typeof lessonSchema>;
export type StageContentFile = z.infer<typeof stageContentSchema>;

const contentDirectory = resolve(process.cwd(), "content", "lessons");

export async function loadStageContentFiles(): Promise<StageContentFile[]> {
  const filenames = (await readdir(contentDirectory)).filter((filename) => /^stage-\d{2}\.json$/.test(filename)).sort();
  const files = await Promise.all(filenames.map(async (filename) => {
    const raw: unknown = JSON.parse(await readFile(resolve(contentDirectory, filename), "utf8"));
    return stageContentSchema.parse(raw);
  }));
  if (files.length !== 8) throw new Error(`Expected eight stage lesson files; found ${files.length}.`);

  const lessonIds = files.flatMap((file) => file.lessons.map((lesson) => lesson.id));
  if (new Set(lessonIds).size !== lessonIds.length) throw new Error("Lesson IDs must be unique across the curriculum.");
  return files;
}

export async function getLessonContent(lessonId: string) {
  const files = await loadStageContentFiles();
  for (const file of files) {
    const lesson = file.lessons.find((item) => item.id === lessonId);
    if (lesson) return { course: file.course, stage: file.stage, lesson };
  }
  return null;
}
