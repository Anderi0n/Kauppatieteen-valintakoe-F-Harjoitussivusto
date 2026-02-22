"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle, BookOpen, CalendarDays, FlaskConical, GraduationCap,
  Library, RotateCcw, Target, Timer, TrendingUp, Zap, ChevronRight,
} from "lucide-react";
import { formatFinnishDate, getDaysUntilExam, getNextExamDate, TOPIC_LABELS } from "@/lib/constants";
import { loadState } from "@/lib/storage";
import type { AppState } from "@/lib/types";

const CYCLE_DAYS = 365;

const PATH_STEPS = [
  {
    step: "1",
    title: "Lue teoria",
    desc: "Käy läpi jokainen aihe — teoria, esimerkki, ansa.",
    href: "/teoria",
    icon: Library,
    color: "#5b8fcc",
    time: "5–10 min / aihe",
  },
  {
    step: "2",
    title: "Harjoittele aiheittain",
    desc: "Tee 20 kysymystä kerrallaan. Lue selitys joka vastaukselle.",
    href: "/harjoituskoe",
    icon: FlaskConical,
    color: "#d4a853",
    time: "20 min",
  },
  {
    step: "3",
    title: "Kertaa flashcardseilla",
    desc: "Käy läpi harjoitellun aiheen kortit. Merkitse mitä tiedät.",
    href: "/opiskele",
    icon: GraduationCap,
    color: "#4a9f6a",
    time: "10 min",
  },
  {
    step: "4",
    title: "Kertausjono päivittäin",
    desc: "Käy läpi väärin menneet kysymykset. Pidä jono tyhjänä.",
    href: "/kertaus",
    icon: RotateCcw,
    color: "#9a6aaf",
    time: "10–15 min",
  },
  {
    step: "5",
    title: "Simulaatio kerran viikossa",
    desc: "80 kysymystä, 3 tuntia, miinuspisteet. Ilman apuja.",
    href: "/simulaatio",
    icon: Timer,
    color: "#cc5b5b",
    time: "3 h",
  },
];

