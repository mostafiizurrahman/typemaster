import { createHash } from "node:crypto";
import { Prisma, type TypingTestMode, type TypingTestType } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import { getLessonContent } from "../learning/lesson-content.js";
import { getPrompt } from "./prompts.js";
import type { TypingTestSubmission } from "./typing-test.schema.js";

type TypedCharacter = { character: string; expectedKey: string; correct: boolean };
type KeyPerformanceValue = { key: string; correctCount: number; incorrectCount: number };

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
  let previousCharacter: { character: string; elapsedMs: number; correct: boolean } | null = null;
  const bigramTimings: Array<{ previousKey: string; currentKey: string; intervalMs: number; isCorrect: boolean }> = [];
  const keyCounts = new Map<string, { correctCount: number; incorrectCount: number }>();

  for (const event of input.inputEvents) {
    if (event.kind === "backspace") {
      if (typed.length === 0) throw new Error("A backspace event cannot remove an empty input.");
      typed.pop();
      continue;
    }
    if (typed.length >= targetCharacters.length) throw new Error("Input contains characters after the target is complete.");
    const expectedKey = targetCharacters[typed.length]!;
    const correct = event.character.normalize("NFC") === expectedKey;
    typed.push({ character: event.character, expectedKey, correct });
    if (correct) correctKeystrokes += 1;
    else incorrectKeystrokes += 1;

    const keyCountsForCharacter = keyCounts.get(expectedKey) ?? { correctCount: 0, incorrectCount: 0 };
    if (correct) keyCountsForCharacter.correctCount += 1;
    else keyCountsForCharacter.incorrectCount += 1;
    keyCounts.set(expectedKey, keyCountsForCharacter);

    if (previousCharacter) {
      bigramTimings.push({
        previousKey: previousCharacter.character,
        currentKey: event.character,
        intervalMs: Math.max(0, event.elapsedMs - previousCharacter.elapsedMs),
        isCorrect: previousCharacter.correct && correct,
      });
    }
    previousCharacter = { character: event.character, elapsedMs: event.elapsedMs, correct };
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
        const expectedKey = targetCharacters[snapshot.length]!;
        const correct = event.character.normalize("NFC") === expectedKey;
        snapshot.push({ character: event.character, expectedKey, correct });
        if (correct) sampleCorrect += 1;
        else sampleIncorrect += 1;
      }
    }
    const sampleErrors = snapshot.filter((entry) => !entry.correct).length;
    samples.push({ second, wpm: calculateMetrics(sampleCorrect, sampleIncorrect, sampleErrors, cutoff).netWpm });
  }

  const keyPerformance: KeyPerformanceValue[] = [...keyCounts.entries()].map(([key, counts]) => ({ key, ...counts }));
  return { ...finalMetrics, correctKeystrokes, incorrectKeystrokes, uncorrectedErrors, samples, bigramTimings, keyPerformance };
}

async function resolveTarget(guestId: string, input: TypingTestSubmission) {
  if (input.mode === "timed") {
    const type = (input.testType ?? "PARAGRAPH") as TypingTestType;
    if (type === "CUSTOM") return input.customText?.normalize("NFC") ?? null;
    if (!input.promptId) return null;
    const prompt = getPrompt(type, input.wordCount);
    return prompt?.id === input.promptId ? prompt.text : null;
  }
  if (input.mode === "word-count") {
    const prompt = input.wordCount ? getPrompt("WORD_COUNT", input.wordCount) : null;
    return prompt && (!input.promptId || input.promptId === prompt.id) ? prompt.text : null;
  }
  if (input.mode === "assessment") {
    if (!input.lessonId) return null;
    const content = await getLessonContent(input.lessonId);
    return content?.lesson.sections.Check.assessmentText ?? null;
  }
  if (!input.practiceSessionId || !input.targetText) return null;
  const session = await prisma.practiceSession.findFirst({ where: { id: input.practiceSessionId, guestId, completedAt: null } });
  if (!session) return null;
  const target = input.targetText.normalize("NFC");
  if (Array.from(target).length !== session.targetLength) return null;
  const digest = createHash("sha256").update(target).digest("hex");
  return digest === session.targetHash ? target : null;
}

