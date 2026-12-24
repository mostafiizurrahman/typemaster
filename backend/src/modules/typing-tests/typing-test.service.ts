import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import { getLessonContent } from "../learning/lesson-content.js";
import { defaultTypingPrompt } from "./prompts.js";
import type { TypingTestSubmission } from "./typing-test.schema.js";

type TypedCharacter = { character: string; correct: boolean };

function calculateMetrics(correctKeystrokes: number, incorrectKeystrokes: number, uncorrectedErrors: number, elapsedMs: number) {
  const elapsedMinutes = elapsedMs > 0 ? elapsedMs / 60_000 : 0;
  const totalTypedCharacters = correctKeystrokes + incorrectKeystrokes;
  const grossWpm = elapsedMinutes > 0 ? totalTypedCharacters / (5 * elapsedMinutes) : 0;
  const netWpm = elapsedMinutes > 0 ? Math.max(0, grossWpm - uncorrectedErrors / elapsedMinutes) : 0;
  const accuracy = totalTypedCharacters > 0 ? (correctKeystrokes / totalTypedCharacters) * 100 : 0;
  return { grossWpm, netWpm, accuracy, totalTypedCharacters };
}

function evaluateEvents(input: TypingTestSubmission, target: string) {
  const targetCharacters = Array.from(target.normalize("NFC"));
  const typed: TypedCharacter[] = [];
  let correctKeystrokes = 0;
  let incorrectKeystrokes = 0;
  let previousCharacter: { character: string; elapsedMs: number } | null = null;
  const bigramTimings: Array<{ previousKey: string; currentKey: string; intervalMs: number }> = [];

  for (const event of input.inputEvents) {
    if (event.kind === "backspace") {
      if (typed.length === 0) throw new Error("A backspace event cannot remove an empty input.");
      typed.pop();
      continue;
    }
    if (typed.length >= targetCharacters.length) throw new Error("Input contains characters after the target is complete.");
    const correct = event.character.normalize("NFC") === targetCharacters[typed.length];
    typed.push({ character: event.character, correct });
    if (correct) correctKeystrokes += 1;
    else incorrectKeystrokes += 1;
    if (previousCharacter) {
      bigramTimings.push({
        previousKey: previousCharacter.character,
        currentKey: event.character,
        intervalMs: Math.max(0, event.elapsedMs - previousCharacter.elapsedMs),
      });
    }
    previousCharacter = { character: event.character, elapsedMs: event.elapsedMs };
  }

  if (input.endReason === "complete" && typed.length !== targetCharacters.length) {
    throw new Error("A completed session must reach the end of its target text.");
  }
  if (input.endReason === "timeout" && (input.mode !== "timed" || typed.length >= targetCharacters.length)) {
    throw new Error("Only an incomplete timed test can expire.");
  }

  const uncorrectedErrors = typed.filter((entry) => !entry.correct).length;
  const finalMetrics = calculateMetrics(correctKeystrokes, incorrectKeystrokes, uncorrectedErrors, input.elapsedMs);
  const samples: Array<{ second: number; wpm: number }> = [];
  const sampleCount = Math.floor(input.elapsedMs / 1_000);
  for (let second = 1; second <= sampleCount; second += 1) {
    const cutoff = second * 1_000;
    const snapshot: TypedCharacter[] = [];
    let sampleCorrect = 0;
    let sampleIncorrect = 0;
    for (const event of input.inputEvents) {
      if (event.elapsedMs > cutoff) break;
      if (event.kind === "backspace") snapshot.pop();
      else {
        if (snapshot.length >= targetCharacters.length) throw new Error("Input contains characters after the target is complete.");
        const correct = event.character.normalize("NFC") === targetCharacters[snapshot.length];
        snapshot.push({ character: event.character, correct });
        if (correct) sampleCorrect += 1;
        else sampleIncorrect += 1;
      }
    }
    const sampleErrors = snapshot.filter((entry) => !entry.correct).length;
    samples.push({ second, wpm: calculateMetrics(sampleCorrect, sampleIncorrect, sampleErrors, cutoff).netWpm });
  }

  return { ...finalMetrics, correctKeystrokes, incorrectKeystrokes, uncorrectedErrors, samples, bigramTimings };
}

async function resolveTarget(input: TypingTestSubmission) {
  if (input.mode === "timed") {
    if (input.promptId !== defaultTypingPrompt.id) return null;
    return defaultTypingPrompt.text;
  }
  if (!input.lessonId) return null;
  const content = await getLessonContent(input.lessonId);
  return content?.lesson.sections.Check.assessmentText ?? null;
}

export async function saveTypingTestResult(guestId: string, input: TypingTestSubmission) {
  const unique = { guestId_clientResultId: { guestId, clientResultId: input.clientResultId } };
  const existing = await prisma.typingTestResult.findUnique({ where: unique, include: { samples: true, bigramTimings: true } });
  if (existing) return { kind: "saved" as const, created: false, result: existing };

  const target = await resolveTarget(input);
  if (!target) return { kind: input.mode === "assessment" ? "lesson-not-found" as const : "prompt-not-found" as const };
  if (input.lessonId) {
    const progress = await prisma.lessonProgress.findUnique({ where: { guestId_lessonId: { guestId, lessonId: input.lessonId } } });
    if (!progress) return { kind: "lesson-not-started" as const };
  }

  let evaluated: ReturnType<typeof evaluateEvents>;
  try {
    evaluated = evaluateEvents(input, target);
  } catch (error) {
    return { kind: "invalid-input" as const, message: error instanceof Error ? error.message : "Invalid typing input." };
  }

  try {
    const result = await prisma.typingTestResult.create({
      data: {
        guestId,
        lessonId: input.lessonId,
        clientResultId: input.clientResultId,
        mode: input.mode === "assessment" ? "ASSESSMENT" : "TIMED",
        targetLength: Array.from(target).length,
        totalTypedCharacters: evaluated.totalTypedCharacters,
        correctKeystrokes: evaluated.correctKeystrokes,
        incorrectKeystrokes: evaluated.incorrectKeystrokes,
        uncorrectedErrors: evaluated.uncorrectedErrors,
        elapsedMs: input.elapsedMs,
        grossWpm: evaluated.grossWpm,
        netWpm: evaluated.netWpm,
        accuracy: evaluated.accuracy,
        samples: { create: evaluated.samples },
        bigramTimings: { create: evaluated.bigramTimings.map((timing) => ({ ...timing, guestId })) },
      },
      include: { samples: { orderBy: { second: "asc" } }, bigramTimings: true },
    });
    return { kind: "saved" as const, created: true, result };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const duplicate = await prisma.typingTestResult.findUnique({ where: unique, include: { samples: true, bigramTimings: true } });
      if (duplicate) return { kind: "saved" as const, created: false, result: duplicate };
    }
    throw error;
  }
}

export async function getTypingTestResult(guestId: string, resultId: string) {
  return prisma.typingTestResult.findFirst({
    where: { guestId, id: resultId },
    include: { samples: { orderBy: { second: "asc" } }, bigramTimings: true },
  });
}