export default function Dashboard() {
  const [state, setState] = useState<AppState | null>(null);
  const [daysLeft, setDaysLeft] = useState<number | null>(null);
  const [examDateLabel, setExamDateLabel] = useState<string>("");

  useEffect(() => {
    setState(loadState());
    const now = new Date();
    setDaysLeft(getDaysUntilExam(now));
    setExamDateLabel(formatFinnishDate(getNextExamDate(now)));
  }, []);

  const attempts = state?.attempts ?? [];
  const isNewUser = attempts.length === 0;
  const totalQuestions = attempts.reduce((s, a) => s + a.totalQuestions, 0);
  const avgScore = attempts.length
    ? Math.round(attempts.reduce((s, a) => s + a.percentage, 0) / attempts.length)
    : null;

  const dueCount = Object.values(state?.questionStats ?? {})
    .filter((s) => s.wrong > 0 || s.blank > 0 || Date.parse(s.due) <= Date.now()).length;

  const weakTopics = Object.entries(state?.topicProgress ?? {})
    .filter(([, v]) => v.attempted >= 5)
    .map(([t, v]) => ({ topic: t, pct: Math.round((v.correct / v.attempted) * 100) }))
    .sort((a, b) => a.pct - b.pct)
    .slice(0, 3);

  const studiedTopics = state?.studiedTopics.length ?? 0;

  // Countdown ring
  const progress = daysLeft != null
    ? Math.max(0, Math.min(1, 1 - daysLeft / CYCLE_DAYS))
    : 0;
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDash = circumference * progress;

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 pb-24 md:pb-8">

      {/* ── Hero ── */}
      <div className="rounded-2xl border border-[#3a3228] bg-gradient-to-br from-[#1e1b14] to-[#15130f] px-6 py-6 mb-6 overflow-hidden relative">
        {/* Decorative glow */}
        <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-[#d4a853]/5 blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center gap-6">
          {/* Left text */}
          <div className="flex-1">
            <h1 className="text-2xl font-serif text-[#d4a853] mb-1 tracking-wide">
              Aalto KY Valintakoe
            </h1>
            <p className="text-sm text-[#9a8a6a] mb-4">
              {isNewUser
                ? "Tervetuloa! Seuraa alla olevaa opiskelupolkua järjestyksessä."
                : `Hyvää työtä! Jatka samaan tahtiin ja olet valmis kokeeseen.`}
            </p>

            {/* Stats row */}
            <div className="flex flex-wrap gap-3">
              <StatPill label="Kysymystä" value={totalQuestions} color="#d4a853" />
              <StatPill label="Keskiarvo" value={avgScore != null ? `${avgScore}%` : "—"} color="#4a9f6a" />
              <StatPill label="Aiheita" value={`${studiedTopics}`} color="#5b8fcc" />
              {dueCount > 0 && (
                <StatPill label="Kertauksessa" value={dueCount} color="#cc5b5b" />
              )}
            </div>
          </div>

          {/* Countdown ring */}
          <div className="shrink-0 flex flex-col items-center">
            <div className="relative w-24 h-24">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r={radius} fill="none" stroke="#2a2519" strokeWidth="8" />
                <circle
                  cx="50" cy="50" r={radius}
                  fill="none"
                  stroke="#d4a853"
                  strokeWidth="8"
                  strokeDasharray={`${strokeDash} ${circumference}`}
                  strokeLinecap="round"
                  style={{ transition: "stroke-dasharray 1s ease" }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono font-bold text-2xl text-[#d4a853] leading-none tabular-nums">
                  {daysLeft ?? "…"}
                </span>
                <span className="text-[9px] text-[#9a8a6a] mt-0.5 uppercase tracking-wider">päivää</span>
              </div>
            </div>
            <div className="text-[10px] text-[#9a8a6a] mt-1.5">{examDateLabel || "3.6."}</div>
          </div>
        </div>
      </div>

      {/* ── Daily plan (returning users) ── */}
      {!isNewUser && (
        <section className="mb-6">
          <SectionLabel>📅 Tänään — tee nämä järjestyksessä</SectionLabel>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <DailyTask
              href="/kertaus"
              icon={<RotateCcw className="w-4 h-4" />}
              title="Kertausjono"
              badge={dueCount > 0 ? `${dueCount} kpl` : "Tyhjä ✓"}
              badgeColor={dueCount > 0
                ? "text-red-300 bg-red-900/20 border-red-700/30"
                : "text-green-300 bg-green-900/20 border-green-700/30"}
              priority={dueCount > 0}
            />
            {weakTopics[0] ? (
              <DailyTask
                href={`/harjoituskoe?topic=${weakTopics[0].topic}`}
                icon={<Zap className="w-4 h-4" />}
                title={TOPIC_LABELS[weakTopics[0].topic] ?? weakTopics[0].topic}
                badge={`${weakTopics[0].pct}% — paranna`}
                badgeColor="text-yellow-300 bg-yellow-900/20 border-yellow-700/30"
                priority
              />
            ) : (
              <DailyTask
                href="/harjoituskoe"
                icon={<FlaskConical className="w-4 h-4" />}
                title="Harjoituskoe"
                badge="20 kysymystä"
                badgeColor="text-[#d4a853] bg-[#2a2519] border-[#3a3228]"
              />
            )}
            <DailyTask
              href="/opiskele"
              icon={<GraduationCap className="w-4 h-4" />}
              title="Flashcards"
              badge="Kertaa kortit"
              badgeColor="text-[#9a8a6a] bg-[#2a2519] border-[#3a3228]"
            />
          </div>
        </section>
      )}

      {/* ── Weak topics ── */}
      {weakTopics.length > 0 && (
        <div className="mb-6 rounded-xl border border-red-800/40 bg-red-900/10 px-4 py-3">
          <div className="flex items-center gap-2 text-red-300 text-xs font-semibold mb-2">
            <AlertTriangle className="w-3.5 h-3.5" /> Heikot aiheet — harjoittele ensin näitä
          </div>
          <div className="flex flex-wrap gap-2">
            {weakTopics.map(({ topic, pct }) => (
              <Link
                key={topic}
                href={`/harjoituskoe?topic=${topic}`}
                className="text-xs bg-red-900/20 border border-red-700/30 text-red-200 rounded-full px-3 py-1 hover:bg-red-900/40 transition-colors"
              >
                {TOPIC_LABELS[topic] ?? topic} — {pct}%
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* ── Study path ── */}
      <section className="mb-6">
        <SectionLabel>🗺️ Opiskelupolku — seuraa tässä järjestyksessä</SectionLabel>
        <div className="space-y-2.5">
          {PATH_STEPS.map((s) => (
            <Link
              key={s.step}
              href={s.href}
              className="flex items-center gap-4 bg-[#1e1b14] border border-[#3a3228] rounded-xl px-4 py-3.5 hover:border-[#d4a853]/60 hover:bg-[#1e1b14]/80 transition-all group"
            >
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 font-mono"
                style={{ backgroundColor: `${s.color}18`, color: s.color, border: `1.5px solid ${s.color}40` }}
              >
                {s.step}
              </div>
              <s.icon className="w-4 h-4 shrink-0" style={{ color: s.color }} />
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-[#e8dcc4] group-hover:text-[#d4a853] transition-colors text-sm">
                  {s.title}
                </div>
                <div className="text-xs text-[#9a8a6a] mt-0.5 leading-relaxed truncate">{s.desc}</div>
              </div>
              <div className="text-xs text-[#9a8a6a] border border-[#3a3228] rounded-full px-2.5 py-1 shrink-0 hidden sm:block whitespace-nowrap">
                {s.time}
              </div>
              <ChevronRight className="w-4 h-4 text-[#9a8a6a] group-hover:text-[#d4a853] transition-colors shrink-0" />
            </Link>
          ))}
        </div>
      </section>

      {/* ── Quick tools ── */}
      <section>
        <SectionLabel>🔧 Työkalut</SectionLabel>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <ToolCard href="/suunnitelma" icon={<CalendarDays className="w-4 h-4"/>} label="36-pv suunnitelma" color="#d4a853" />
          <ToolCard href="/kaavat"      icon={<BookOpen className="w-4 h-4"/>}     label="Kaavakirjasto"    color="#4a9f6a" />
          <ToolCard href="/ansat"       icon={<AlertTriangle className="w-4 h-4"/>} label="Ansaluettelo"    color="#cc5b5b" />
          <ToolCard href="/aineisto"    icon={<Target className="w-4 h-4"/>}        label="Aineistotehtävät" color="#5bccb8" />
          <ToolCard href="/edistyminen" icon={<TrendingUp className="w-4 h-4"/>}   label="Edistyminen"      color="#9a6aaf" />
          <ToolCard href="/laskin"      icon={<Zap className="w-4 h-4"/>}           label="Laskin-drillit"   color="#cc8f5b" />
        </div>
      </section>

    </div>
  );
}

// ── helpers ──

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-xs font-semibold text-[#9a8a6a] uppercase tracking-wider mb-3">
      {children}
    </h2>
  );
}

function StatPill({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div className="flex items-center gap-1.5 bg-[#15130f] border border-[#3a3228] rounded-lg px-3 py-1.5">
      <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
      <span className="text-xs text-[#9a8a6a]">{label}</span>
      <span className="text-xs font-semibold font-mono" style={{ color }}>{value}</span>
    </div>
  );
}

function DailyTask({ href, icon, title, badge, badgeColor, priority }: {
  href: string; icon: React.ReactNode; title: string;
  badge: string; badgeColor: string; priority?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 rounded-xl border px-4 py-3 transition-all hover:border-[#d4a853]/60 ${
        priority ? "border-[#d4a853]/40 bg-[#d4a853]/5" : "border-[#3a3228] bg-[#1e1b14]"
      }`}
    >
      <span className="text-[#d4a853] shrink-0">{icon}</span>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium text-[#e8dcc4] truncate">{title}</div>
        <span className={`text-xs border rounded-full px-2 py-0.5 mt-0.5 inline-block ${badgeColor}`}>{badge}</span>
      </div>
      <ChevronRight className="w-3.5 h-3.5 text-[#9a8a6a] shrink-0" />
    </Link>
  );
}

function ToolCard({ href, icon, label, color }: {
  href: string; icon: React.ReactNode; label: string; color: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2.5 bg-[#1e1b14] border border-[#3a3228] rounded-xl px-3.5 py-3 hover:border-[#d4a853]/50 hover:bg-[#1e1b14]/80 transition-all group"
    >
      <span style={{ color }} className="shrink-0">{icon}</span>
      <span className="text-sm text-[#c9b99a] group-hover:text-[#e8dcc4] transition-colors truncate leading-tight">{label}</span>
    </Link>
  );
}
