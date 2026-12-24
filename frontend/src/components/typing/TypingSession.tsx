import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VirtualKeyboard } from "@/components/keyboard/VirtualKeyboard";
import { useFocusMode } from "@/components/layout/FocusModeContext";
import {
  applyTypingKey,
  cancelTypingSession,
  createTypingSession,
  getTypingMetrics,
  isTypingSessionFinished,
  tickTypingSession,
  type TypingSessionState,
} from "@/features/typing/engine";

export type CompletedTypingSession = {
  clientResultId: string;
  mode: "timed" | "word-count" | "assessment" | "practice";
  testType?: "QUOTE" | "PARAGRAPH" | "CUSTOM" | "NUMBERS" | "PUNCTUATION" | "MIXED" | "WORD_COUNT" | "ASSESSMENT" | "PRACTICE";
  lessonId?: string;
  promptId?: string;
  practiceSessionId?: string;
  customText?: string;
  targetText?: string;
  durationSeconds?: number;
  wordCount?: number;
  endReason: "complete" | "timeout";
  targetLength: number;
  totalTypedCharacters: number;
  correctKeystrokes: number;
  incorrectKeystrokes: number;
  uncorrectedErrors: number;
  elapsedMs: number;
  grossWpm: number;
  netWpm: number;
  accuracy: number;
  wpmSamples: TypingSessionState["wpmSamples"];
  bigramTimings: TypingSessionState["bigramTimings"];
  inputEvents: Array<{ kind: "character"; character: string; elapsedMs: number } | { kind: "backspace"; elapsedMs: number }>;
};

type TypingSessionProps = {
  targetText: string;
  mode: "timed" | "word-count" | "assessment" | "practice";
  testType?: CompletedTypingSession["testType"];
  durationSeconds?: number;
  wordCount?: number;
  customText?: string;
  lessonId?: string;
  promptId?: string;
  practiceSessionId?: string;
  onComplete?: (result: CompletedTypingSession) => void | Promise<void>;
  onExit?: () => void;
  title?: string;
};

