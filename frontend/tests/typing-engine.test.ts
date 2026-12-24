import { describe, expect, it } from "vitest";
import { applyTypingKey, createTypingSession, getTypingMetrics, tickTypingSession } from "../src/features/typing/engine";

describe("typing engine calculations", () => {
  it("uses the Master SRS gross, net, and accuracy formulas", () => {
    let session = createTypingSession("abc");
    session = applyTypingKey(session, "a", 0);
    session = applyTypingKey(session, "x", 1_000);
    session = tickTypingSession(session, 60_000);

    const metrics = getTypingMetrics(session);
    expect(metrics.grossWpm).toBe(2 / 5);
    expect(metrics.netWpm).toBe(0);
    expect(metrics.accuracy).toBe(50);
    expect(metrics.correctKeystrokes).toBe(1);
    expect(metrics.incorrectKeystrokes).toBe(1);
    expect(metrics.uncorrectedErrors).toBe(1);
  });

  it("does not divide by zero before elapsed time advances", () => {
    const session = applyTypingKey(createTypingSession("a", 15), "a", 100);
    const metrics = getTypingMetrics(session);
    expect(metrics.elapsedMs).toBe(0);
    expect(metrics.grossWpm).toBe(0);
    expect(metrics.netWpm).toBe(0);
    expect(metrics.accuracy).toBe(100);
  });

  it("counts correction keystrokes but clears corrected unforced errors", () => {
    let session = createTypingSession("ab");
    session = applyTypingKey(session, "x", 0);
    session = applyTypingKey(session, "Backspace", 400);
    session = applyTypingKey(session, "a", 700);
    const metrics = getTypingMetrics(session);

    expect(metrics.correctKeystrokes).toBe(1);
    expect(metrics.incorrectKeystrokes).toBe(1);
    expect(metrics.totalTypedCharacters).toBe(2);
    expect(metrics.uncorrectedErrors).toBe(0);
    expect(session.bigramTimings).toEqual([{ previousKey: "x", currentKey: "a", intervalMs: 700 }]);
  });

  it("records one net WPM sample per complete elapsed second", () => {
    let session = createTypingSession("abc");
    session = applyTypingKey(session, "a", 0);
    session = tickTypingSession(session, 1_000);
    session = applyTypingKey(session, "b", 1_500);
    session = tickTypingSession(session, 2_000);

    expect(session.wpmSamples).toEqual([{ second: 1, wpm: 12 }, { second: 2, wpm: 12 }]);
  });

  it("includes a keystroke entered exactly on a sample boundary", () => {
    let session = createTypingSession("ab");
    session = applyTypingKey(session, "a", 0);
    session = applyTypingKey(session, "b", 1_000);
    expect(session.wpmSamples).toEqual([{ second: 1, wpm: 24 }]);
  });

  it("expires exactly at the duration and ignores later input", () => {
    let session = createTypingSession("abcdef", 2);
    session = applyTypingKey(session, "a", 1_000);
    session = tickTypingSession(session, 2_999);
    expect(session.status).toBe("running");
    session = tickTypingSession(session, 3_000);
    const afterExpiry = applyTypingKey(session, "b", 3_100);

    expect(session.status).toBe("expired");
    expect(session.elapsedMs).toBe(2_000);
    expect(session.wpmSamples).toHaveLength(2);
    expect(afterExpiry.typedCharacters).toHaveLength(1);
  });

  it("ignores unsupported control keys", () => {
    const session = applyTypingKey(createTypingSession("a"), "Shift", 0);
    expect(session.status).toBe("ready");
    expect(session.correctKeystrokes).toBe(0);
    expect(session.incorrectKeystrokes).toBe(0);
  });
});
