import { Router } from "express";
import { z } from "zod";
import { requireGuest } from "../guest/guest.middleware.js";
import { getTypingAnalysis, getTypingTestHistory, getTypingTestResult, saveTypingTestResult } from "./typing-test.service.js";
import { typingTestSubmissionSchema } from "./typing-test.schema.js";
import { promptResponse } from "./prompts.js";

const promptQuerySchema = z.object({
  type: z.enum(["QUOTE", "PARAGRAPH", "NUMBERS", "PUNCTUATION", "MIXED", "WORD_COUNT"]).optional(),
  wordCount: z.coerce.number().int().optional(),
}).strict();

export const typingTestRouter = Router();
typingTestRouter.use(requireGuest);

typingTestRouter.get("/prompt", (req, res, next) => {
  const parsed = promptQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    next(parsed.error);
    return;
  }
  const type = parsed.data.type ?? "PARAGRAPH";
  const prompt = promptResponse(type, parsed.data.wordCount);
  if (!prompt) {
    res.status(400).json({ error: { code: "INVALID_PROMPT_TYPE", message: "Choose a supported prompt type and word count." } });
    return;
  }
  res.json({ data: prompt });
});

typingTestRouter.get("/history", async (req, res, next) => {
  const query = z.object({ limit: z.coerce.number().int().min(1).max(100).default(25), cursor: z.string().uuid().optional() }).strict().safeParse(req.query);
  if (!query.success) {
    next(query.error);
    return;
  }
  res.json({ data: await getTypingTestHistory(res.locals.guest.id, query.data.limit, query.data.cursor) });
});

typingTestRouter.get("/analysis", async (_req, res) => {
  res.json({ data: await getTypingAnalysis(res.locals.guest.id) });
});

typingTestRouter.post("/", async (req, res, next) => {
  const parsed = typingTestSubmissionSchema.safeParse(req.body);
  if (!parsed.success) {
    next(parsed.error);
    return;
  }
  const result = await saveTypingTestResult(res.locals.guest.id, parsed.data);
  if (result.kind !== "saved") {
    const responses = {
      "lesson-not-started": { status: 409, code: "LESSON_NOT_STARTED", message: "Start the lesson before submitting its assessment." },
      "lesson-not-found": { status: 404, code: "LESSON_NOT_FOUND", message: "The lesson was not found." },
      "prompt-not-found": { status: 404, code: "TYPING_PROMPT_NOT_FOUND", message: "The typing prompt was not found." },
      "practice-session-not-found": { status: 404, code: "PRACTICE_SESSION_NOT_FOUND", message: "The practice session is missing, completed, or has different text." },
      "invalid-input": { status: 400, code: "INVALID_TYPING_INPUT", message: result.message },
    } as const;
    const response = responses[result.kind];
    res.status(response.status).json({ error: { code: response.code, message: response.message } });
    return;
  }
  res.status(result.created ? 201 : 200).json({ data: result.result });
});

typingTestRouter.get("/:resultId", async (req, res) => {
  const params = z.object({ resultId: z.string().uuid() }).safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "A valid result ID is required." } });
    return;
  }
  const result = await getTypingTestResult(res.locals.guest.id, params.data.resultId);
  if (!result) {
    res.status(404).json({ error: { code: "TYPING_RESULT_NOT_FOUND", message: "The typing result was not found." } });
    return;
  }
  res.json({ data: result });
});
