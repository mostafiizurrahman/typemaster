import { afterEach, describe, expect, it, vi } from "vitest";
import { submitTypingResult, type TypingTestSubmission } from "../src/services/api";

afterEach(() => vi.unstubAllGlobals());

describe("typing result API payload", () => {
  it("sends only server-accepted event fields and omits client calculations", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: { id: "saved-result" } }),
    });
    vi.stubGlobal("fetch", fetchMock);
    const submission: TypingTestSubmission & { grossWpm: number; accuracy: number; wpmSamples: unknown[]; bigramTimings: unknown[] } = {
      clientResultId: "297c7e63-5536-446a-9554-795b2e74ea4d",
      mode: "word-count",
      testType: "WORD_COUNT",
      promptId: "word-count-10",
      wordCount: 10,
      endReason: "complete",
      elapsedMs: 1_200,
      inputEvents: [{ kind: "character", character: "a", elapsedMs: 0 }],
      grossWpm: 10,
      accuracy: 100,
      wpmSamples: [{ second: 1, wpm: 12 }],
      bigramTimings: [],
    };

    await submitTypingResult(submission);

    const body = JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string) as Record<string, unknown>;
    expect(body).toEqual({
      clientResultId: submission.clientResultId,
      mode: "word-count",
      testType: "WORD_COUNT",
      promptId: "word-count-10",
      wordCount: 10,
      endReason: "complete",
      elapsedMs: 1_200,
      inputEvents: [{ kind: "character", character: "a", elapsedMs: 0 }],
    });
    expect(body).not.toHaveProperty("grossWpm");
    expect(body).not.toHaveProperty("wpmSamples");
    expect(body).not.toHaveProperty("bigramTimings");
  });
});
