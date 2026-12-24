import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { randomUUID } from "node:crypto";

process.env.DATABASE_URL ??= "postgresql://postgres:postgres@localhost:5432/typemaster";

const { app } = await import("../src/app.js");
const { prisma } = await import("../src/config/prisma.js");
const runIntegration = process.env.RUN_DB_INTEGRATION === "1";

function eventsFor(text: string, intervalMs = 40) {
  return Array.from(text, (character, index) => ({ kind: "character", character, elapsedMs: index * intervalMs }));
}

describe.skipIf(!runIntegration)("Phase 2 and 3 learning, test, and practice API integration", () => {
  let cookie = "";
  let guestId = "";

  beforeAll(async () => {
    const guestResponse = await request(app).post("/api/v1/guest").send({});
    guestId = guestResponse.body.data.id;
    cookie = guestResponse.headers["set-cookie"][0]!.split(";")[0]!;
  });

  afterAll(async () => {
    if (guestId) await prisma.guest.deleteMany({ where: { id: guestId } });
    await prisma.$disconnect();
  });

  it("serves all eight seeded stages and unlocks only the first lesson", async () => {
    const response = await request(app).get("/api/v1/courses").set("Cookie", cookie);
    expect(response.status).toBe(200);
    expect(response.body.data[0].stages).toHaveLength(8);
    expect(response.body.data[0].stages.reduce((sum: number, stage: { totalLessons: number }) => sum + stage.totalLessons, 0)).toBe(80);
    expect(response.body.data[0].stages[0].lessons[0].unlocked).toBe(true);
    expect(response.body.data[0].stages[0].lessons[1].unlocked).toBe(false);
    expect(response.body.data[0].stages[1].unlocked).toBe(false);
  });

  it("serves exactly Learn, Practice, and Check sections from lesson JSON", async () => {
    const response = await request(app).get("/api/v1/lessons/s01-l01").set("Cookie", cookie);
    expect(response.status).toBe(200);
    expect(Object.keys(response.body.data.sections)).toEqual(["Learn", "Practice", "Check"]);
    expect(response.body.data.sections.Practice.text).toBeTruthy();
    expect(response.body.data.sections.Check.assessmentText).toBeTruthy();
  });

  it("persists an assessment, WPM samples, bigrams, and lesson completion", async () => {
    const start = await request(app).post("/api/v1/lessons/s01-l01/start").set("Cookie", cookie).send({});
    expect(start.status).toBe(200);
    const lesson = await request(app).get("/api/v1/lessons/s01-l01").set("Cookie", cookie);
    const target = Array.from(lesson.body.data.sections.Check.assessmentText);
    const elapsedMs = Math.max(0, (target.length - 1) * 120);
    const inputEvents = target.map((character, index) => ({ kind: "character", character, elapsedMs: index * 120 }));
    const body = {
      clientResultId: randomUUID(),
      mode: "assessment",
      lessonId: "s01-l01",
      endReason: "complete",
      elapsedMs,
      inputEvents,
    };

    const saved = await request(app).post("/api/v1/typing-tests").set("Cookie", cookie).send(body);
    expect(saved.status).toBe(201);
    expect(saved.body.data.accuracy).toBe(100);
    expect(saved.body.data.correctKeystrokes).toBe(target.length);
    expect(saved.body.data.samples).toHaveLength(Math.floor(elapsedMs / 1_000));
    expect(saved.body.data.bigramTimings).toHaveLength(target.length - 1);

    const duplicate = await request(app).post("/api/v1/typing-tests").set("Cookie", cookie).send(body);
    expect(duplicate.status).toBe(200);
    expect(duplicate.body.data.id).toBe(saved.body.data.id);
    expect(await prisma.typingTestResult.count({ where: { guestId, clientResultId: body.clientResultId } })).toBe(1);

    const completion = await request(app).post("/api/v1/lessons/s01-l01/complete").set("Cookie", cookie).send({ typingTestResultId: saved.body.data.id });
    expect(completion.status).toBe(200);
    expect(completion.body.data.passed).toBe(true);
    expect(completion.body.data.progress.status).toBe("COMPLETED");

    const lessons = await request(app).get("/api/v1/stages/stage-01/lessons").set("Cookie", cookie);
    expect(lessons.body.data[1].unlocked).toBe(true);
  });

  it("persists timed results and recomputes their metrics from input events", async () => {
    const prompt = await request(app).get("/api/v1/typing-tests/prompt").set("Cookie", cookie);
    expect(prompt.status).toBe(200);
    const body = {
      clientResultId: randomUUID(),
      mode: "timed",
      promptId: prompt.body.data.id,
      durationSeconds: 15,
      endReason: "timeout",
      elapsedMs: 15_000,
      inputEvents: [
        { kind: "character", character: prompt.body.data.text[0], elapsedMs: 0 },
        { kind: "character", character: "x", elapsedMs: 400 },
      ],
    };
    const result = await request(app).post("/api/v1/typing-tests").set("Cookie", cookie).send(body);
    expect(result.status).toBe(201);
    expect(result.body.data.totalTypedCharacters).toBe(2);
    expect(result.body.data.accuracy).toBe(50);
    expect(result.body.data.samples).toHaveLength(15);
    expect(result.body.data.bigramTimings).toHaveLength(1);
  });

  it("rejects a result that does not reach its required text", async () => {
    const lesson = await request(app).get("/api/v1/lessons/s01-l01").set("Cookie", cookie);
    const response = await request(app).post("/api/v1/typing-tests").set("Cookie", cookie).send({
      clientResultId: randomUUID(),
      mode: "assessment",
      lessonId: "s01-l01",
      endReason: "complete",
      elapsedMs: 100,
      inputEvents: [{ kind: "character", character: lesson.body.data.sections.Check.assessmentText[0], elapsedMs: 0 }],
    });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_TYPING_INPUT");
  });

  it("saves word-count and every timed prompt type without persisting custom text", async () => {
    const wordPrompt = await request(app).get("/api/v1/typing-tests/prompt?type=WORD_COUNT&wordCount=10").set("Cookie", cookie);
    expect(wordPrompt.status).toBe(200);
    expect(wordPrompt.body.data.text.trim().split(/\s+/)).toHaveLength(10);
    const wordTarget = wordPrompt.body.data.text as string;
    const wordResult = await request(app).post("/api/v1/typing-tests").set("Cookie", cookie).send({
      clientResultId: randomUUID(), mode: "word-count", testType: "WORD_COUNT", promptId: wordPrompt.body.data.id, wordCount: 10,
      endReason: "complete", elapsedMs: (Array.from(wordTarget).length - 1) * 20, inputEvents: eventsFor(wordTarget, 20),
    });
    expect(wordResult.status).toBe(201);
    expect(wordResult.body.data.mode).toBe("WORD_COUNT");
    expect(wordResult.body.data.wordCount).toBe(10);

    for (const type of ["QUOTE", "PARAGRAPH", "NUMBERS", "PUNCTUATION", "MIXED"] as const) {
      const prompt = await request(app).get(`/api/v1/typing-tests/prompt?type=${type}`).set("Cookie", cookie);
      expect(prompt.status).toBe(200);
      const target = prompt.body.data.text as string;
      const result = await request(app).post("/api/v1/typing-tests").set("Cookie", cookie).send({
        clientResultId: randomUUID(), mode: "timed", testType: type, promptId: prompt.body.data.id, durationSeconds: 60,
        endReason: "complete", elapsedMs: Math.max(0, (Array.from(target).length - 1) * 10), inputEvents: eventsFor(target, 10),
      });
      expect(result.status).toBe(201);
      expect(result.body.data.testType).toBe(type);
    }

    const customText = "a careful custom passage";
    const custom = await request(app).post("/api/v1/typing-tests").set("Cookie", cookie).send({
      clientResultId: randomUUID(), mode: "timed", testType: "CUSTOM", customText, durationSeconds: 30,
      endReason: "complete", elapsedMs: (Array.from(customText).length - 1) * 40, inputEvents: eventsFor(customText, 40),
    });
    expect(custom.status).toBe(201);
    expect(custom.body.data.targetLength).toBe(Array.from(customText).length);
    expect(custom.body.data).not.toHaveProperty("customText");
  });

  it("returns persistent history and calculates personal best from saved results", async () => {
    const history = await request(app).get("/api/v1/typing-tests/history?limit=2").set("Cookie", cookie);
    expect(history.status).toBe(200);
    expect(history.body.data.items).toHaveLength(2);
    expect(history.body.data.nextCursor).toBeTruthy();
    const first = history.body.data.items[0];
    const result = await request(app).get(`/api/v1/typing-tests/${first.id}`).set("Cookie", cookie);
    expect(result.status).toBe(200);
    expect(result.body.data.samples).toBeInstanceOf(Array);
    expect(result.body.data.personalBest.isNewBest).toBe(true);
  });

  it("derives weak keys, repeated errors, and slow/low-accuracy bigrams from saved test data", async () => {
    const target = "aaaaa";
    const result = await request(app).post("/api/v1/typing-tests").set("Cookie", cookie).send({
      clientResultId: randomUUID(), mode: "timed", testType: "CUSTOM", customText: target, durationSeconds: 15,
      endReason: "complete", elapsedMs: 1_200, inputEvents: Array.from("bbbbb", (_, index) => ({ kind: "character", character: "b", elapsedMs: index * 300 })),
    });
    expect(result.status).toBe(201);
    const analysis = await request(app).get("/api/v1/typing-tests/analysis").set("Cookie", cookie);
    expect(analysis.status).toBe(200);
    expect(analysis.body.data.weakKeys).toEqual(expect.arrayContaining([expect.objectContaining({ key: "a", incorrectCount: 5 })]));
    expect(analysis.body.data.repeatedErrors).toEqual(expect.arrayContaining([expect.objectContaining({ key: "a", incorrectCount: 5 })]));
    expect(analysis.body.data.slowBigrams).toEqual(expect.arrayContaining([expect.objectContaining({ previousKey: "b", currentKey: "b" })]));
    expect(analysis.body.data.lowAccuracyBigrams).toEqual(expect.arrayContaining([expect.objectContaining({ previousKey: "b", currentKey: "b", accuracy: 0 })]));
  });

  it("detects number and punctuation weaknesses from their actual prompt results", async () => {
    const numberPrompt = await request(app).get("/api/v1/typing-tests/prompt?type=NUMBERS").set("Cookie", cookie);
    const numberTarget = Array.from(numberPrompt.body.data.text as string);
    const numberEvents = numberTarget.map((character, index) => ({ kind: "character", character: /\d/u.test(character) ? "x" : character, elapsedMs: index * 20 }));
    const numberResult = await request(app).post("/api/v1/typing-tests").set("Cookie", cookie).send({
      clientResultId: randomUUID(), mode: "timed", testType: "NUMBERS", promptId: numberPrompt.body.data.id,
      durationSeconds: 30, endReason: "complete", elapsedMs: (numberTarget.length - 1) * 20, inputEvents: numberEvents,
    });
    expect(numberResult.status).toBe(201);

    const punctuationPrompt = await request(app).get("/api/v1/typing-tests/prompt?type=PUNCTUATION").set("Cookie", cookie);
    const punctuationTarget = Array.from(punctuationPrompt.body.data.text as string);
    const punctuationIndex = punctuationTarget.indexOf(",");
    const punctuationEvents = punctuationTarget.map((character, index) => ({ kind: "character", character: index === punctuationIndex ? "x" : character, elapsedMs: index * 20 }));
    const punctuationResult = await request(app).post("/api/v1/typing-tests").set("Cookie", cookie).send({
      clientResultId: randomUUID(), mode: "timed", testType: "PUNCTUATION", promptId: punctuationPrompt.body.data.id,
      durationSeconds: 30, endReason: "complete", elapsedMs: (punctuationTarget.length - 1) * 20, inputEvents: punctuationEvents,
    });
    expect(punctuationResult.status).toBe(201);

    const analysis = await request(app).get("/api/v1/typing-tests/analysis").set("Cookie", cookie);
    expect(analysis.body.data.weakNumbers.length).toBeGreaterThan(0);
    expect(analysis.body.data.weakPunctuation).toEqual(expect.arrayContaining([expect.objectContaining({ key: ",", incorrectCount: 1 })]));
  });

  it("generates practice in order from actual weak keys and persists completed practice", async () => {
    const before = await request(app).get("/api/v1/practice/recommendations").set("Cookie", cookie);
    expect(before.status).toBe(200);
    expect(before.body.data.stages.map((stage: { id: string }) => stage.id)).toEqual(["KEYS", "COMBINATIONS", "WORDS", "SENTENCES", "ASSESSMENT"]);
    expect(before.body.data.stages[0].unlocked).toBe(true);
    expect(before.body.data.stages[1].unlocked).toBe(false);
    const locked = await request(app).post("/api/v1/practice/sessions").set("Cookie", cookie).send({ stage: "COMBINATIONS" });
    expect(locked.status).toBe(409);

    const created = await request(app).post("/api/v1/practice/sessions").set("Cookie", cookie).send({ stage: "KEYS" });
    expect(created.status).toBe(201);
    const analysis = await request(app).get("/api/v1/typing-tests/analysis").set("Cookie", cookie);
    expect(analysis.body.data.weakKeys.slice(0, 5).some((item: { key: string }) => created.body.data.targetText.includes(item.key))).toBe(true);
    const targetText = created.body.data.targetText as string;
    const saved = await request(app).post("/api/v1/typing-tests").set("Cookie", cookie).send({
      clientResultId: randomUUID(), mode: "practice", testType: "PRACTICE", practiceSessionId: created.body.data.id,
      targetText, endReason: "complete", elapsedMs: (Array.from(targetText).length - 1) * 100, inputEvents: eventsFor(targetText, 100),
    });
    expect(saved.status).toBe(201);
    expect(saved.body.data.mode).toBe("PRACTICE");
    const after = await request(app).get("/api/v1/practice/recommendations").set("Cookie", cookie);
    expect(after.body.data.stages[0].completed).toBe(true);
    expect(after.body.data.stages[1].unlocked).toBe(true);
    const sessions = await request(app).get("/api/v1/practice/sessions").set("Cookie", cookie);
    expect(sessions.body.data[0].completedAt).toBeTruthy();
    expect(sessions.body.data[0].result.id).toBe(saved.body.data.id);
  });

  it("supports custom practice without storing its passage", async () => {
    const customText = "This custom passage is only used for practice.";
    const created = await request(app).post("/api/v1/practice/sessions").set("Cookie", cookie).send({ stage: "CUSTOM", customText });
    expect(created.status).toBe(201);
    const session = await prisma.practiceSession.findUnique({ where: { id: created.body.data.id } });
    expect(session?.targetHash).toBeTruthy();
    expect(session).not.toHaveProperty("targetText");
    const wrongText = `${customText}!`;
    const rejected = await request(app).post("/api/v1/typing-tests").set("Cookie", cookie).send({
      clientResultId: randomUUID(), mode: "practice", testType: "PRACTICE", practiceSessionId: created.body.data.id,
      targetText: wrongText, endReason: "complete", elapsedMs: 100,
      inputEvents: eventsFor(wrongText, 1),
    });
    expect(rejected.status).toBe(404);
    expect(rejected.body.error.code).toBe("PRACTICE_SESSION_NOT_FOUND");
  });
});
