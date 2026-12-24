import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, History } from "lucide-react";
import { TypingSession, type CompletedTypingSession } from "@/components/typing/TypingSession";
import { useGuestSession } from "@/hooks/useGuestSession";
import { getTypingTestPrompt, submitTypingResult, type TestContentType } from "@/services/api";

type TestMode = "timed" | "word-count";
const contentOptions: Array<{ value: Exclude<TestContentType, "WORD_COUNT">; label: string }> = [
  { value: "PARAGRAPH", label: "Paragraph" },
  { value: "QUOTE", label: "Quote" },
  { value: "CUSTOM", label: "Custom text" },
  { value: "NUMBERS", label: "Numbers" },
  { value: "PUNCTUATION", label: "Punctuation" },
  { value: "MIXED", label: "Mixed content" },
];

export function TestPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const guest = useGuestSession();
  const [mode, setMode] = useState<TestMode>(() => searchParams.get("mode") === "word-count" ? "word-count" : "timed");
  const [contentType, setContentType] = useState<Exclude<TestContentType, "WORD_COUNT">>(() => {
    const requested = searchParams.get("type");
    return contentOptions.find((option) => option.value === requested)?.value ?? "PARAGRAPH";
  });
  const [duration, setDuration] = useState(() => [15, 30, 60, 120].includes(Number(searchParams.get("duration"))) ? Number(searchParams.get("duration")) : 60);
  const [wordCount, setWordCount] = useState(() => [10, 25, 50, 100].includes(Number(searchParams.get("wordCount"))) ? Number(searchParams.get("wordCount")) : 25);
  const [customText, setCustomText] = useState(() => (location.state as { retryCustomText?: string } | null)?.retryCustomText ?? "");
  const [sessionKey, setSessionKey] = useState(0);
  const promptType: TestContentType = mode === "word-count" ? "WORD_COUNT" : contentType;
  const prompt = useQuery({
    queryKey: ["typing-prompt", promptType, wordCount],
    queryFn: () => getTypingTestPrompt(promptType, mode === "word-count" ? wordCount : undefined),
    enabled: guest.isSuccess && contentType !== "CUSTOM",
  });
  const targetText = contentType === "CUSTOM" && mode === "timed" ? customText : prompt.data?.text ?? "";

  async function saveResult(result: CompletedTypingSession) {
    const saved = await submitTypingResult(result);
    navigate(`/test/results/${saved.id}`, { state: result.customText ? { retryCustomText: result.customText } : undefined });
  }

  function restartWith(next: () => void) {
    next();
    setSessionKey((key) => key + 1);
  }

  const isCustomInvalid = mode === "timed" && contentType === "CUSTOM" && customText.trim().length < 10;
  const promptUnavailable = mode === "word-count" || contentType !== "CUSTOM" ? prompt.isError : false;

  return <div className="mx-auto max-w-7xl px-5 py-9 sm:px-8 lg:px-10 lg:py-12">
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-xs font-extrabold uppercase tracking-[0.14em] text-mint-700">Typing test</p><h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.055em] text-ink">Choose a test and settle into a rhythm.</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted">Your clock starts with the first character. Backspace is available; paste and control keys are not counted.</p></div>
      <Link to="/test/history" className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5 text-sm font-bold text-ink hover:border-mint-500"><History size={16} /> Test history <ArrowRight size={14} /></Link>
    </div>

    <section className="mb-5 grid gap-3 rounded-2xl border border-line bg-white p-4 shadow-card sm:grid-cols-2 lg:grid-cols-4" aria-label="Test options">
      <label className="grid gap-1.5 text-xs font-bold text-muted">Test mode<select value={mode} onChange={(event) => restartWith(() => setMode(event.target.value as TestMode))} className="rounded-xl border border-line bg-canvas px-3 py-2.5 text-sm font-bold text-ink"><option value="timed">Timed test</option><option value="word-count">Word count</option></select></label>
      {mode === "timed" ? <>
        <label className="grid gap-1.5 text-xs font-bold text-muted">Passage type<select value={contentType} onChange={(event) => restartWith(() => setContentType(event.target.value as Exclude<TestContentType, "WORD_COUNT">))} className="rounded-xl border border-line bg-canvas px-3 py-2.5 text-sm font-bold text-ink">{contentOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
        <label className="grid gap-1.5 text-xs font-bold text-muted">Duration<select value={duration} onChange={(event) => restartWith(() => setDuration(Number(event.target.value)))} className="rounded-xl border border-line bg-canvas px-3 py-2.5 text-sm font-bold text-ink">{(prompt.data?.durationOptions ?? [15, 30, 60, 120]).map((seconds) => <option key={seconds} value={seconds}>{seconds} seconds</option>)}</select></label>
      </> : <label className="grid gap-1.5 text-xs font-bold text-muted">Words<select value={wordCount} onChange={(event) => restartWith(() => setWordCount(Number(event.target.value)))} className="rounded-xl border border-line bg-canvas px-3 py-2.5 text-sm font-bold text-ink">{(prompt.data?.wordCountOptions ?? [10, 25, 50, 100]).map((count) => <option key={count} value={count}>{count} words</option>)}</select></label>}
      <div className="self-end pb-2 text-xs leading-5 text-muted">{mode === "timed" ? "Finish the passage or type until time runs out." : "The test ends after the selected number of words."}</div>
    </section>

    {mode === "timed" && contentType === "CUSTOM" && <label className="mb-5 grid gap-2 rounded-2xl border border-line bg-white p-4 text-xs font-bold text-muted shadow-card">Custom passage <textarea value={customText} onChange={(event) => setCustomText(event.target.value.slice(0, 2_000))} rows={4} maxLength={2_000} placeholder="Paste or write 10 to 2,000 characters for this test…" className="resize-y rounded-xl border border-line bg-canvas px-3 py-2.5 font-mono text-sm font-normal leading-6 text-ink outline-none focus:border-mint-500 focus:ring-4 focus:ring-mint-50" /><span className="font-normal">{customText.length}/2,000 characters. This passage is checked for the result, then discarded by the API.</span></label>}

    {!guest.isSuccess && <div className="mx-auto max-w-5xl rounded-2xl border border-line bg-white p-5 text-sm text-muted">{guest.isError ? `Guest session unavailable: ${guest.error.message}` : "Connecting your guest session…"}</div>}
    {guest.isSuccess && promptUnavailable && <div className="mx-auto max-w-5xl rounded-2xl border border-[#f2dfbf] bg-[#fff9ef] p-5 text-sm text-[#73572a]">{prompt.error?.message ?? "This test prompt could not be loaded."}</div>}
    {guest.isSuccess && contentType === "CUSTOM" && mode === "timed" && isCustomInvalid && <p className="mb-3 text-sm text-muted">Add at least 10 characters to start a custom test.</p>}
    {guest.isSuccess && targetText && !promptUnavailable && !isCustomInvalid && <TypingSession
      key={`${mode}-${contentType}-${duration}-${wordCount}-${sessionKey}`}
      mode={mode}
      testType={mode === "word-count" ? "WORD_COUNT" : contentType}
      durationSeconds={mode === "timed" ? duration : undefined}
      wordCount={mode === "word-count" ? wordCount : undefined}
      customText={contentType === "CUSTOM" && mode === "timed" ? customText.trim().normalize("NFC") : undefined}
      promptId={contentType !== "CUSTOM" || mode === "word-count" ? prompt.data?.id : undefined}
      targetText={targetText.trim().normalize("NFC")}
      title={mode === "timed" ? `${duration} second ${contentOptions.find((item) => item.value === contentType)?.label.toLowerCase() ?? "test"}` : `${wordCount} word test`}
      onComplete={saveResult}
    />}
  </div>;
}
