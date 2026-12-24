import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Check, LockKeyhole, Sparkles } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { TypingSession, type CompletedTypingSession } from "@/components/typing/TypingSession";
import { useGuestSession } from "@/hooks/useGuestSession";
import { createPracticeSession, getPracticeRecommendations, submitTypingResult, type PracticeSessionData, type PracticeStage } from "@/services/api";

const stageOrder: Exclude<PracticeStage, "CUSTOM">[] = ["KEYS", "COMBINATIONS", "WORDS", "SENTENCES", "ASSESSMENT"];

export function PracticePage() {
  const guest = useGuestSession();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [activeSession, setActiveSession] = useState<PracticeSessionData | null>(null);
  const [customText, setCustomText] = useState("");
  const recommendations = useQuery({ queryKey: ["practice-recommendations"], queryFn: getPracticeRecommendations, enabled: guest.isSuccess });
  const start = useMutation({ mutationFn: (stage: PracticeStage) => createPracticeSession(stage, stage === "CUSTOM" ? customText : undefined), onSuccess: setActiveSession });

  async function finishPractice(result: CompletedTypingSession) {
    const saved = await submitTypingResult(result);
    setActiveSession(null);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["practice-recommendations"] }),
      queryClient.invalidateQueries({ queryKey: ["practice-sessions"] }),
      queryClient.invalidateQueries({ queryKey: ["typing-analysis"] }),
    ]);
    navigate(`/test/results/${saved.id}`);
  }

  if (!guest.isSuccess || recommendations.isPending) return <PracticeMessage title="Loading your practice studio…" detail="Checking saved typing results for useful drills." />;
  if (recommendations.isError) return <PracticeMessage title="Practice recommendations unavailable" detail={recommendations.error.message} />;
  const data = recommendations.data;
  const selectedIndex = activeSession ? stageOrder.indexOf(activeSession.stage as Exclude<PracticeStage, "CUSTOM">) : -1;

  return <main className="mx-auto max-w-6xl px-5 py-9 sm:px-8 lg:px-10 lg:py-12">
    <div className="mb-7"><p className="text-xs font-extrabold uppercase tracking-[0.14em] text-mint-700">Practice studio</p><h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.055em] text-ink">Turn your results into better habits.</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted">Drills use saved key accuracy and bigram timings. Complete them in order; you can also bring your own passage.</p></div>

    {activeSession ? <section className="mb-8"><div className="mb-4 flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-mint-100 bg-mint-50 p-4"><div><p className="text-xs font-extrabold uppercase tracking-[0.12em] text-mint-700">{activeSession.stage === "CUSTOM" ? "Custom" : `Step ${selectedIndex + 1} of 5`}</p><h2 className="mt-1 font-display text-xl font-extrabold text-ink">{activeSession.stage === "CUSTOM" ? "Your custom passage" : activeSession.stage.charAt(0) + activeSession.stage.slice(1).toLowerCase()}</h2></div><Button variant="ghost" onClick={() => setActiveSession(null)}>Exit drill</Button></div><TypingSession key={activeSession.id} mode="practice" testType="PRACTICE" practiceSessionId={activeSession.id} targetText={activeSession.targetText} title="Focused practice" onComplete={finishPractice} onExit={() => setActiveSession(null)} /></section> : <>
      <section aria-label="Practice progression" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{data.stages.map((stage) => <article key={stage.id} className={`rounded-2xl border p-4 shadow-card ${stage.unlocked ? "border-line bg-white" : "border-line/70 bg-white/70"}`}><div className="flex items-center justify-between"><span className="grid size-8 place-items-center rounded-xl bg-mint-50 text-mint-700">{stage.completed ? <Check size={16} /> : stage.unlocked ? <span className="text-xs font-extrabold">{stage.order}</span> : <LockKeyhole size={14} />}</span><span className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-muted">{stage.completed ? "Done" : stage.unlocked ? "Ready" : "Locked"}</span></div><h2 className="mt-4 font-display text-base font-extrabold text-ink">{stage.title}</h2><p className="mt-2 min-h-[4.5rem] text-xs leading-5 text-muted">{stage.rationale}</p><Button className="mt-4 w-full" size="sm" variant={stage.unlocked ? "secondary" : "outline"} disabled={!stage.unlocked || start.isPending} onClick={() => start.mutate(stage.id)}>{stage.completed ? "Practice again" : "Start drill"}</Button></article>)}</section>

      <section className="mt-6 grid gap-5 lg:grid-cols-[1fr_.85fr]">
        <article className="rounded-3xl border border-line bg-white p-5 shadow-card sm:p-7"><div className="flex items-center gap-2"><Sparkles size={17} className="text-mint-700" /><h2 className="font-display text-xl font-extrabold text-ink">Your current targets</h2></div>{data.analysis.resultCount ? <><p className="mt-2 text-sm text-muted">Built from {data.analysis.resultCount} saved typing session{data.analysis.resultCount === 1 ? "" : "s"}.</p><div className="mt-4 grid gap-4 sm:grid-cols-2"><InsightList title="Keys to revisit" values={data.analysis.weakKeys.slice(0, 5).map((item) => `${item.key === " " ? "space" : item.key} · ${item.incorrectCount} misses`)} /><InsightList title="Repeated errors" values={data.analysis.repeatedErrors.slice(0, 5).map((item) => `${item.key === " " ? "space" : item.key} · ${item.incorrectCount} misses`)} /><InsightList title="Slow combinations" values={data.analysis.slowBigrams.slice(0, 5).map((item) => `${item.previousKey}${item.currentKey} · ${Math.round(item.averageIntervalMs)} ms`)} /><InsightList title="Low-accuracy combinations" values={data.analysis.lowAccuracyBigrams.slice(0, 5).map((item) => `${item.previousKey}${item.currentKey} · ${item.accuracy.toFixed(0)}% accuracy`)} /><InsightList title="Punctuation" values={data.analysis.weakPunctuation.map((item) => `${item.key} · ${item.accuracy.toFixed(0)}% accuracy`)} /><InsightList title="Numbers" values={data.analysis.weakNumbers.map((item) => `${item.key} · ${item.accuracy.toFixed(0)}% accuracy`)} /></div></> : <p className="mt-3 rounded-xl bg-canvas p-4 text-sm leading-6 text-muted">There are no saved tests yet. Complete a test to base your drills on your own typing accuracy and key timing.</p>}</article>
        <article className="rounded-3xl border border-line bg-white p-5 shadow-card sm:p-7"><h2 className="font-display text-xl font-extrabold text-ink">Custom practice</h2><p className="mt-2 text-sm leading-6 text-muted">Type any short passage you want to work on. The text is not stored with your practice result.</p><label className="mt-4 grid gap-2 text-xs font-bold text-muted">Passage<textarea rows={5} maxLength={2_000} value={customText} onChange={(event) => setCustomText(event.target.value)} placeholder="Enter at least 10 characters…" className="resize-y rounded-xl border border-line bg-canvas px-3 py-2.5 font-mono text-sm font-normal leading-6 text-ink outline-none focus:border-mint-500 focus:ring-4 focus:ring-mint-50" /></label><div className="mt-3 flex items-center justify-between gap-3"><span className="text-xs text-muted">{customText.length}/2,000 characters</span><Button disabled={customText.trim().length < 10 || start.isPending} onClick={() => start.mutate("CUSTOM")}>Start custom practice <ArrowRight size={14} /></Button></div></article>
      </section>
      {start.isError && <p className="mt-4 rounded-xl border border-[#f1d5d0] bg-[#fff7f5] p-3 text-sm text-[#a34841]" role="alert">{start.error.message}</p>}
      <div className="mt-6"><Button asChild variant="ghost"><Link to="/test/history">Review test history <ArrowRight size={14} /></Link></Button></div>
    </>}
  </main>;
}

function InsightList({ title, values }: { title: string; values: string[] }) {
  return <div><p className="text-xs font-extrabold uppercase tracking-[0.1em] text-mint-700">{title}</p>{values.length ? <ul className="mt-2 space-y-1.5">{values.map((value) => <li key={value} className="rounded-lg bg-canvas px-2.5 py-2 text-xs font-semibold text-ink">{value}</li>)}</ul> : <p className="mt-2 text-xs text-muted">Nothing flagged yet.</p>}</div>;
}

function PracticeMessage({ title, detail }: { title: string; detail: string }) {
  return <div className="mx-auto max-w-5xl px-5 py-12"><div className="rounded-2xl border border-line bg-white p-6 shadow-card"><h1 className="font-display text-xl font-bold text-ink">{title}</h1><p className="mt-2 text-sm text-muted">{detail}</p><Button asChild variant="secondary" className="mt-5"><Link to="/test">Go to Test</Link></Button></div></div>;
}
