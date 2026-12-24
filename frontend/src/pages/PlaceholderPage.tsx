import { ArrowRight, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

type PlaceholderPageProps = { title: string; eyebrow: string; description: string; next: string; to: string };

export function PlaceholderPage({ title, eyebrow, description, next, to }: PlaceholderPageProps) {
  return <div className="mx-auto flex min-h-[66vh] max-w-7xl items-center px-5 py-12 sm:px-8 lg:px-10">
    <section className="relative w-full overflow-hidden rounded-3xl border border-line bg-white p-7 shadow-soft sm:p-11">
      <div className="absolute -right-10 -top-20 size-64 rounded-full bg-mint-50 blur-3xl" />
      <div className="relative max-w-2xl"><div className="mb-5 inline-flex items-center gap-2 rounded-full bg-mint-50 px-3 py-1.5 text-xs font-bold text-mint-700"><Sparkles size={13} />{eyebrow}</div><h1 className="font-display text-4xl font-extrabold tracking-[-0.06em] text-ink sm:text-5xl">{title}</h1><p className="mt-4 text-base leading-7 text-muted">{description}</p><div className="mt-7 rounded-2xl border border-dashed border-[#cbded5] bg-[#f8fbf9] p-5"><p className="text-xs font-extrabold uppercase tracking-[0.14em] text-mint-700">A little further along</p><p className="mt-1.5 text-sm leading-6 text-muted">This area will grow with the TypeMaster learning path. For now, you can take a first step in {next}.</p></div><Button asChild className="mt-6"><Link to={to}>Explore {next} <ArrowRight size={15} /></Link></Button></div>
    </section>
  </div>;
}