function modeAndType(input: TypingTestSubmission): { mode: TypingTestMode; testType: TypingTestType } {
  if (input.mode === "timed") return { mode: "TIMED", testType: (input.testType ?? "PARAGRAPH") as TypingTestType };
  if (input.mode === "word-count") return { mode: "WORD_COUNT", testType: "WORD_COUNT" };
  if (input.mode === "assessment") return { mode: "ASSESSMENT", testType: "ASSESSMENT" };
  return { mode: "PRACTICE", testType: "PRACTICE" };
}

export async function saveTypingTestResult(guestId: string, input: TypingTestSubmission) {
  const unique = { guestId_clientResultId: { guestId, clientResultId: input.clientResultId } };
  const existing = await prisma.typingTestResult.findUnique({ where: unique, include: { samples: true, bigramTimings: true, keyPerformance: true } });
  if (existing) return { kind: "saved" as const, created: false, result: existing };

  const target = await resolveTarget(guestId, input);
  if (!target) {
    if (input.mode === "assessment") return { kind: "lesson-not-found" as const };
    if (input.mode === "practice") return { kind: "practice-session-not-found" as const };
    return { kind: "prompt-not-found" as const };
  }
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

  const { mode, testType } = modeAndType(input);
  const resultData = {
    guestId,
    lessonId: input.lessonId,
    practiceSessionId: input.practiceSessionId,
    clientResultId: input.clientResultId,
    mode,
    testType,
    wordCount: input.wordCount,
    targetLength: Array.from(target).length,
    durationSeconds: input.durationSeconds,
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
    keyPerformance: { create: evaluated.keyPerformance.map((stats) => ({ ...stats, guestId })) },
  };

  try {
    const result = await prisma.$transaction(async (transaction) => {
      const created = await transaction.typingTestResult.create({
        data: resultData,
        include: { samples: { orderBy: { second: "asc" } }, bigramTimings: true, keyPerformance: true },
      });
      if (input.practiceSessionId) {
        await transaction.practiceSession.update({ where: { id: input.practiceSessionId }, data: { completedAt: new Date() } });
      }
      return created;
    });
    return { kind: "saved" as const, created: true, result };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const duplicate = await prisma.typingTestResult.findUnique({ where: unique, include: { samples: true, bigramTimings: true, keyPerformance: true } });
      if (duplicate) return { kind: "saved" as const, created: false, result: duplicate };
    }
    throw error;
  }
}

export async function getTypingTestHistory(guestId: string, limit: number, cursor?: string) {
  const results = await prisma.typingTestResult.findMany({
    where: { guestId, mode: { in: ["TIMED", "WORD_COUNT"] } },
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      mode: true,
      testType: true,
      wordCount: true,
      durationSeconds: true,
      targetLength: true,
      totalTypedCharacters: true,
      correctKeystrokes: true,
      incorrectKeystrokes: true,
      uncorrectedErrors: true,
      elapsedMs: true,
      grossWpm: true,
      netWpm: true,
      accuracy: true,
      createdAt: true,
      _count: { select: { samples: true, bigramTimings: true } },
    },
  });
  const hasMore = results.length > limit;
  const items = hasMore ? results.slice(0, limit) : results;
  return { items, nextCursor: hasMore ? items.at(-1)?.id ?? null : null };
}

