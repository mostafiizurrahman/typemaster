import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, Check, LockKeyhole } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useGuestSession } from "@/hooks/useGuestSession";
import { getCourses } from "@/services/api";

export function LearningPage() {
  const guest = useGuestSession();
  const query = useQuery({ queryKey: ["courses"], queryFn: getCourses, enabled: guest.isSuccess });
  const course = query.data?.[0];

  return <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-10 lg:py-14">
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-extrabold uppercase tracking-[0.15em] text-mint-700">Learning academy</p><h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.055em] text-ink sm:text-4xl">Build the skill, one lesson at a time.</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted">Begin with keyboard comfort, then build accuracy and speed with a clear path forward.</p></div>{course && <span className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-muted shadow-card">{course.stages.reduce((total, stage) => total + stage.completedLessons, 0)} / 80 lessons complete</span>}</div>
    {query.isPending && <AcademyMessage title="Loading your learning path…" />}
    {query.isError && <AcademyMessage title="Your learning path could not load" detail={query.error.message} />}
    {course && <>
      <div className="grid gap-3 md:grid-cols-2">
        {course.stages.map((stage) => <article key={stage.id} className={`rounded-2xl border bg-white p-5 shadow-card transition ${stage.unlocked ? "border-line hover:border-mint-500" : "border-line/70"}`}>
          <div className="flex items-start gap-4"><span className={`grid size-11 shrink-0 place-items-center rounded-xl ${stage.completed ? "bg-mint-600 text-white" : stage.unlocked ? "bg-mint-50 text-mint-700" : "bg-canvas text-muted"}`}>{stage.completed ? <Check size={19} /> : stage.unlocked ? <BookOpen size={19} /> : <LockKeyhole size={18} />}</span>
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-mint-700">Stage {stage.order.toString().padStart(2, "0")}</p><span className="text-[11px] font-semibold text-muted">{stage.completedLessons}/{stage.totalLessons} lessons</span></div><h2 className="mt-1 font-display text-lg font-bold text-ink">{stage.title}</h2><p className="mt-1.5 text-sm leading-5 text-muted">{stage.description}</p><div className="mt-4 flex items-center justify-between gap-3"><div className="h-1.5 flex-1 overflow-hidden rounded-full bg-canvas"><div className="h-full rounded-full bg-mint-500 transition-[width]" style={{ width: `${stage.totalLessons ? (stage.completedLessons / stage.totalLessons) * 100 : 0}%` }} /></div>{stage.unlocked ? <Button asChild size="sm" variant="secondary"><Link to={`/learn/stage/${stage.id}`}>Open stage <ArrowRight size={14} /></Link></Button> : <span className="text-[11px] font-semibold text-muted">Complete the stage before this one</span>}</div></div>
          </div>
        </article>)}
      </div>
      {!stageHasStart(course.stages) && <div className="mt-5 rounded-2xl border border-mint-100 bg-mint-50 p-4 text-sm text-mint-800">Start with Stage 1. Each lesson opens after you meet its assessment criteria.</div>}
    </>}
    {!query.isPending && !query.isError && !course && <AcademyMessage title="No learning course is available yet" detail="Apply the learning academy seed to load the lesson files." />}
  </div>;
}

export function StageLessonsPage() {
  const { stageId = "" } = useParams();
  const guest = useGuestSession();
  const query = useQuery({ queryKey: ["courses"], queryFn: getCourses, enabled: guest.isSuccess });
  const stage = query.data?.[0]?.stages.find((item) => item.id === stageId);
  if (query.isPending) return <AcademyMessage title="Loading lessons…" />;
  if (query.isError) return <AcademyMessage title="Lessons could not load" detail={query.error.message} />;
  if (!stage) return <AcademyMessage title="Stage not found" detail="Return to Learn to choose an available stage." />;

  return <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8 lg:px-10 lg:py-14">
    <Link to="/learn" className="text-sm font-semibold text-mint-700 hover:underline">← All stages</Link>
    <div className="mb-7 mt-5"><p className="text-xs font-extrabold uppercase tracking-[0.15em] text-mint-700">Stage {stage.order.toString().padStart(2, "0")}</p><h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.055em] text-ink">{stage.title}</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{stage.description}</p></div>
    {!stage.unlocked && <AcademyMessage title="This stage is locked" detail="Complete the preceding stage to unlock this lesson path." />}
    <div className="space-y-2.5">{stage.lessons.map((lesson) => <article key={lesson.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-white p-4 shadow-card sm:gap-4 sm:px-5">
      <span className={`grid size-9 shrink-0 place-items-center rounded-full text-xs font-extrabold ${lesson.status === "COMPLETED" ? "bg-mint-600 text-white" : lesson.unlocked ? "bg-mint-50 text-mint-700" : "bg-canvas text-muted"}`}>{lesson.status === "COMPLETED" ? <Check size={16} /> : lesson.order.toString().padStart(2, "0")}</span>
      <div className="min-w-0 flex-1"><h2 className="font-display text-sm font-bold text-ink">{lesson.title}</h2><p className="mt-0.5 line-clamp-2 text-xs text-muted">{lesson.description}</p></div>
      <span className="hidden text-xs text-muted sm:block">{lesson.estimatedMinutes} min</span>
      {lesson.unlocked ? <Button asChild size="sm" variant={lesson.status === "COMPLETED" ? "outline" : "secondary"}><Link to={`/learn/lesson/${lesson.id}`}>{lesson.status === "COMPLETED" ? "Review" : lesson.status === "IN_PROGRESS" ? "Continue" : "Start"} <ArrowRight size={14} /></Link></Button> : <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted"><LockKeyhole size={14} /> Locked</span>}
    </article>)}</div>
  </div>;
}

function stageHasStart(stages: Array<{ lessons: Array<{ status: string }> }>) {
  return stages.some((stage) => stage.lessons.some((lesson) => lesson.status !== "LOCKED"));
}

function AcademyMessage({ title, detail }: { title: string; detail?: string }) {
  return <div className="rounded-2xl border border-line bg-white p-6 shadow-card"><h2 className="font-display text-lg font-bold text-ink">{title}</h2>{detail && <p className="mt-2 text-sm text-muted">{detail}</p>}</div>;
}
