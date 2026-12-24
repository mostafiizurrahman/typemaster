import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { TypingResultPage } from "../src/features/typing/TypingResultPage";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("TypingResultPage", () => {
  it("plots the saved per-second WPM samples", async () => {
    const saved = {
      id: "297c7e63-5536-446a-9554-795b2e74ea4d",
      mode: "TIMED",
      testType: "PARAGRAPH",
      wordCount: null,
      durationSeconds: 15,
      targetLength: 20,
      totalTypedCharacters: 12,
      correctKeystrokes: 10,
      incorrectKeystrokes: 2,
      uncorrectedErrors: 1,
      elapsedMs: 2_000,
      grossWpm: 72,
      netWpm: 42,
      accuracy: 83.33,
      createdAt: "2026-12-24T00:00:00.000Z",
      samples: [{ second: 1, wpm: 30 }, { second: 2, wpm: 42 }],
      bigramTimings: [],
      keyPerformance: [{ key: "a", correctCount: 2, incorrectCount: 1 }],
      personalBest: { previous: null, isNewBest: true, netWpmDifference: null },
    };
    const analysis = { resultCount: 1, weakKeys: [], repeatedErrors: [], slowBigrams: [], lowAccuracyBigrams: [], weakPunctuation: [], weakNumbers: [] };
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const path = new URL(String(input)).pathname;
      const data = path.endsWith("/guest/me")
        ? { id: "guest-id", createdAt: "2026-12-24T00:00:00.000Z", expiresAt: "2027-03-24T00:00:00.000Z" }
        : path.endsWith("/analysis") ? analysis : saved;
      return { ok: true, json: async () => ({ data }) } as Response;
    });
    vi.stubGlobal("fetch", fetchMock);
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { container } = render(<QueryClientProvider client={queryClient}><MemoryRouter initialEntries={[`/test/results/${saved.id}`]}><Routes><Route path="/test/results/:resultId" element={<TypingResultPage />} /></Routes></MemoryRouter></QueryClientProvider>);

    const chart = await screen.findByRole("img", { name: "Per-second net WPM chart with 2 actual samples" });
    expect(chart.querySelectorAll("circle")).toHaveLength(2);
    expect(container.textContent).toContain("Gross WPM");
    expect(container.textContent).toContain("83.3%");
    expect(container.textContent).toContain("42.0");
  });
});
