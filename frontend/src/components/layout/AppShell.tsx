import { useState } from "react";
import { NavLink, Outlet, Link } from "react-router-dom";
import { BookOpen, ChartNoAxesCombined, Command, FlaskConical, Gamepad2, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useGuestSession } from "@/hooks/useGuestSession";
import { FocusModeContext } from "@/components/layout/FocusModeContext";

const navigation = [
  { label: "Learn", to: "/learn", icon: BookOpen },
  { label: "Test", to: "/test", icon: FlaskConical },
  { label: "Practice", to: "/practice", icon: Gamepad2 },
  { label: "Progress", to: "/progress", icon: ChartNoAxesCombined },
];

export function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const guestQuery = useGuestSession();

  return (
    <FocusModeContext.Provider value={{ focusMode, setFocusMode }}>
    <div className="min-h-screen bg-canvas text-ink">
      <header className={cn("sticky top-0 z-30 border-b border-line/80 bg-canvas/90 backdrop-blur-xl transition-opacity duration-300", focusMode && "opacity-20 hover:opacity-100 focus-within:opacity-100")}>
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-10">
          <Link to="/" className="flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mint-100" aria-label="TypeMaster home">
            <span className="grid size-9 place-items-center rounded-xl bg-mint-600 text-white shadow-sm"><Command size={18} strokeWidth={2.5} /></span>
            <span className="font-display text-[17px] font-extrabold tracking-[-0.04em] text-ink">type<span className="text-mint-600">master</span></span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
            {navigation.map(({ label, to, icon: Icon }) => (
              <NavLink key={to} to={to} className={({ isActive }) => cn("flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition", isActive ? "bg-white text-ink shadow-card" : "text-muted hover:bg-white/70 hover:text-ink")}>
                <Icon size={16} strokeWidth={1.9} />{label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <div className="grid size-9 place-items-center rounded-full bg-[#d8f2e6] text-xs font-extrabold text-mint-700" title="Guest learner">G</div>
            <button className="grid size-10 place-items-center rounded-xl text-ink hover:bg-white md:hidden" aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {menuOpen && <nav className="border-t border-line bg-white px-5 py-2 md:hidden" aria-label="Primary navigation">
          {navigation.map(({ label, to, icon: Icon }) => <NavLink onClick={() => setMenuOpen(false)} key={to} to={to} className={({ isActive }) => cn("flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold", isActive ? "bg-mint-50 text-mint-700" : "text-muted hover:bg-canvas")}><Icon size={17} />{label}</NavLink>)}
        </nav>}
      </header>

      <main className="min-h-[calc(100vh-72px-96px)]"><Outlet /></main>

      <footer className={cn("border-t border-line bg-white/70 transition-opacity duration-300", focusMode && "opacity-20")}>
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
          <p>Small steps. Steady hands. Your own pace.</p>
          <p aria-live="polite" className="min-h-4">
            {guestQuery.isPending ? "Connecting your guest session…" : guestQuery.isError ? "Guest session is unavailable. Check the API connection." : "Your guest session is ready in this browser."}
          </p>
        </div>
      </footer>
    </div>
    </FocusModeContext.Provider>
  );
}
