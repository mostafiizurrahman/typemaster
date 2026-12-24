import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { randomUUID } from "node:crypto";

process.env.DATABASE_URL ??= "postgresql://postgres:postgres@localhost:5432/typemaster";

const { app } = await import("../src/app.js");
const { prisma } = await import("../src/config/prisma.js");
const runIntegration = process.env.RUN_DB_INTEGRATION === "1";

describe.skipIf(!runIntegration)("Phase 2 learning and typing API integration", () => {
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
});
