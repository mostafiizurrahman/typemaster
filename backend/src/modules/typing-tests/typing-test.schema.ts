import { z } from "zod";

const characterEvent = z.object({
  kind: z.literal("character"),
  character: z.string().min(1).max(4).refine((character) => Array.from(character).length === 1),
  elapsedMs: z.number().int().min(0).max(7_200_000),
}).strict();

const backspaceEvent = z.object({
  kind: z.literal("backspace"),
  elapsedMs: z.number().int().min(0).max(7_200_000),
}).strict();

const testTypeSchema = z.enum(["QUOTE", "PARAGRAPH", "CUSTOM", "NUMBERS", "PUNCTUATION", "MIXED", "WORD_COUNT", "ASSESSMENT", "PRACTICE"]);

export const typingTestSubmissionSchema = z.object({
  clientResultId: z.string().uuid(),
  mode: z.enum(["timed", "word-count", "assessment", "practice"]),
  testType: testTypeSchema.optional(),
  promptId: z.string().min(1).optional(),
  lessonId: z.string().min(1).optional(),
  practiceSessionId: z.string().uuid().optional(),
  durationSeconds: z.union([z.literal(15), z.literal(30), z.literal(60), z.literal(120)]).optional(),
  wordCount: z.union([z.literal(10), z.literal(25), z.literal(50), z.literal(100)]).optional(),
  customText: z.string().min(1).max(2_000).optional(),
  targetText: z.string().min(1).max(2_000).optional(),
  endReason: z.enum(["complete", "timeout"]),
  elapsedMs: z.number().int().min(0).max(7_200_000),
  inputEvents: z.array(z.discriminatedUnion("kind", [characterEvent, backspaceEvent])).max(100_000),
}).strict().superRefine((value, context) => {
  let previousElapsedMs = 0;
  for (let index = 0; index < value.inputEvents.length; index += 1) {
    const event = value.inputEvents[index]!;
    if (event.elapsedMs < previousElapsedMs) {
      context.addIssue({ code: "custom", path: ["inputEvents", index, "elapsedMs"], message: "Input event times must be monotonic." });
    }
    if (event.elapsedMs > value.elapsedMs) {
      context.addIssue({ code: "custom", path: ["inputEvents", index, "elapsedMs"], message: "Input events cannot occur after the session ended." });
    }
    previousElapsedMs = event.elapsedMs;
  }

  if (value.mode === "timed") {
    const type = value.testType ?? "PARAGRAPH";
    if (!value.durationSeconds || value.lessonId || value.practiceSessionId || value.wordCount || value.targetText) {
      context.addIssue({ code: "custom", path: ["durationSeconds"], message: "Timed tests require a supported duration and cannot be attached to a lesson or practice session." });
    }
    if (type === "WORD_COUNT" || type === "ASSESSMENT" || type === "PRACTICE") {
      context.addIssue({ code: "custom", path: ["testType"], message: "Timed tests require a supported prompt type." });
    }
    if (type === "CUSTOM" ? (!value.customText || Boolean(value.promptId)) : (!value.promptId || Boolean(value.customText))) {
      context.addIssue({ code: "custom", path: ["customText"], message: "Custom timed tests require text; other prompts do not accept custom text." });
    }
    if (value.endReason === "timeout" && value.durationSeconds && value.elapsedMs !== value.durationSeconds * 1_000) {
      context.addIssue({ code: "custom", path: ["elapsedMs"], message: "Expired timed tests must end at their configured duration." });
    }
  } else if (value.mode === "word-count") {
    if ((value.testType && value.testType !== "WORD_COUNT") || !value.wordCount || !value.promptId || value.durationSeconds || value.lessonId || value.practiceSessionId || value.customText || value.targetText || value.endReason !== "complete") {
      context.addIssue({ code: "custom", path: ["wordCount"], message: "Word-count tests require a supported word count and finish when the passage is complete." });
    }
  } else if (value.mode === "assessment") {
    if (!value.lessonId || value.promptId || value.practiceSessionId || value.durationSeconds || value.wordCount || value.customText || value.targetText || (value.testType && value.testType !== "ASSESSMENT") || value.endReason !== "complete") {
      context.addIssue({ code: "custom", path: ["lessonId"], message: "Lesson assessments require a lesson ID and finish when the passage is complete." });
    }
  } else if (!value.practiceSessionId || !value.targetText || value.promptId || value.lessonId || value.durationSeconds || value.wordCount || value.customText || (value.testType && value.testType !== "PRACTICE") || value.endReason !== "complete") {
    context.addIssue({ code: "custom", path: ["practiceSessionId"], message: "Practice submissions require a session and its target text, and finish when the passage is complete." });
  }
});

export type TypingTestSubmission = z.infer<typeof typingTestSubmissionSchema>;
