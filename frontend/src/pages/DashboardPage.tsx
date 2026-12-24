import { ArrowRight, Flame, Gauge, Goal, MoveRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export function DashboardPage() {
  return <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-10 lg:py-14">
    <div className="mb-8"><p className="text-xs font-extrabold uppercase tracking-[0.15em] text-mint-700">Your learning space</p><h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.055em] text-ink sm:text-4xl">Welcome back, learner.</h1><p className="mt-2 text-sm text-muted">A little consistency can take you a long way.</p></div>
    <section className="grid gap-4 lg:grid-cols-[1.35fr_.65fr]">
      <article className="relative overflow-hidden rounded-3xl bg-ink p-6 text-white sm:p-8">
        <div className="absolute -right-10 -top-16 size-56 rounded-full bg-mint-600/20 blur-3xl" />
        <div className="relative"><div className="mb-5 inline-flex rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold text-[#b8ead3]">UP NEXT · STAGE 1</div><h2 className="font-display text-2xl font-extrabold tracking-[-0.04em] sm:text-3xl">Get to know your keyboard</h2><p className="mt-2 max-w-lg text-sm leading-6 text-white/65">Begin with a relaxed introduction to the keyboard and where your fingers can rest.</p><Button asChild className="mt-6 bg-white text-ink hover:bg-mint-50"><Link to="/learn">Continue learning <ArrowRight size={16} /></Link></Button></div>
      </article>
      <article className="flex flex-col justify-between rounded-3xl border border-line bg-white p-6 shadow-card sm:p-7">
        <div><div className="flex items-center justify-between"><div className="grid size-10 place-items-center rounded-xl bg-mint-50 text-mint-700"><Goal size={19} /></div><span className="rounded-full bg-[#fff5e9] px-2.5 py-1 text-[11px] font-bold text-[#ad7640]">DAILY GOAL</span></div><h2 className="mt-5 font-display text-lg font-bold text-ink">Make space to practice</h2><p className="mt-1 text-sm text-muted">Choose a daily target after your first lesson.</p></div>
        <div className="mt-6"><div className="mb-2 flex items-end justify-between"><span className="font-display text-2xl font-extrabold text-ink">Not set</span><span className="text-xs font-semibold text-muted">No activity yet</span></div><div className="h-2 overflow-hidden rounded-full bg-canvas"><div className="h-full w-0 rounded-full bg-mint-500" /></div></div>
      </article>
    </section>
    <section className="mt-4 grid gap-4 sm:grid-cols-3">
      {[{ label: "Current speed", value: "—", unit: "WPM", icon: Gauge, note: "Complete a test to begin" }, { label: "Accuracy", value: "—", unit: "%", icon: MoveRight, note: "Your recent average" }, { label: "Practice streak", value: "0", unit: "days", icon: Flame, note: "Your next session starts it" }].map(({ label, value, unit, icon: Icon, note }) => <article key={label} className="rounded-2xl border border-line bg-white p-5 shadow-card"><div className="flex items-center justify-between"><p className="text-sm font-semibold text-muted">{label}</p><Icon size={17} className="text-mint-600" /></div><p className="mt-4 font-display text-3xl font-extrabold tracking-[-0.04em] text-ink">{value} <span className="text-sm font-bold text-muted">{unit}</span></p><p className="mt-1 text-xs text-muted">{note}</p></article>)}
    </section>
  </div>;
}
