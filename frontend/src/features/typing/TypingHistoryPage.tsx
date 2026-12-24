import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, History } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useGuestSession } from "@/hooks/useGuestSession";
import { getTypingHistory } from "@/services/api";

function typeLabel(type: string) {
  return type === "WORD_COUNT" ? "Word count" : type.charAt(0) + type.slice(1).toLowerCase();
}

export function TypingHistoryPage() {
  const guest = useGuestSession();
  const [cursor, setCursor] = useState<string | undefined>();
  const history = useQuery({ queryKey: ["typing-history", cursor], queryFn: () => getTypingHistory(25, cursor), enabled: guest.isSuccess });

  if (!guest.isSuccess || history.isPending) return <HistoryMessage title="Loading test history…" detail="Your saved results are being fetched." />;
  if (history.isError) return <HistoryMessage title="History unavailable" detail={history.error.message} />;
  const items = history.data.items;

  return <main className="mx-auto max-w-6xl px-5 py-9 sm:px-8 lg:px-10 lg:py-12">
    <Link to="/test" className="inline-flex items-center gap-1.5 text-sm font-semibold text-mint-700 hover:underline"><ArrowLeft size={15} /> Test</Link>
    <div className="mb-6 mt-5 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-extrabold uppercase tracking-[0.14em] text-mint-700">Saved tests</p><h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.055em] text-ink">Your test history</h1><p className="mt-2 text-sm text-muted">Results stay with this guest session.</p></div><Button asChild><Link to="/test">New test <ArrowRight size={15} /></Link></Button></div>
    {items.length ? <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-card"><div className="hidden grid-cols-[1.4fr_.9fr_.8fr_.8fr_.8fr] gap-4 border-b border-line bg-canvas px-5 py-3 text-[10px] font-extrabold uppercase tracking-[0.1em] text-muted sm:grid"><span>Test</span><span>Date</span><span>Net WPM</span><span>Accuracy</span><span>Errors</span></div><div className="divide-y divide-line">{items.map((item) => <Link key={item.id} to={`/test/results/${item.id}`} className="grid gap-2 px-5 py-4 transition hover:bg-[#fbfdfc] sm:grid-cols-[1.4fr_.9fr_.8fr_.8fr_.8fr] sm:items-center sm:gap-4"><span><span className="block font-bold text-ink">{typeLabel(item.testType)}{item.wordCount ? ` · ${item.wordCount} words` : item.durationSeconds ? ` · ${item.durationSeconds}s` : ""}</span><span className="mt-1 block text-xs text-muted">{item.correctKeystrokes} correct · {item.incorrectKeystrokes} incorrect</span></span><span className="text-xs text-muted">{new Date(item.createdAt ?? "").toLocaleString()}</span><span className="font-display text-lg font-extrabold text-mint-700">{item.netWpm.toFixed(1)}</span><span className="text-sm font-semibold text-ink">{item.accuracy.toFixed(1)}%</span><span className="text-sm text-ink">{item.incorrectKeystrokes} total · {item.uncorrectedErrors} uncorrected</span></Link>)}</div></div> : <div className="rounded-3xl border border-line bg-white p-8 text-center shadow-card"><History className="mx-auto text-mint-700" /><h2 className="mt-3 font-display text-xl font-extrabold text-ink">No saved tests yet</h2><p className="mt-2 text-sm text-muted">Finish a typing test to see WPM samples, accuracy, and practice targets here.</p><Button asChild className="mt-5"><Link to="/test">Start a test</Link></Button></div>}
    <div className="mt-4 flex justify-end">{history.data.nextCursor && <Button variant="secondary" onClick={() => setCursor(history.data.nextCursor ?? undefined)}>Next page <ArrowRight size={15} /></Button>}{cursor && <Button variant="ghost" onClick={() => setCursor(undefined)}>Back to newest</Button>}</div>
  </main>;
}

function HistoryMessage({ title, detail }: { title: string; detail: string }) {
  return <div className="mx-auto max-w-5xl px-5 py-12"><div className="rounded-2xl border border-line bg-white p-6 shadow-card"><h1 className="font-display text-xl font-bold text-ink">{title}</h1><p className="mt-2 text-sm text-muted">{detail}</p><Button asChild variant="secondary" className="mt-5"><Link to="/test">Back to Test</Link></Button></div></div>;
}
