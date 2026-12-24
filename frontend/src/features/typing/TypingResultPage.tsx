import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useGuestSession } from "@/hooks/useGuestSession";
import { getTypingAnalysis, getTypingResult } from "@/services/api";

function typeLabel(type: string) {
  return type === "WORD_COUNT" ? "Word count" : type.charAt(0) + type.slice(1).toLowerCase();
}

function durationLabel(elapsedMs: number) {
  if (elapsedMs > 0 && elapsedMs < 1_000) return "<1s";
  const totalSeconds = Math.round(elapsedMs / 1_000);
  return totalSeconds < 60 ? `${totalSeconds}s` : `${Math.floor(totalSeconds / 60)}m ${String(totalSeconds % 60).padStart(2, "0")}s`;
}

export function TypingResultPage() {
  const { resultId = "" } = useParams();
  const location = useLocation();
  const guest = useGuestSession();
  const result = useQuery({ queryKey: ["typing-result", resultId], queryFn: () => getTypingResult(resultId), enabled: guest.isSuccess && Boolean(resultId) });
  const analysis = useQuery({ queryKey: ["typing-analysis"], queryFn: getTypingAnalysis, enabled: guest.isSuccess });

  if (!guest.isSuccess || result.isPending) return <ResultMessage title="Loading your result…" detail="Fetching the saved result and its per-second samples." />;
  if (result.isError || !result.data) return <ResultMessage title="Result unavailable" detail={result.error?.message ?? "This result could not be found."} />;

  const saved = result.data;
  const chartPoints = saved.samples.map((sample, index) => ({
    ...sample,
    x: saved.samples.length === 1 ? 320 : 24 + (index / (saved.samples.length - 1)) * 592,
  }));
  const maxWpm = Math.max(10, ...saved.samples.map((sample) => sample.wpm));
  const path = chartPoints.map((sample, index) => `${index ? "L" : "M"} ${sample.x.toFixed(1)} ${(178 - (sample.wpm / maxWpm) * 145).toFixed(1)}`).join(" ");
  const weakKeys = (saved.keyPerformance ?? []).filter((item) => item.incorrectCount > 0).sort((a, b) => b.incorrectCount - a.incorrectCount).slice(0, 8);
  const testHref = saved.mode === "PRACTICE"
    ? "/practice"
    : `/test?mode=${saved.mode === "WORD_COUNT" ? "word-count" : "timed"}&type=${saved.testType}&duration=${saved.durationSeconds ?? 60}&wordCount=${saved.wordCount ?? 25}`;

  return <main className="mx-auto max-w-6xl px-5 py-9 sm:px-8 lg:px-10 lg:py-12">
    <Link to="/test/history" className="inline-flex items-center gap-1.5 text-sm font-semibold text-mint-700 hover:underline"><ArrowLeft size={15} /> Test history</Link>
      <div className="mb-7 mt-5 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-extrabold uppercase tracking-[0.14em] text-mint-700">Saved result · {typeLabel(saved.testType)}</p><h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.055em] text-ink">Your typing snapshot</h1><p className="mt-2 text-sm text-muted">{saved.createdAt ? new Date(saved.createdAt).toLocaleString() : "Recent test"} · {durationLabel(saved.elapsedMs)}</p></div><div className="flex gap-2"><Button asChild variant="secondary"><Link to={testHref} state={saved.testType === "CUSTOM" ? { retryCustomText: (location.state as { retryCustomText?: string } | null)?.retryCustomText } : undefined}>Retry this test <ArrowRight size={15} /></Link></Button><Button asChild><Link to="/test">New test</Link></Button></div></div>

    <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Typing results">
      <Metric label="Gross WPM" value={saved.grossWpm.toFixed(1)} />
      <Metric label="Net WPM" value={saved.netWpm.toFixed(1)} emphasis />
      <Metric label="Accuracy" value={`${saved.accuracy.toFixed(1)}%`} />
      <Metric label="Total errors" value={`${saved.incorrectKeystrokes}`} detail={`${saved.uncorrectedErrors} uncorrected`} />
    </section>

    <section className="mt-5 grid gap-5 lg:grid-cols-[1.35fr_.65fr]">
      <article className="rounded-3xl border border-line bg-white p-5 shadow-card sm:p-7"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-[0.12em] text-mint-700">Performance over time</p><h2 className="mt-1 font-display text-xl font-extrabold text-ink">Per-second net WPM</h2></div><span className="rounded-full bg-canvas px-3 py-1 text-xs font-bold text-muted">{saved.samples.length} samples</span></div>
        {saved.samples.length ? <div className="mt-5 overflow-hidden rounded-2xl bg-[#f8fbf9] p-2"><svg viewBox="0 0 640 215" role="img" aria-label={`Per-second net WPM chart with ${saved.samples.length} actual samples`} className="h-56 w-full"><line x1="24" y1="178" x2="616" y2="178" stroke="#cad8d1" strokeWidth="1" /><line x1="24" y1="33" x2="24" y2="178" stroke="#cad8d1" strokeWidth="1" /><path d={path} fill="none" stroke="#16936d" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />{chartPoints.map((point) => <circle key={point.second} cx={point.x} cy={178 - (point.wpm / maxWpm) * 145} r="3.5" fill="#16936d"><title>{`Second ${point.second}: ${point.wpm.toFixed(1)} WPM`}</title></circle>)}<text x="25" y="202" fill="#677a71" fontSize="10">0s</text><text x="600" y="202" fill="#677a71" fontSize="10">{saved.samples.at(-1)?.second}s</text><text x="29" y="27" fill="#677a71" fontSize="10">{maxWpm.toFixed(0)} WPM</text></svg></div> : <p className="mt-5 rounded-2xl bg-canvas p-5 text-sm text-muted">This test ended before a full second elapsed, so it has no per-second samples to graph.</p>}
      </article>

      <article className="rounded-3xl border border-line bg-white p-5 shadow-card sm:p-7"><p className="text-xs font-extrabold uppercase tracking-[0.12em] text-mint-700">Personal best</p><h2 className="mt-1 font-display text-xl font-extrabold text-ink">{saved.personalBest?.isNewBest ? "New best for this setup" : "Compared with your best"}</h2>{saved.personalBest?.previous ? <div className="mt-5 rounded-2xl bg-canvas p-4"><p className="text-xs font-bold text-muted">Previous best net WPM</p><p className="mt-1 font-display text-3xl font-extrabold text-ink">{saved.personalBest.previous.netWpm.toFixed(1)}</p><p className={`mt-2 text-sm font-semibold ${(saved.personalBest.netWpmDifference ?? 0) >= 0 ? "text-mint-700" : "text-[#a44b46]"}`}>{(saved.personalBest.netWpmDifference ?? 0) >= 0 ? "+" : ""}{saved.personalBest.netWpmDifference?.toFixed(1)} WPM</p></div> : <p className="mt-5 rounded-2xl bg-mint-50 p-4 text-sm leading-6 text-mint-800">Your first saved result for this test setup is your personal best.</p>}<p className="mt-4 text-xs text-muted">{saved.correctKeystrokes} correct keystrokes · {saved.totalTypedCharacters} total evaluated</p></article>
    </section>

    <section className="mt-5 grid gap-5 lg:grid-cols-2">
      <InsightCard title="Weak keys in this test" detail="Expected keys with incorrect attempts, counted from the saved keystroke stream." empty="No incorrect keys in this result.">{weakKeys.map((item) => <span key={item.key} className="rounded-xl border border-[#f1d5d0] bg-[#fff7f5] px-3 py-2 font-mono text-sm font-bold text-[#a34841]">{item.key === " " ? "space" : item.key}<span className="ml-2 font-sans text-[10px] font-semibold">{item.incorrectCount} miss{item.incorrectCount === 1 ? "" : "es"}</span></span>)}</InsightCard>
      <InsightCard title="Slow combinations" detail="Pairs with an average interval of at least 250 ms across your saved tests." empty={analysis.isError ? "Your bigram analysis could not load. Try refreshing this result." : analysis.isPending ? "Loading your bigram history…" : "No slow combinations found yet. Complete more tests to build this analysis."}>{(analysis.data?.slowBigrams ?? []).slice(0, 8).map((pair) => <span key={`${pair.previousKey}-${pair.currentKey}`} className="rounded-xl border border-line bg-canvas px-3 py-2 font-mono text-sm font-bold text-ink">{pair.previousKey}{pair.currentKey}<span className="ml-2 font-sans text-[10px] font-semibold text-muted">{Math.round(pair.averageIntervalMs)} ms · {pair.accuracy.toFixed(0)}%</span></span>)}</InsightCard>
    </section>

    {analysis.data?.weakKeys.length ? <Link to="/practice" className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-mint-100 bg-mint-50 p-4 text-sm font-semibold text-mint-800"><span className="flex items-center gap-2"><Sparkles size={16} /> Your saved attempts have practice targets ready.</span><span className="inline-flex items-center gap-1">Open Practice <ArrowRight size={14} /></span></Link> : null}
  </main>;
}

