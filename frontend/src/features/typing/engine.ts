export type SessionStatus = "ready" | "running" | "completed" | "expired" | "cancelled";

export type EvaluatedKey = {
  character: string;
  correct: boolean;
};

export type BigramTiming = {
  previousKey: string;
  currentKey: string;
  intervalMs: number;
};

export type WpmSample = {
  second: number;
  wpm: number;
};

export type TypingInputEvent =
  | { kind: "character"; character: string; correct: boolean; elapsedMs: number }
  | { kind: "backspace"; elapsedMs: number };

export type TypingSessionState = {
  target: string;
  targetCharacters: string[];
  durationSeconds: number | null;
  status: SessionStatus;
  startedAt: number | null;
  endedAt: number | null;
  elapsedMs: number;
  typedCharacters: EvaluatedKey[];
  correctKeystrokes: number;
  incorrectKeystrokes: number;
  uncorrectedErrors: number;
  inputEvents: TypingInputEvent[];
  bigramTimings: BigramTiming[];
  wpmSamples: WpmSample[];
  lastEvaluatedKey: { character: string; at: number } | null;
};

export type TypingMetrics = {
  grossWpm: number;
  netWpm: number;
  accuracy: number;
  correctKeystrokes: number;
  incorrectKeystrokes: number;
  totalTypedCharacters: number;
  uncorrectedErrors: number;
  elapsedMs: number;
  progress: number;
  remainingSeconds: number | null;
};

export function createTypingSession(target: string, durationSeconds: number | null = null): TypingSessionState {
  const normalizedTarget = target.normalize("NFC");
  return {
    target: normalizedTarget,
    targetCharacters: Array.from(normalizedTarget),
    durationSeconds,
    status: "ready",
    startedAt: null,
    endedAt: null,
    elapsedMs: 0,
    typedCharacters: [],
    correctKeystrokes: 0,
    incorrectKeystrokes: 0,
    uncorrectedErrors: 0,
    inputEvents: [],
    bigramTimings: [],
    wpmSamples: [],
    lastEvaluatedKey: null,
  };
}

function isTerminal(status: SessionStatus) {
  return status === "completed" || status === "expired" || status === "cancelled";
}

function updateUncorrectedErrors(typed: EvaluatedKey[]) {
  return typed.filter((entry) => !entry.correct).length;
}

function metricsForCounts(
  correctKeystrokes: number,
  incorrectKeystrokes: number,
  uncorrectedErrors: number,
  elapsedMs: number,
) {
  const elapsedMinutes = elapsedMs > 0 ? elapsedMs / 60_000 : 0;
  const totalTypedCharacters = correctKeystrokes + incorrectKeystrokes;
  const grossWpm = elapsedMinutes > 0 ? totalTypedCharacters / (5 * elapsedMinutes) : 0;
  const netWpm = elapsedMinutes > 0 ? Math.max(0, grossWpm - uncorrectedErrors / elapsedMinutes) : 0;
  const accuracy = totalTypedCharacters > 0 ? (correctKeystrokes / totalTypedCharacters) * 100 : 0;
  return { grossWpm, netWpm, accuracy, totalTypedCharacters };
}

function stateAtElapsedSecond(state: TypingSessionState, second: number) {
  const endMs = second * 1_000;
  const typed: EvaluatedKey[] = [];
  let correctKeystrokes = 0;
  let incorrectKeystrokes = 0;

  for (const event of state.inputEvents) {
    if (event.elapsedMs > endMs) break;
    if (event.kind === "backspace") {
      typed.pop();
      continue;
    }
    typed.push({ character: event.character, correct: event.correct });
    if (event.correct) correctKeystrokes += 1;
    else incorrectKeystrokes += 1;
  }

  return { typed, correctKeystrokes, incorrectKeystrokes };
}

function sampleAt(state: TypingSessionState, second: number): WpmSample {
  const endMs = second * 1_000;
  const snapshot = stateAtElapsedSecond(state, second);
  const uncorrectedErrors = updateUncorrectedErrors(snapshot.typed);
  const sampleMetrics = metricsForCounts(snapshot.correctKeystrokes, snapshot.incorrectKeystrokes, uncorrectedErrors, endMs);
  return { second, wpm: sampleMetrics.netWpm };
}

function appendDueSamples(state: TypingSessionState, includeBoundaryInput = false): TypingSessionState {
  const throughSecond = Math.floor(state.elapsedMs / 1_000);
  if (throughSecond <= state.wpmSamples.length) {
    if (includeBoundaryInput && throughSecond > 0 && state.elapsedMs === throughSecond * 1_000) {
      const wpmSamples = [...state.wpmSamples];
      wpmSamples[throughSecond - 1] = sampleAt(state, throughSecond);
      return { ...state, wpmSamples };
    }
    return state;
  }

  const wpmSamples = [...state.wpmSamples];
  for (let second = wpmSamples.length + 1; second <= throughSecond; second += 1) {
    wpmSamples.push(sampleAt(state, second));
  }
  return { ...state, wpmSamples };
}

