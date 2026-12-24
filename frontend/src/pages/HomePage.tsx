import { motion } from "framer-motion";
import { ArrowDownRight, ArrowRight, Check, Clock3, Feather, Focus, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { TypingPreview } from "@/components/typing/TypingPreview";

const benefits = [
  { icon: Focus, title: "A clear path", body: "Learn one small skill at a time, from the home row upward." },
  { icon: Feather, title: "Find your flow", body: "Build comfort first. Speed follows steady, relaxed practice." },
  { icon: Clock3, title: "Made for real life", body: "Short sessions make it easier to show up again tomorrow." },
];

export function HomePage() {
  return (
    <div className="overflow-hidden">
      <section className="relative mx-auto grid max-w-7xl gap-11 px-5 pb-14 pt-12 sm:px-8 sm:pt-16 lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:gap-14 lg:px-10 lg:pb-20 lg:pt-20">
        <div className="pointer-events-none absolute -left-32 top-20 size-72 rounded-full bg-[#dff5eb] opacity-60 blur-3xl" />
        <motion.div className="relative" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: "easeOut" }}>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#dcebe4] bg-white/75 px-3 py-1.5 text-xs font-bold text-mint-700 shadow-card">
            <span className="size-1.5 rounded-full bg-mint-500" /> A calmer way to learn typing
          </div>
          <h1 className="max-w-[650px] font-display text-[2.75rem] font-extrabold leading-[1.08] tracking-[-0.065em] text-ink sm:text-6xl lg:text-[4.15rem]">
            Find your rhythm.<br /><span className="relative inline-block text-mint-600">Let your fingers follow.<svg aria-hidden="true" className="absolute -bottom-1 left-0 w-full" viewBox="0 0 380 12" fill="none"><path d="M4 8C98 1.8 238 1.2 376 6" stroke="#9cdec3" strokeWidth="5" strokeLinecap="round" /></svg></span>
          </h1>
          <p className="mt-6 max-w-[520px] text-base leading-7 text-muted sm:text-lg sm:leading-8">Touch typing is a skill you can grow, one thoughtful practice at a time. Start with the basics and build confidence that stays with you.</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button asChild size="lg" className="group"><Link to="/learn">Start learning <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" /></Link></Button>
            <Button asChild size="lg" variant="outline"><Link to="/dashboard">View your dashboard</Link></Button>
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-muted">
            <span className="inline-flex items-center gap-1.5"><Check size={14} className="text-mint-600" />No account needed</span>
            <span className="inline-flex items-center gap-1.5"><Check size={14} className="text-mint-600" />Beginner friendly</span>
            <span className="inline-flex items-center gap-1.5"><Check size={14} className="text-mint-600" />At your own pace</span>
          </div>
        </motion.div>

        <motion.div className="relative mx-auto w-full max-w-[560px] lg:ml-auto" initial={{ opacity: 0, y: 18, rotate: 1.2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 0.55, delay: 0.08, ease: "easeOut" }}>
          <div className="absolute -right-3 -top-5 z-10 hidden items-center gap-2 rounded-2xl border border-line bg-white px-3 py-2 shadow-soft sm:flex">
            <span className="grid size-8 place-items-center rounded-xl bg-coral-50 text-coral-500"><Sparkles size={16} /></span>
            <div><p className="text-[10px] font-bold uppercase tracking-wider text-muted">Your pace</p><p className="text-xs font-bold text-ink">Steady is strong</p></div>
          </div>
          <TypingPreview />
          <div className="absolute -bottom-8 left-5 hidden items-center gap-2 rounded-xl bg-ink px-3 py-2 text-xs font-semibold text-white shadow-soft sm:flex">
            <ArrowDownRight size={14} className="text-[#9cdec3]" /> A little practice adds up
          </div>
        </motion.div>
      </section>

      <section className="border-y border-line bg-white/60">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-14 lg:px-10">
          <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-mint-700">A good place to begin</p><h2 className="mt-2 font-display text-2xl font-extrabold tracking-[-0.045em] text-ink sm:text-3xl">Learn at a pace that feels right</h2></div>
            <p className="max-w-sm text-sm leading-6 text-muted">Simple guidance, useful repetition, and a little encouragement along the way.</p>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {benefits.map(({ icon: Icon, title, body }, index) => <article key={title} className="rounded-2xl border border-line bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-card sm:p-6">
              <div className={`mb-4 grid size-10 place-items-center rounded-xl ${index === 1 ? "bg-coral-50 text-coral-500" : "bg-mint-50 text-mint-700"}`}><Icon size={19} /></div>
              <h3 className="font-display text-base font-bold text-ink">{title}</h3><p className="mt-2 text-sm leading-6 text-muted">{body}</p>
            </article>)}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-11 sm:px-8 lg:px-10">
        <div className="flex flex-col gap-4 rounded-3xl bg-[#eaf7f0] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div><p className="text-xs font-extrabold uppercase tracking-[0.15em] text-mint-700">Ready when you are</p><h2 className="mt-2 font-display text-xl font-extrabold tracking-[-0.04em] text-ink sm:text-2xl">Start with the keys beneath your fingers.</h2></div>
          <Button asChild variant="secondary" className="self-start sm:self-auto"><Link to="/learn">Go to Learn <ArrowRight size={15} /></Link></Button>
        </div>
      </section>
    </div>
  );
}
