import { Router } from "express";
import { z } from "zod";
import { requireGuest } from "../guest/guest.middleware.js";
import { completeLessonForGuest, getCoursesForGuest, getLessonForGuest, startLessonForGuest } from "./learning.service.js";

export const learningRouter = Router();
learningRouter.use(requireGuest);

learningRouter.get("/courses", async (_req, res) => {
  const courses = await getCoursesForGuest(res.locals.guest.id);
  res.json({ data: courses });
});

learningRouter.get("/courses/:courseId/stages", async (req, res) => {
  const courses = await getCoursesForGuest(res.locals.guest.id);
  const course = courses.find((item) => item.id === req.params.courseId);
  if (!course) {
    res.status(404).json({ error: { code: "COURSE_NOT_FOUND", message: "The course was not found." } });
    return;
  }
  res.json({ data: course.stages.map(({ lessons: _lessons, ...stage }) => stage) });
});

learningRouter.get("/stages/:stageId/lessons", async (req, res) => {
  const courses = await getCoursesForGuest(res.locals.guest.id);
  const stage = courses.flatMap((course) => course.stages).find((item) => item.id === req.params.stageId);
  if (!stage) {
    res.status(404).json({ error: { code: "STAGE_NOT_FOUND", message: "The stage was not found." } });
    return;
  }
  res.json({ data: stage.lessons });
});

learningRouter.get("/lessons/:lessonId", async (req, res) => {
  const lesson = await getLessonForGuest(res.locals.guest.id, req.params.lessonId);
  if (!lesson) {
    res.status(404).json({ error: { code: "LESSON_NOT_FOUND", message: "The lesson was not found." } });
    return;
  }
  res.json({ data: lesson });
});

learningRouter.post("/lessons/:lessonId/start", async (req, res) => {
  const result = await startLessonForGuest(res.locals.guest.id, req.params.lessonId);
  if (result.kind === "not-found") {
    res.status(404).json({ error: { code: "LESSON_NOT_FOUND", message: "The lesson was not found." } });
    return;
  }
  if (result.kind === "locked") {
    res.status(403).json({ error: { code: "LESSON_LOCKED", message: "Complete the previous lesson to unlock this lesson." } });
    return;
  }
  res.json({ data: { lessonId: req.params.lessonId, status: result.progress.status, startedAt: result.progress.startedAt.toISOString() } });
});

learningRouter.post("/lessons/:lessonId/complete", async (req, res, next) => {
  const body = z.object({ typingTestResultId: z.string().uuid() }).strict().safeParse(req.body);
  if (!body.success) {
    next(body.error);
    return;
  }
  const result = await completeLessonForGuest(res.locals.guest.id, req.params.lessonId, body.data.typingTestResultId);
  if (result.kind === "not-found" || result.kind === "result-not-found") {
    res.status(404).json({ error: { code: result.kind === "not-found" ? "LESSON_NOT_FOUND" : "ASSESSMENT_RESULT_NOT_FOUND", message: result.kind === "not-found" ? "The lesson was not found." : "A saved assessment result for this lesson is required." } });
    return;
  }
  if (result.kind === "locked") {
    res.status(403).json({ error: { code: "LESSON_LOCKED", message: "Complete the previous lesson to unlock this lesson." } });
    return;
  }
  if (result.kind === "not-started") {
    res.status(409).json({ error: { code: "LESSON_NOT_STARTED", message: "Start the lesson before submitting its assessment." } });
    return;
  }
  res.json({ data: result });
});