function newResultId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `result-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function formatNumber(value: number) {
  return Number.isFinite(value) ? value.toFixed(1) : "0.0";
}

export function TypingSession({ targetText, mode, testType, durationSeconds, wordCount, customText, lessonId, promptId, practiceSessionId, onComplete, onExit, title }: TypingSessionProps) {
  const duration = mode === "timed" ? durationSeconds ?? 60 : null;
  const [session, setSession] = useState(() => createTypingSession(targetText, duration));
  const sessionRef = useRef(session);
  const resultIdRef = useRef(newResultId());
  const submittedRef = useRef(false);
  const composingRef = useRef(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const caretRef = useRef<HTMLSpanElement>(null);
  const { setFocusMode } = useFocusMode();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const resetSession = useCallback(() => {
    const next = createTypingSession(targetText, duration);
    sessionRef.current = next;
    setSession(next);
    resultIdRef.current = newResultId();
    submittedRef.current = false;
    setSaving(false);
    setSaveError(null);
    inputRef.current?.focus();
  }, [duration, targetText]);

  useEffect(() => {
    resetSession();
    return () => setFocusMode(false);
  }, [resetSession, setFocusMode]);

  const createResult = useCallback((finished: TypingSessionState): CompletedTypingSession => {
    const metrics = getTypingMetrics(finished);
    return {
      clientResultId: resultIdRef.current,
      mode,
      ...(testType ? { testType } : {}),
      ...(lessonId ? { lessonId } : {}),
      ...(promptId ? { promptId } : {}),
      ...(practiceSessionId ? { practiceSessionId, targetText } : {}),
      ...(customText ? { customText } : {}),
      ...(mode === "timed" ? { durationSeconds } : {}),
      ...(mode === "word-count" ? { wordCount } : {}),
      endReason: finished.status === "expired" ? "timeout" : "complete",
      targetLength: finished.targetCharacters.length,
      totalTypedCharacters: metrics.totalTypedCharacters,
      correctKeystrokes: metrics.correctKeystrokes,
      incorrectKeystrokes: metrics.incorrectKeystrokes,
      uncorrectedErrors: metrics.uncorrectedErrors,
      elapsedMs: Math.round(metrics.elapsedMs),
      grossWpm: metrics.grossWpm,
      netWpm: metrics.netWpm,
      accuracy: metrics.accuracy,
      wpmSamples: finished.wpmSamples,
      bigramTimings: finished.bigramTimings,
      inputEvents: finished.inputEvents.map((event) => event.kind === "character"
        ? { kind: "character" as const, character: event.character, elapsedMs: Math.round(event.elapsedMs) }
        : { kind: "backspace" as const, elapsedMs: Math.round(event.elapsedMs) }),
    };
  }, [customText, durationSeconds, lessonId, mode, practiceSessionId, promptId, testType, targetText, wordCount]);

  const saveResult = useCallback(async (finished: TypingSessionState) => {
    if (!onCompleteRef.current || submittedRef.current) return;
    submittedRef.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      await onCompleteRef.current(createResult(finished));
    } catch (error) {
      submittedRef.current = false;
      setSaveError(error instanceof Error ? error.message : "The result could not be saved.");
    } finally {
      setSaving(false);
    }
  }, [createResult]);

  const applyUpdate = useCallback((transform: (current: TypingSessionState) => TypingSessionState) => {
    const current = sessionRef.current;
    const next = transform(current);
    if (next === current) return;
    sessionRef.current = next;
    setSession(next);
    if (!isTypingSessionFinished(current) && isTypingSessionFinished(next)) void saveResult(next);
  }, [saveResult]);

  useEffect(() => {
    if (session.status !== "running") return;
    const interval = window.setInterval(() => applyUpdate((current) => tickTypingSession(current, performance.now())), 100);
    return () => window.clearInterval(interval);
  }, [applyUpdate, session.status]);

  useEffect(() => {
    setFocusMode(session.status === "running");
  }, [session.status, setFocusMode]);

  useLayoutEffect(() => {
    if (session.status === "ready" || !caretRef.current || !viewportRef.current) return;
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    caretRef.current.scrollIntoView?.({ block: "nearest", inline: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
  }, [session.typedCharacters.length, session.status]);

  const handleKey = useCallback((key: string) => {
    applyUpdate((current) => applyTypingKey(current, key, performance.now()));
  }, [applyUpdate]);

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.nativeEvent.isComposing || composingRef.current) {
      event.preventDefault();
      return;
    }
    if (event.key === "Backspace") {
      event.preventDefault();
      handleKey("Backspace");
      return;
    }
    if (Array.from(event.key).length === 1) {
      event.preventDefault();
      handleKey(event.key);
    }
  };

  const metrics = getTypingMetrics(session);
  const nextCharacter = session.targetCharacters[session.typedCharacters.length];
  const remaining = metrics.remainingSeconds === null ? null : Math.ceil(metrics.remainingSeconds);
  const completeLabel = session.status === "expired" ? "Time is up" : session.status === "completed" ? "Session complete" : "Session stopped";

  return <section className="mx-auto w-full max-w-5xl" aria-label="Typing session">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div><p className="text-xs font-extrabold uppercase tracking-[0.14em] text-mint-700">{mode === "assessment" ? "Lesson check" : mode === "practice" ? "Smart practice" : "Typing test"}</p><h2 className="mt-1 font-display text-xl font-extrabold tracking-[-0.04em] text-ink">{title ?? (mode === "timed" ? `${duration} second test` : mode === "word-count" ? `${wordCount} word test` : "Type the passage")}</h2></div>
      {onExit && <Button variant="ghost" size="sm" onClick={() => { applyUpdate((current) => cancelTypingSession(current, performance.now())); setFocusMode(false); onExit(); }}><ArrowLeft size={15} /> Exit</Button>}
    </div>

    <div className="rounded-3xl border border-line bg-white p-4 shadow-soft sm:p-7">
      <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Gross WPM" value={formatNumber(metrics.grossWpm)} />
        <Stat label="Net WPM" value={formatNumber(metrics.netWpm)} emphasis />
        <Stat label="Accuracy" value={`${formatNumber(metrics.accuracy)}%`} />
        <Stat label="Remaining" value={remaining === null ? "—" : `${remaining}s`} />
      </div>

      <div className="mb-2 flex items-center justify-between text-xs text-muted"><span>Text progress</span><span>{Math.round(metrics.progress * 100)}%</span></div>
      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-canvas" role="progressbar" aria-label="Text progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(metrics.progress * 100)}><div className="h-full rounded-full bg-mint-500 transition-[width] duration-150" style={{ width: `${metrics.progress * 100}%` }} /></div>

      <div
        ref={viewportRef}
        onClick={() => inputRef.current?.focus()}
        className="relative max-h-48 min-h-36 overflow-y-auto rounded-2xl border border-line bg-[#fbfdfc] px-4 py-5 sm:px-6 sm:py-6"
      >
        <textarea
          ref={inputRef}
          aria-label="Typing input"
          className="absolute left-1 top-1 size-px resize-none overflow-hidden opacity-0"
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          value=""
          onKeyDown={handleKeyDown}
          onPaste={(event) => event.preventDefault()}
          onCompositionStart={() => { composingRef.current = true; }}
          onCompositionEnd={() => { composingRef.current = false; if (inputRef.current) inputRef.current.value = ""; }}
          onChange={(event) => { event.currentTarget.value = ""; }}
        />
        <p className="whitespace-pre-wrap break-words font-mono text-[15px] leading-8 tracking-[0.015em] sm:text-base" aria-label="Text to type">
          {session.targetCharacters.map((character, index) => {
            const typed = session.typedCharacters[index];
            const isCaret = index === session.typedCharacters.length && !isTypingSessionFinished(session);
            return <span
              key={`${index}-${character}`}
              ref={isCaret ? caretRef : undefined}
              aria-label={typed ? (typed.correct ? "correct" : "incorrect") : isCaret ? "current character" : undefined}
              className={typed ? typed.correct ? "text-mint-700" : "rounded-sm text-red-600 underline decoration-red-500 decoration-2 underline-offset-4" : isCaret ? "rounded-sm bg-mint-100 text-ink ring-2 ring-mint-100" : "text-[#9aabaa]"}
            >{character === " " ? "\u00a0" : character}</span>;
          })}
        </p>
        {session.status === "ready" && <p className="mt-3 text-xs text-muted">Click the text, then type. Paste is disabled.</p>}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted" aria-label="Keystroke counts">
        <span>Correct {metrics.correctKeystrokes} · Incorrect {metrics.incorrectKeystrokes} · Uncorrected {metrics.uncorrectedErrors}</span>
        <span>{session.bigramTimings.length} bigram timings · {session.wpmSamples.length} WPM samples</span>
      </div>

      {isTypingSessionFinished(session) && <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-mint-50 px-4 py-3" role="status">
        <p className="text-sm font-bold text-mint-700">{saving ? "Saving your result…" : saveError ? saveError : completeLabel}</p>
        <div className="flex gap-2">{saveError && <Button size="sm" variant="secondary" onClick={() => void saveResult(session)}>Retry saving</Button>}<Button size="sm" variant="outline" onClick={resetSession}><RotateCcw size={14} /> Try again</Button></div>
      </div>}
    </div>

    <div className={session.status === "running" ? "mt-4 opacity-55 transition-opacity duration-300" : "mt-4 transition-opacity duration-300"}>
      <VirtualKeyboard activeKey={nextCharacter} onKeyPress={(key) => { inputRef.current?.focus(); handleKey(key); }} />
    </div>
  </section>;
}

function Stat({ label, value, emphasis }: { label: string; value: string; emphasis?: boolean }) {
  return <div className="rounded-xl bg-canvas/80 px-3 py-2.5"><p className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted">{label}</p><p className={`mt-0.5 font-display text-lg font-extrabold tracking-tight ${emphasis ? "text-mint-700" : "text-ink"}`}>{value}</p></div>;
}
