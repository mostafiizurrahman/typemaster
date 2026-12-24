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

export const typingTestSubmissionSchema = z.object({
  clientResultId: z.string().uuid(),
  mode: z.enum(["timed", "assessment"]),
  promptId: z.string().min(1).optional(),
  lessonId: z.string().min(1).optional(),
  durationSeconds: z.union([z.literal(15), z.literal(30), z.literal(60), z.literal(120)]).optional(),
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
    if (!value.promptId || value.lessonId) context.addIssue({ code: "custom", path: ["promptId"], message: "Timed tests require a prompt ID and cannot be attached to a lesson." });
    if (!value.durationSeconds) context.addIssue({ code: "custom", path: ["durationSeconds"], message: "Timed tests require a supported duration." });
    if (value.endReason === "timeout" && value.durationSeconds && value.elapsedMs !== value.durationSeconds * 1_000) {
      context.addIssue({ code: "custom", path: ["elapsedMs"], message: "Expired timed tests must end at their configured duration." });
    }
  } else if (!value.lessonId || value.promptId || value.durationSeconds || value.endReason !== "complete") {
    context.addIssue({ code: "custom", path: ["lessonId"], message: "Lesson assessments require a lesson ID and finish when the passage is complete." });
  }
});

export type TypingTestSubmission = z.infer<typeof typingTestSubmissionSchema>;