function Metric({ label, value, detail, emphasis }: { label: string; value: string; detail?: string; emphasis?: boolean }) {
  return <article className="rounded-2xl border border-line bg-white px-4 py-3 shadow-card"><p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-muted">{label}</p><p className={`mt-1 font-display text-2xl font-extrabold ${emphasis ? "text-mint-700" : "text-ink"}`}>{value}</p>{detail && <p className="mt-0.5 text-xs text-muted">{detail}</p>}</article>;
}

function InsightCard({ title, detail, empty, children }: { title: string; detail: string; empty: string; children: ReactNode }) {
  const hasChildren = Array.isArray(children) ? children.length > 0 : Boolean(children);
  return <article className="rounded-3xl border border-line bg-white p-5 shadow-card sm:p-7"><h2 className="font-display text-lg font-extrabold text-ink">{title}</h2><p className="mt-1 text-xs leading-5 text-muted">{detail}</p>{hasChildren ? <div className="mt-4 flex flex-wrap gap-2">{children}</div> : <p className="mt-4 rounded-xl bg-canvas p-3 text-sm text-muted">{empty}</p>}</article>;
}

function ResultMessage({ title, detail }: { title: string; detail: string }) {
  return <div className="mx-auto max-w-5xl px-5 py-12"><div className="rounded-2xl border border-line bg-white p-6 shadow-card"><h1 className="font-display text-xl font-bold text-ink">{title}</h1><p className="mt-2 text-sm text-muted">{detail}</p><Button asChild variant="secondary" className="mt-5"><Link to="/test">Back to Test</Link></Button></div></div>;
}
