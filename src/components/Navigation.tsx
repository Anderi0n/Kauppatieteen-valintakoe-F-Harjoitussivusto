"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import {
  AlertTriangle, BookOpen, Calculator, CalendarDays, ChevronDown,
  ClipboardCheck, FileText, FlaskConical, GraduationCap,
  LayoutDashboard, Library, RotateCcw, ShieldCheck, Timer, TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getDaysUntilExam } from "@/lib/constants";
import { useAuth } from "@/lib/auth-context";
import { AuthModal } from "./AuthModal";
import { Cloud, LogOut, User } from "lucide-react";

// Primary links — always visible in the bar
const primaryLinks = [
  { href: "/", label: "Etusivu", icon: LayoutDashboard },
  { href: "/harjoituskoe", label: "Harjoituskoe", icon: FlaskConical },
  { href: "/simulaatio", label: "Simulaatio", icon: Timer },
  { href: "/teoria", label: "Teoria", icon: Library },
  { href: "/edistyminen", label: "Edistyminen", icon: TrendingUp },
];

// Secondary links — hidden behind "Lisää" dropdown
const moreLinks = [
  { href: "/suunnitelma", label: "36-pv suunnitelma", icon: CalendarDays },
  { href: "/opiskele", label: "Flashcards",       icon: GraduationCap },
  { href: "/aineisto", label: "Aineistotehtävät", icon: FileText },
  { href: "/kertaus",  label: "Kertausjono",      icon: RotateCcw },
  { href: "/kaavat",   label: "Kaavakirjasto",    icon: BookOpen },
  { href: "/ansat",    label: "Ansaluettelo",     icon: AlertTriangle },
  { href: "/laskin",   label: "Laskin-drillit",   icon: Calculator },
  { href: "/koepaiva", label: "Koepäivä",         icon: ClipboardCheck },
  { href: "/tietosuoja", label: "Tietosuoja & Ehdot", icon: ShieldCheck },
];

export function Navigation() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const { user, signOut, syncNow } = useAuth();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setOpen(false);
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setShowUserMenu(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // Check if any secondary link is currently active
  const moreActive = moreLinks.some(({ href }) => pathname.startsWith(href));

  // Bottom nav tabs (mobile)
  const bottomTabs = [
    { href: "/", label: "Koti", icon: LayoutDashboard },
    { href: "/harjoituskoe", label: "Harjoitus", icon: FlaskConical },
    { href: "/simulaatio", label: "Simulaatio", icon: Timer },
    { href: "/teoria", label: "Teoria", icon: Library },
    { href: "/edistyminen", label: "Edistyminen", icon: TrendingUp },
  ];

  return (
  <>
    <header className="fixed top-0 left-0 right-0 z-50 h-14 border-b border-[#3a3228] bg-[#15130f]/95 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto h-full px-4 flex items-center gap-3">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 shrink-0 mr-2">
          <div className="w-7 h-7 rounded-full bg-[#d4a853] flex items-center justify-center text-[#15130f] font-bold text-xs">
            A
          </div>
          <span className="font-serif text-[#d4a853] text-base hidden sm:block tracking-wide">
            Aalto KY
          </span>
        </Link>

        {/* Primary nav */}
        <nav className="flex items-center gap-0.5 flex-1">
          {primaryLinks.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition-all whitespace-nowrap",
                  active
                    ? "bg-[#d4a853] text-[#15130f] font-semibold"
                    : "text-[#9a8a6a] hover:text-[#e8dcc4] hover:bg-[#2a2519]"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="hidden lg:block">{label}</span>
              </Link>
            );
          })}

          {/* "Lisää" dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setOpen((v) => !v)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition-all",
                moreActive || open
                  ? "bg-[#2a2519] text-[#e8dcc4]"
                  : "text-[#9a8a6a] hover:text-[#e8dcc4] hover:bg-[#2a2519]"
              )}
            >
              <span className="hidden lg:block">Lisää</span>
              <ChevronDown className={cn("w-4 h-4 transition-transform", open && "rotate-180")} />
            </button>

            {open && (
              <div className="absolute top-full right-0 mt-1.5 w-52 bg-[#1e1b14] border border-[#3a3228] rounded-xl shadow-xl py-1 z-50">
                {moreLinks.map(({ href, label, icon: Icon }) => {
                  const active = pathname.startsWith(href);
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setOpen(false)}
                      className={cn(
                        "flex items-center gap-3 px-4 py-2.5 text-sm transition-colors",
                        active
                          ? "text-[#d4a853] bg-[#2a2519]"
                          : "text-[#9a8a6a] hover:text-[#e8dcc4] hover:bg-[#2a2519]"
                      )}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {label}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </nav>

        {/* Countdown — right side */}
        <div className="shrink-0 text-xs text-[#9a8a6a] hidden sm:flex items-center gap-1">
          <span className="text-[#d4a853] font-mono font-bold tabular-nums">
            <Countdown />
          </span>
          <span>pv</span>
        </div>

        {/* Auth */}
        {user ? (
          <div className="relative shrink-0" ref={userMenuRef}>
            <button
              onClick={() => setShowUserMenu(v => !v)}
              className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs text-[#9a8a6a] hover:text-[#e8dcc4] hover:bg-[#2a2519] transition-all"
            >
              <div className="w-6 h-6 rounded-full bg-[#d4a853]/20 border border-[#d4a853]/40 flex items-center justify-center">
                <User size={12} className="text-[#d4a853]" />
              </div>
            </button>
            {showUserMenu && (
              <div className="absolute top-full right-0 mt-1.5 w-48 bg-[#1e1b14] border border-[#3a3228] rounded-xl shadow-xl py-1 z-50">
                <div className="px-4 py-2 border-b border-[#3a3228]">
                  <p className="text-xs text-[#9a8a6a] truncate">{user.email}</p>
                </div>
                <button
                  onClick={async () => { await syncNow(); setShowUserMenu(false); }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#9a8a6a] hover:text-[#e8dcc4] hover:bg-[#2a2519] transition-colors"
                >
                  <Cloud size={14} /> Synkronoi nyt
                </button>
                <button
                  onClick={() => { signOut(); setShowUserMenu(false); }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#9a8a6a] hover:text-red-400 hover:bg-[#2a2519] transition-colors"
                >
                  <LogOut size={14} /> Kirjaudu ulos
                </button>
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={() => setShowAuth(true)}
            className="shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs bg-[#2a2519] text-[#d4a853] border border-[#3a3228] hover:border-[#d4a853]/40 transition-all"
          >
            <User size={13} />
            <span className="hidden sm:inline">Kirjaudu</span>
          </button>
        )}
      </div>

    </header>

    {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}

    {/* Mobile bottom nav */}
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden border-t border-[#3a3228] bg-[#15130f]/97 backdrop-blur-sm">
      <div className="flex items-stretch h-16">
        {bottomTabs.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex-1 flex flex-col items-center justify-center gap-0.5 text-[10px] transition-all",
                active
                  ? "text-[#d4a853]"
                  : "text-[#9a8a6a] hover:text-[#e8dcc4]"
              )}
            >
              <Icon className={cn("w-5 h-5 transition-transform", active && "scale-110")} />
              <span className="leading-none">{label}</span>
              {active && (
                <span className="absolute bottom-0 h-0.5 w-8 bg-[#d4a853] rounded-full" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  </>
  );
}

function Countdown() {
  const [days, setDays] = useState<number | null>(null);
  useEffect(() => {
    setDays(getDaysUntilExam());
  }, []);
  return <>{days ?? "…"}</>;
}
