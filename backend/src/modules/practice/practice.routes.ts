import { Router } from "express";
import { z } from "zod";
import { requireGuest } from "../guest/guest.middleware.js";
import { createPracticeSession, getPracticeRecommendations, getPracticeSessions } from "./practice.service.js";

export const practiceRouter = Router();
practiceRouter.use(requireGuest);

practiceRouter.get("/recommendations", async (_req, res) => {
  res.json({ data: await getPracticeRecommendations(res.locals.guest.id) });
});

practiceRouter.get("/sessions", async (req, res, next) => {
  const query = z.object({ limit: z.coerce.number().int().min(1).max(100).default(25) }).strict().safeParse(req.query);
  if (!query.success) {
    next(query.error);
    return;
  }
  res.json({ data: await getPracticeSessions(res.locals.guest.id, query.data.limit) });
});

practiceRouter.post("/sessions", async (req, res, next) => {
  const body = z.object({
    stage: z.enum(["KEYS", "COMBINATIONS", "WORDS", "SENTENCES", "ASSESSMENT", "CUSTOM"]),
    customText: z.string().max(2_000).optional(),
  }).strict().superRefine((value, context) => {
    if (value.stage !== "CUSTOM" && value.customText !== undefined) {
      context.addIssue({ code: "custom", path: ["customText"], message: "Custom text is only accepted for custom practice." });
    }
  }).safeParse(req.body);
  if (!body.success) {
    next(body.error);
    return;
  }
  const result = await createPracticeSession(res.locals.guest.id, body.data.stage, body.data.customText);
  if (result.kind === "locked") {
    res.status(409).json({ error: { code: "PRACTICE_STAGE_LOCKED", message: "Complete earlier practice stages before starting this drill." } });
    return;
  }
  if (result.kind === "invalid-text") {
    res.status(400).json({ error: { code: "INVALID_CUSTOM_TEXT", message: "Custom practice text must contain 10 to 2,000 characters." } });
    return;
  }
  res.status(201).json({ data: result.session });
});
