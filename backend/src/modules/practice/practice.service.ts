import { createHash } from "node:crypto";
import type { PracticeStage } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import { getTypingAnalysis } from "../typing-tests/typing-test.service.js";

const orderedStages: PracticeStage[] = ["KEYS", "COMBINATIONS", "WORDS", "SENTENCES", "ASSESSMENT"];
const candidateWords = [
  "steady", "letters", "fingers", "practice", "pattern", "rhythm", "quiet", "bright", "learning", "skill",
  "careful", "accuracy", "number", "punctuation", "simple", "progress", "sentence", "keyboard", "focus", "comfortable",
  "another", "together", "forward", "improve", "movement", "friendly", "keyboard", "correct", "thought", "stretch",
];

export function hashPracticeText(text: string) {
  return createHash("sha256").update(text.normalize("NFC")).digest("hex");
}

function repeatSegments(segments: string[], count: number) {
  return Array.from({ length: count }, (_, index) => segments[index % segments.length]!).join(" ");
}

function wordsForWeakKeys(weakKeys: string[]) {
  if (!weakKeys.length) return candidateWords.slice(0, 8);
  const set = new Set(weakKeys.map((key) => key.toLowerCase()));
  const matched = candidateWords.filter((word) => [...set].some((key) => word.includes(key)));
  return matched.length ? matched.slice(0, 10) : candidateWords.slice(0, 8);
}

function createTarget(stage: Exclude<PracticeStage, "CUSTOM">, analysis: Awaited<ReturnType<typeof getTypingAnalysis>>) {
  const weakKeys = analysis.weakKeys.map((item) => item.key);
  const bigrams = [...analysis.slowBigrams, ...analysis.lowAccuracyBigrams]
    .map((item) => `${item.previousKey}${item.currentKey}`)
    .filter((pair, index, all) => all.indexOf(pair) === index)
    .slice(0, 8);
  const drillKeys = weakKeys.length ? weakKeys.slice(0, 5) : ["f", "j", "d", "k"];
  const drillBigrams = bigrams.length ? bigrams : ["th", "er", "on", "in"];
  const drillWords = wordsForWeakKeys(weakKeys);

  if (stage === "KEYS") return repeatSegments(drillKeys, 32);
  if (stage === "COMBINATIONS") return repeatSegments(drillBigrams, 30);
  if (stage === "WORDS") return repeatSegments(drillWords, 14);
  const sentence = `Steady practice helps ${drillWords.slice(0, 3).join(", ")} feel more familiar. Keep a comfortable pace and focus on accurate movement.`;
  if (stage === "SENTENCES") return `${sentence} ${sentence}`;
  return `${sentence} ${sentence} Review the keys that need more attention, then type each line with a smooth and careful rhythm.`;
}

export async function getPracticeRecommendations(guestId: string) {
  const [analysis, completed] = await Promise.all([
    getTypingAnalysis(guestId),
    prisma.practiceSession.findMany({ where: { guestId, completedAt: { not: null }, stage: { in: orderedStages } }, select: { stage: true } }),
  ]);
  const completedStages = new Set(completed.map((item) => item.stage));
  let previousComplete = true;
  const stages = orderedStages.map((stage) => {
    const isCompleted = completedStages.has(stage);
    const view = {
      id: stage,
      order: orderedStages.indexOf(stage) + 1,
      title: stage.charAt(0) + stage.slice(1).toLowerCase(),
      unlocked: previousComplete,
      completed: isCompleted,
      rationale: stage === "KEYS"
        ? analysis.weakKeys.length ? `Targets ${analysis.weakKeys.slice(0, 3).map((item) => item.key).join(", ")} from your saved tests.` : "Take a typing test to personalize key drills."
        : stage === "COMBINATIONS"
          ? analysis.slowBigrams.length || analysis.lowAccuracyBigrams.length ? "Uses slow or low-accuracy key combinations from your results." : "Combination drills unlock after the key drill."
          : stage === "WORDS"
            ? "Builds words around the keys and combinations that need practice."
            : stage === "SENTENCES"
              ? "Carries your practice targets into natural sentences."
              : "Checks your focus across a longer mixed passage.",
    };
    previousComplete = isCompleted;
    return view;
  });
  return { stages, customPracticeAvailable: true, analysis };
}

export async function createPracticeSession(guestId: string, stage: PracticeStage, customText?: string) {
  if (stage !== "CUSTOM") {
    const recommendations = await getPracticeRecommendations(guestId);
    const stageView = recommendations.stages.find((item) => item.id === stage);
    if (!stageView?.unlocked) return { kind: "locked" as const };
  }
  const normalizedText = stage === "CUSTOM" ? customText?.trim().normalize("NFC") : null;
  if (stage === "CUSTOM" && (!normalizedText || normalizedText.length < 10 || normalizedText.length > 2_000)) {
    return { kind: "invalid-text" as const };
  }
  const analysis = await getTypingAnalysis(guestId);
  const targetText = normalizedText ?? createTarget(stage as Exclude<PracticeStage, "CUSTOM">, analysis);
  const session = await prisma.practiceSession.create({
    data: {
      guestId,
      stage,
      targetHash: hashPracticeText(targetText),
      targetLength: Array.from(targetText).length,
    },
  });
  return { kind: "created" as const, session: { id: session.id, stage: session.stage, targetText, targetLength: session.targetLength, createdAt: session.createdAt.toISOString() } };
}

export async function getPracticeSessions(guestId: string, limit = 25) {
  return prisma.practiceSession.findMany({
    where: { guestId },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      stage: true,
      createdAt: true,
      completedAt: true,
      result: { select: { id: true, netWpm: true, accuracy: true, elapsedMs: true, createdAt: true } },
    },
  });
}