export function getTypingMetrics(state: TypingSessionState): TypingMetrics {
  const metrics = metricsForCounts(
    state.correctKeystrokes,
    state.incorrectKeystrokes,
    state.uncorrectedErrors,
    state.elapsedMs,
  );
  const durationMs = state.durationSeconds === null ? null : state.durationSeconds * 1_000;
  return {
    ...metrics,
    correctKeystrokes: state.correctKeystrokes,
    incorrectKeystrokes: state.incorrectKeystrokes,
    uncorrectedErrors: state.uncorrectedErrors,
    elapsedMs: state.elapsedMs,
    progress: state.targetCharacters.length > 0 ? Math.min(1, state.typedCharacters.length / state.targetCharacters.length) : 1,
    remainingSeconds: durationMs === null ? null : Math.max(0, (durationMs - state.elapsedMs) / 1_000),
  };
}

export function applyTypingKey(state: TypingSessionState, key: string, now: number): TypingSessionState {
  if (isTerminal(state.status) || state.targetCharacters.length === 0) return state;
  const current = tickTypingSession(state, now);
  if (isTerminal(current.status)) return current;

  if (key === "Backspace") {
    if (current.typedCharacters.length === 0) return current;
    const startedAt = current.startedAt;
    if (startedAt === null) return current;
    const typedCharacters = current.typedCharacters.slice(0, -1);
    return appendDueSamples({
      ...current,
      typedCharacters,
      uncorrectedErrors: updateUncorrectedErrors(typedCharacters),
      inputEvents: [...current.inputEvents, { kind: "backspace", elapsedMs: Math.max(0, now - startedAt) }],
    }, true);
  }

  const characters = Array.from(key);
  if (characters.length !== 1 || current.typedCharacters.length >= current.targetCharacters.length) return current;

  const startedAt = current.startedAt ?? now;
  const character = characters[0]!;
  const expected = current.targetCharacters[current.typedCharacters.length];
  const correct = character === expected;
  const typedCharacters = [...current.typedCharacters, { character, correct }];
  const elapsedMs = Math.max(0, now - startedAt);
  const previous = current.lastEvaluatedKey;
  const bigramTimings = previous
    ? [...current.bigramTimings, { previousKey: previous.character, currentKey: character, intervalMs: Math.max(0, now - previous.at) }]
    : current.bigramTimings;
  const next: TypingSessionState = {
    ...current,
    status: "running",
    startedAt,
    elapsedMs,
    typedCharacters,
    correctKeystrokes: current.correctKeystrokes + (correct ? 1 : 0),
    incorrectKeystrokes: current.incorrectKeystrokes + (correct ? 0 : 1),
    uncorrectedErrors: updateUncorrectedErrors(typedCharacters),
    inputEvents: [...current.inputEvents, { kind: "character", character, correct, elapsedMs }],
    bigramTimings,
    lastEvaluatedKey: { character, at: now },
  };

  if (typedCharacters.length === next.targetCharacters.length) {
    return appendDueSamples({ ...next, status: "completed", endedAt: now }, true);
  }
  return appendDueSamples(next, true);
}

export function tickTypingSession(state: TypingSessionState, now: number): TypingSessionState {
  if (state.status !== "running" || state.startedAt === null) return state;
  const durationMs = state.durationSeconds === null ? null : state.durationSeconds * 1_000;
  const measuredMs = Math.max(0, now - state.startedAt);
  const expired = durationMs !== null && measuredMs >= durationMs;
  const elapsedMs = durationMs === null ? measuredMs : Math.min(durationMs, measuredMs);
  const next: TypingSessionState = {
    ...state,
    status: expired ? "expired" : "running",
    endedAt: expired ? state.startedAt + durationMs : null,
    elapsedMs,
  };
  return appendDueSamples(next);
}

export function cancelTypingSession(state: TypingSessionState, now: number): TypingSessionState {
  if (isTerminal(state.status)) return state;
  if (state.status === "ready") return { ...state, status: "cancelled", endedAt: now };
  const current = tickTypingSession(state, now);
  if (current.status === "expired") return current;
  return appendDueSamples({ ...current, status: "cancelled", endedAt: now });
}

export function isTypingSessionFinished(state: TypingSessionState) {
  return state.status === "completed" || state.status === "expired";
}
