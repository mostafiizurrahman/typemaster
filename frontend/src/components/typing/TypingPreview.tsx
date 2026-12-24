import { useState } from "react";
import { ArrowRight, Keyboard, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const sample = "The best way to learn is one calm step at a time.";

export function TypingPreview() {
  const [value, setValue] = useState("");
  const progress = Math.min(value.length, sample.length);

  return (
    <section className="relative overflow-hidden rounded-[1.65rem] border border-[#dcebe4] bg-white p-5 shadow-soft sm:p-7" aria-labelledby="preview-title">
      <div className="pointer-events-none absolute -right-12 -top-20 size-52 rounded-full bg-mint-50 blur-3xl" />
      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-mint-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.09em] text-mint-700">
            <Sparkles size={12} /> A quick preview
          </div>
          <h2 id="preview-title" className="font-display text-lg font-bold text-ink">Get a feel for the rhythm</h2>
          <p className="mt-1 text-sm text-muted">Type a little. There’s no timer and no score here.</p>
        </div>
        <div className="hidden rounded-xl bg-canvas p-3 text-mint-700 sm:block"><Keyboard size={20} /></div>
      </div>

      <div className="relative mt-6 rounded-2xl border border-line bg-[#fbfdfc] p-4 sm:p-5">
        <p className="font-mono text-[15px] leading-8 tracking-wide sm:text-base" aria-label="Sample sentence">
          {sample.split("").map((char, index) => (
            <span key={`${char}-${index}`} className={index < progress ? "text-mint-700" : index === progress ? "rounded bg-mint-100 text-ink ring-2 ring-mint-100" : "text-[#9aabaa]"}>{char}</span>
          ))}
        </p>
        <label htmlFor="typing-preview-input" className="sr-only">Type the sample sentence</label>
        <input
          id="typing-preview-input"
          value={value}
          onChange={(event) => setValue(event.target.value.slice(0, sample.length))}
          onPaste={(event) => event.preventDefault()}
          autoCapitalize="off"
          autoComplete="off"
          spellCheck={false}
          className="mt-3 w-full rounded-xl border border-transparent bg-white px-3 py-3 text-sm text-ink outline-none transition placeholder:text-[#9aabaa] focus:border-mint-500 focus:ring-4 focus:ring-mint-50"
          placeholder="Click here and start typing…"
        />
        <div className="mt-3 flex items-center justify-between text-xs text-muted">
          <span>{progress} / {sample.length} characters</span>
          <button className="font-semibold text-mint-700 underline-offset-4 hover:underline" onClick={() => setValue("")}>Reset</button>
        </div>
      </div>

      <div className="relative mt-5 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <p className="text-sm text-muted">Your next step can be this simple.</p>
        <Button asChild size="sm" className="group">
          <Link to="/learn">Explore your first lesson <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" /></Link>
        </Button>
      </div>
    </section>
  );
}
