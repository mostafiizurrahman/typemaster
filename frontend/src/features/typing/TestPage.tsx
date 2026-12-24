import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2 } from "lucide-react";
import { TypingSession, type CompletedTypingSession } from "@/components/typing/TypingSession";
import { useGuestSession } from "@/hooks/useGuestSession";
import { getTypingTestPrompt, submitTypingResult, type SavedTypingResult } from "@/services/api";

export function TestPage() {
  const guest = useGuestSession();
  const [duration, setDuration] = useState(60);
  const [saved, setSaved] = useState<SavedTypingResult | null>(null);
  const [sessionId, setSessionId] = useState(0);
  const prompt = useQuery({ queryKey: ["typing-prompt"], queryFn: getTypingTestPrompt, enabled: guest.isSuccess });
  const durations = prompt.data?.durationOptions ?? [15, 30, 60, 120];

  async function saveResult(result: CompletedTypingSession) {
    const stored = await submitTypingResult(result);
    setSaved(stored);
  }

  return <div className="mx-auto max-w-7xl px-5 py-9 sm:px-8 lg:px-10 lg:py-12">
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-extrabold uppercase tracking-[0.14em] text-mint-700">Typing test</p><h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.055em] text-ink">A focused minute for your fingers.</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted">Your clock starts with the first character. Backspace is available; paste and control keys are not counted.</p></div><label className="flex items-center gap-2 text-xs font-bold text-muted">Duration<select value={duration} onChange={(event) => { setDuration(Number(event.target.value)); setSaved(null); setSessionId((id) => id + 1); }} className="rounded-xl border border-line bg-white px-3 py-2.5 text-sm font-bold text-ink outline-none focus:border-mint-500 focus:ring-4 focus:ring-mint-50">{durations.map((seconds) => <option key={seconds} value={seconds}>{seconds} seconds</option>)}</select></label></div>
    {(!guest.isSuccess || prompt.isPending) && <div className="mx-auto max-w-5xl rounded-2xl border border-line bg-white p-5 text-sm text-muted">{guest.isError ? `Guest session unavailable: ${guest.error.message}` : prompt.isError ? `Typing test unavailable: ${prompt.error.message}` : "Connecting your guest session…"}</div>}
    {guest.isSuccess && prompt.data && <TypingSession key={`${duration}-${sessionId}`} mode="timed" promptId={prompt.data.id} durationSeconds={duration} targetText={prompt.data.text} title={`${duration} second test`} onComplete={saveResult} />}
    {saved && <div className="mx-auto mt-5 flex max-w-5xl items-start gap-3 rounded-2xl border border-mint-100 bg-mint-50 p-4" role="status"><CheckCircle2 size={19} className="mt-0.5 shrink-0 text-mint-700" /><div><p className="font-bold text-ink">Result saved</p><p className="mt-1 text-sm text-muted">{saved.netWpm.toFixed(1)} net WPM · {saved.accuracy.toFixed(1)}% accuracy · {saved.samples.length} WPM samples · {saved.bigramTimings.length} bigram timings.</p></div></div>}
  </div>;
}
