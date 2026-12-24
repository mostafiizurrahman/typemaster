import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, CircleAlert, Hand } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { TypingSession, type CompletedTypingSession } from "@/components/typing/TypingSession";
import { useGuestSession } from "@/hooks/useGuestSession";
import { completeLesson, getLesson, startLesson, submitTypingResult, type LessonCompletion } from "@/services/api";

type SectionName = "Learn" | "Practice" | "Check";

export function LessonPage() {
  const { lessonId = "" } = useParams();
  const guest = useGuestSession();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["lesson", lessonId], queryFn: () => getLesson(lessonId), enabled: guest.isSuccess && Boolean(lessonId) });
  const [section, setSection] = useState<SectionName>("Learn");
  const [checkOutcome, setCheckOutcome] = useState<LessonCompletion | null>(null);
  const startedRef = useRef(false);
  const startMutation = useMutation({ mutationFn: () => startLesson(lessonId), onSuccess: () => queryClient.invalidateQueries({ queryKey: ["courses"] }) });

  useEffect(() => { startedRef.current = false; setCheckOutcome(null); setSection("Learn"); }, [lessonId]);
  useEffect(() => {
    if (query.data?.unlocked && query.data.progress.status === "LOCKED" && !startedRef.current) {
      startedRef.current = true;
      startMutation.mutate();
    }
  }, [query.data, startMutation]);

  if (query.isPending) return <LessonMessage title="Loading lesson…" />;
  if (query.isError) return <LessonMessage title="Lesson could not load" detail={query.error.message} />;
  const lesson = query.data;
  if (!lesson) return <LessonMessage title="Lesson not found" />;
  if (!lesson.unlocked) return <LessonMessage title="This lesson is locked" detail="Complete the previous lesson to unlock it." />;

  async function handleAssessment(result: CompletedTypingSession) {
    setCheckOutcome(null);
    const saved = await submitTypingResult(result);
    const outcome = await completeLesson(lesson.id, saved.id);
    setCheckOutcome(outcome);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["lesson", lesson.id] }),
      queryClient.invalidateQueries({ queryKey: ["courses"] }),
    ]);
  }

  return <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:px-10 lg:py-12">
    <Link to={`/learn/stage/${lesson.stageId}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-mint-700 hover:underline"><ArrowLeft size={15} /> Stage lessons</Link>
    <div className="mb-6 mt-5 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-extrabold uppercase tracking-[0.14em] text-mint-700">{lesson.stage.title} · Lesson {lesson.order}</p><h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.055em] text-ink sm:text-4xl">{lesson.title}</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{lesson.description}</p></div>{lesson.progress.status === "COMPLETED" && <span className="inline-flex items-center gap-1.5 rounded-full bg-mint-50 px-3 py-1.5 text-xs font-bold text-mint-700"><Check size={14} /> Completed</span>}</div>

    <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Lesson sections">
      {(["Learn", "Practice", "Check"] as const).map((name) => <button key={name} type="button" role="tab" aria-selected={section === name} onClick={() => { setSection(name); if (name === "Check") setCheckOutcome(null); }} className={`rounded-xl px-4 py-2.5 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mint-100 ${section === name ? "bg-ink text-white" : "border border-line bg-white text-muted hover:text-ink"}`}>{name}</button>)}
    </div>

    {section === "Learn" && <section role="tabpanel" className="grid gap-4 lg:grid-cols-[1.15fr_.85fr]">
      <article className="rounded-3xl border border-line bg-white p-6 shadow-card sm:p-8"><div className="mb-4 grid size-11 place-items-center rounded-xl bg-mint-50 text-mint-700"><Hand size={20} /></div><h2 className="font-display text-xl font-extrabold text-ink">Learn the movement</h2><p className="mt-3 text-sm leading-7 text-muted">{lesson.sections.Learn.instructions}</p><div className="mt-6"><h3 className="text-xs font-extrabold uppercase tracking-[0.12em] text-mint-700">What you’ll practice</h3><ul className="mt-3 space-y-2">{lesson.learningObjectives.map((objective) => <li key={objective} className="flex gap-2.5 text-sm text-ink"><Check size={16} className="mt-0.5 shrink-0 text-mint-600" />{objective}</li>)}</ul></div>
        <div className="mt-6"><h3 className="text-xs font-extrabold uppercase tracking-[0.12em] text-mint-700">Target keys</h3><div className="mt-2 flex flex-wrap gap-1.5">{lesson.targetKeys.map((key) => <span key={key} className="min-w-8 rounded-lg border border-line bg-canvas px-2 py-1 text-center font-mono text-xs font-bold text-ink">{key === "space" ? "space" : key}</span>)}</div></div>
      </article>
      <article className="rounded-3xl border border-line bg-[#f0f8f3] p-6 sm:p-8"><p className="text-xs font-extrabold uppercase tracking-[0.12em] text-mint-700">Recommended fingers</p><ul className="mt-4 space-y-3">{lesson.recommendedFingers.map((finger) => <li key={finger} className="flex gap-2.5 text-sm leading-6 text-ink"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-mint-500" />{finger}</li>)}</ul><div className="mt-6 rounded-2xl bg-white/80 p-4"><p className="text-xs font-bold uppercase tracking-[0.1em] text-muted">Before you begin</p><p className="mt-1.5 text-sm leading-6 text-ink">Sit comfortably, keep your wrists relaxed, and let your eyes stay on the passage.</p></div><Button className="mt-5 w-full" onClick={() => setSection("Practice")}>Start practice</Button></article>
    </section>}

    {section === "Practice" && <section role="tabpanel"><div className="mb-4 rounded-2xl border border-mint-100 bg-mint-50 px-4 py-3 text-sm text-mint-800">{lesson.sections.Practice.instructions}</div><TypingSession key={`${lesson.id}-practice`} mode="practice" targetText={lesson.sections.Practice.text} title="Practice at your pace" onExit={() => setSection("Learn")} /></section>}

    {section === "Check" && <section role="tabpanel">
      <div className="mb-4 rounded-2xl border border-[#f2dfbf] bg-[#fff9ef] px-4 py-3 text-sm leading-6 text-[#73572a]">{lesson.sections.Check.instructions}</div>
      {checkOutcome && <div className={`mb-4 rounded-2xl border p-4 ${checkOutcome.passed ? "border-mint-100 bg-mint-50" : "border-[#f2dfbf] bg-[#fff9ef]"}`} role="status"><h2 className="font-bold text-ink">{checkOutcome.passed ? "Lesson complete — nice work." : "A little more practice will help."}</h2><p className="mt-1 text-sm text-muted">Result: {checkOutcome.result.accuracy.toFixed(1)}% accuracy · {checkOutcome.result.netWpm.toFixed(1)} net WPM · {checkOutcome.result.correctKeystrokes} correct keystrokes.</p><p className="mt-1 text-xs text-muted">Required: {checkOutcome.criteria.minimumAccuracy}% accuracy · {checkOutcome.criteria.minimumNetWpm} net WPM · {checkOutcome.criteria.minimumCorrectCharacters} correct keystrokes.</p></div>}
      <TypingSession key={`${lesson.id}-check-${checkOutcome?.progress.attempts ?? 0}`} mode="assessment" lessonId={lesson.id} targetText={lesson.sections.Check.assessmentText} title="Assessment" onComplete={handleAssessment} onExit={() => setSection("Practice")} />
    </section>}
    {startMutation.isError && <div className="mt-4 flex items-center gap-2 text-sm text-red-700"><CircleAlert size={16} />Could not save lesson progress: {startMutation.error.message}</div>}
    <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5 text-xs text-muted"><span>Assessment attempts: {lesson.progress.attempts}{lesson.progress.bestAccuracy !== null ? ` · Best accuracy ${lesson.progress.bestAccuracy.toFixed(1)}%` : ""}</span><span>Completion criteria are applied by the backend.</span></div>
  </div>;
}

function LessonMessage({ title, detail }: { title: string; detail?: string }) {
  return <div className="mx-auto max-w-4xl px-5 py-12 sm:px-8"><div className="rounded-2xl border border-line bg-white p-6 shadow-card"><h1 className="font-display text-xl font-bold text-ink">{title}</h1>{detail && <p className="mt-2 text-sm text-muted">{detail}</p>}<Button asChild variant="secondary" className="mt-5"><Link to="/learn"><ArrowLeft size={14} /> Back to Learn</Link></Button></div></div>;
}