export async function getTypingTestResult(guestId: string, resultId: string) {
  const result = await prisma.typingTestResult.findFirst({
    where: { guestId, id: resultId },
    include: {
      samples: { orderBy: { second: "asc" } },
      bigramTimings: true,
      keyPerformance: { orderBy: { incorrectCount: "desc" } },
    },
  });
  if (!result) return null;
  const previousBest = await prisma.typingTestResult.findFirst({
    where: {
      guestId,
      mode: result.mode,
      testType: result.testType,
      durationSeconds: result.durationSeconds,
      wordCount: result.wordCount,
      id: { not: result.id },
    },
    orderBy: [{ netWpm: "desc" }, { createdAt: "desc" }],
    select: { id: true, netWpm: true, accuracy: true, grossWpm: true },
  });
  return {
    ...result,
    personalBest: {
      previous: previousBest,
      isNewBest: !previousBest || result.netWpm >= previousBest.netWpm,
      netWpmDifference: previousBest ? result.netWpm - previousBest.netWpm : null,
    },
  };
}

export async function getTypingAnalysis(guestId: string) {
  const [keyGroups, bigramGroups, resultCount] = await Promise.all([
    prisma.keyPerformance.groupBy({
      by: ["key"],
      where: { guestId },
      _sum: { correctCount: true, incorrectCount: true },
    }),
    prisma.bigramTiming.groupBy({
      by: ["previousKey", "currentKey", "isCorrect"],
      where: { guestId },
      _count: { _all: true },
      _avg: { intervalMs: true },
    }),
    prisma.typingTestResult.count({ where: { guestId } }),
  ]);

  const weakKeys = keyGroups.map((group) => {
    const correctCount = group._sum.correctCount ?? 0;
    const incorrectCount = group._sum.incorrectCount ?? 0;
    const attempts = correctCount + incorrectCount;
    return { key: group.key, correctCount, incorrectCount, attempts, accuracy: attempts ? (correctCount / attempts) * 100 : 0 };
  }).filter((item) => item.incorrectCount > 0)
    .sort((a, b) => b.incorrectCount - a.incorrectCount || a.accuracy - b.accuracy)
    .slice(0, 12);

  const pairMap = new Map<string, { previousKey: string; currentKey: string; count: number; knownCount: number; correctCount: number; incorrectCount: number; weightedInterval: number }>();
  for (const group of bigramGroups) {
    const key = `${group.previousKey}\u0000${group.currentKey}`;
    const pair = pairMap.get(key) ?? { previousKey: group.previousKey, currentKey: group.currentKey, count: 0, knownCount: 0, correctCount: 0, incorrectCount: 0, weightedInterval: 0 };
    const count = group._count._all;
    pair.count += count;
    if (group.isCorrect !== null) {
      pair.knownCount += count;
      if (group.isCorrect) pair.correctCount += count;
      else pair.incorrectCount += count;
    }
    pair.weightedInterval += (group._avg.intervalMs ?? 0) * count;
    pairMap.set(key, pair);
  }
  const allBigrams = [...pairMap.values()].map((pair) => ({
    previousKey: pair.previousKey,
    currentKey: pair.currentKey,
    count: pair.count,
    knownCount: pair.knownCount,
    averageIntervalMs: pair.count ? pair.weightedInterval / pair.count : 0,
    accuracy: pair.knownCount ? (pair.correctCount / pair.knownCount) * 100 : 0,
    incorrectCount: pair.incorrectCount,
  }));
  const slowBigrams = allBigrams.filter((pair) => pair.averageIntervalMs >= 250).sort((a, b) => b.averageIntervalMs - a.averageIntervalMs).slice(0, 10);
  const lowAccuracyBigrams = allBigrams.filter((pair) => pair.knownCount >= 2 && pair.accuracy < 90).sort((a, b) => a.accuracy - b.accuracy || b.knownCount - a.knownCount).slice(0, 10);
  const repeatedErrors = weakKeys.filter((item) => item.incorrectCount >= 2).slice(0, 8);
  const punctuationKeys = weakKeys.filter((item) => /^[^a-z0-9\s]$/iu.test(item.key));
  const numberKeys = weakKeys.filter((item) => /^\d$/u.test(item.key));

  return {
    resultCount,
    weakKeys,
    repeatedErrors,
    slowBigrams,
    lowAccuracyBigrams,
    weakPunctuation: punctuationKeys,
    weakNumbers: numberKeys,
  };
}
