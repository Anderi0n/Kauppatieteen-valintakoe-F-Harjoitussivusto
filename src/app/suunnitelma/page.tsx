"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, BookOpen, CheckCircle2, FlaskConical, RotateCcw, Timer, Zap } from "lucide-react";
import { formatFinnishDate, formatIsoLocalDate, getDaysUntilExam, getNextExamDate } from "@/lib/constants";

function addDays(base: string, n: number): string {
  const [y, mo, d] = base.split("-").map(Number);
  const result = new Date(y, mo - 1, d + n);
  return formatIsoLocalDate(result);
}

interface DayPlanTemplate {
  day: number;
  offset: number;
  label: string;
  phase: "A" | "B" | "C" | "D" | "E" | "F" | "EXAM";
  focus: string;
  tasks: { text: string; href?: string; icon: "quiz" | "sim" | "review" | "study" | "rest" | "warn" }[];
  target: number;     // questions target
  isSimDay: boolean;
  isRestDay: boolean;
}

interface DayPlan extends DayPlanTemplate {
  date: string;       // YYYY-MM-DD
}

const PLAN_TEMPLATE: DayPlanTemplate[] = [
  // ── Phase A: Math sprint (Days 1-9) ──
  { day: 1,  offset: 0,  label: "28.4", phase: "A", focus: "Prosenttilasku — perusteet", isSimDay: false, isRestDay: false, target: 40,
    tasks: [{ text: "Lue teoria: prosenttilasku", href: "/teoria", icon: "study" }, { text: "40 harjoituskysymystä", href: "/harjoituskoe?topic=prosenttilasku&limit=40", icon: "quiz" }, { text: "Kaavakirjasto: prosentti", href: "/kaavat", icon: "study" }] },
  { day: 2,  offset: 1,  label: "29.4", phase: "A", focus: "Prosenttilasku — syvennys + ansat", isSimDay: false, isRestDay: false, target: 40,
    tasks: [{ text: "Kertausjono ensin", href: "/kertaus", icon: "review" }, { text: "40 kysymystä: prosentti", href: "/harjoituskoe?topic=prosenttilasku&limit=40", icon: "quiz" }, { text: "Ansaluettelo: prosentti", href: "/ansat", icon: "warn" }] },
  { day: 3,  offset: 2,  label: "30.4", phase: "A", focus: "Talousmatematiikka — teoria", isSimDay: false, isRestDay: false, target: 40,
    tasks: [{ text: "Lue teoria: talousmatematiikka", href: "/teoria", icon: "study" }, { text: "40 kysymystä: talousmat.", href: "/harjoituskoe?topic=talousmatematiikka&limit=40", icon: "quiz" }, { text: "Kaavat: talousmat.", href: "/kaavat", icon: "study" }] },
  { day: 4,  offset: 3,  label: "1.5", phase: "A", focus: "Talousmatematiikka — syvennys", isSimDay: false, isRestDay: false, target: 40,
    tasks: [{ text: "Kertausjono", href: "/kertaus", icon: "review" }, { text: "40 kysymystä: talousmat.", href: "/harjoituskoe?topic=talousmatematiikka&limit=40", icon: "quiz" }, { text: "Funktiolaskin-drill", href: "/laskin", icon: "study" }] },
  { day: 5,  offset: 4,  label: "2.5", phase: "A", focus: "Tilastot — teoria", isSimDay: false, isRestDay: false, target: 40,
    tasks: [{ text: "Lue teoria: tilastot", href: "/teoria", icon: "study" }, { text: "40 kysymystä: tilastot", href: "/harjoituskoe?topic=tilastot&limit=40", icon: "quiz" }, { text: "Kaavat: tilastot", href: "/kaavat", icon: "study" }] },
  { day: 6,  offset: 5,  label: "3.5", phase: "A", focus: "Tilastot — syvennys", isSimDay: false, isRestDay: false, target: 40,
    tasks: [{ text: "Kertausjono", href: "/kertaus", icon: "review" }, { text: "40 kysymystä: tilastot", href: "/harjoituskoe?topic=tilastot&limit=40", icon: "quiz" }, { text: "Ansaluettelo: tilastot", href: "/ansat", icon: "warn" }] },
  { day: 7,  offset: 6,  label: "4.5", phase: "A", focus: "Todennäköisyys — teoria", isSimDay: false, isRestDay: false, target: 40,
    tasks: [{ text: "Lue teoria: todennäköisyys", href: "/teoria", icon: "study" }, { text: "40 kysymystä: todennäköisyys", href: "/harjoituskoe?topic=todennakoisyys&limit=40", icon: "quiz" }, { text: "Kaavat: todennäk.", href: "/kaavat", icon: "study" }] },
  { day: 8,  offset: 7,  label: "5.5", phase: "A", focus: "Kombinatoriikka + todennäköisyys", isSimDay: false, isRestDay: false, target: 40,
    tasks: [{ text: "Lue teoria: kombinatoriikka", href: "/teoria", icon: "study" }, { text: "20 kys: kombinatoriikka", href: "/harjoituskoe?topic=kombinatoriikka&limit=20", icon: "quiz" }, { text: "20 kys: todennäköisyys", href: "/harjoituskoe?topic=todennakoisyys&limit=20", icon: "quiz" }] },
  { day: 9,  offset: 8,  label: "6.5", phase: "A", focus: "Matematiikka — kertauspäivä", isSimDay: false, isRestDay: false, target: 40,
    tasks: [{ text: "Kertausjono — tyhjennä!", href: "/kertaus", icon: "review" }, { text: "40 kys: heikoin matikka-aihe", href: "/harjoituskoe?mode=heikot&limit=40", icon: "quiz" }, { text: "Flashcards — kaikki kaavat", href: "/opiskele", icon: "study" }] },

  // ── Phase B: SIMULAATIO 1 + Micro/Macro part 1 (Days 10-16) ──
  { day: 10, offset: 9,  label: "7.5",  phase: "B", focus: "SIMULAATIO 1 — 80 kysymystä, 3 tuntia", isSimDay: true, isRestDay: false, target: 80,
    tasks: [{ text: "🎯 Täysi simulaatio (80Q, 180min)", href: "/simulaatio", icon: "sim" }, { text: "Älä katso selityksiä ennen palautusta", icon: "warn" }] },
  { day: 11, offset: 10, label: "8.5",  phase: "B", focus: "Simulaation purku + Mikrotalous teoria", isSimDay: false, isRestDay: false, target: 40,
    tasks: [{ text: "Käy läpi kaikki väärät vastaukset", href: "/edistyminen", icon: "review" }, { text: "Lue teoria: mikrotalous", href: "/teoria", icon: "study" }, { text: "20 kys: mikrotalous", href: "/harjoituskoe?topic=mikrotalous&limit=20", icon: "quiz" }] },
  { day: 12, offset: 11, label: "9.5",  phase: "B", focus: "Mikrotalous — syvennys", isSimDay: false, isRestDay: false, target: 40,
    tasks: [{ text: "Kertausjono", href: "/kertaus", icon: "review" }, { text: "40 kys: mikrotalous", href: "/harjoituskoe?topic=mikrotalous&limit=40", icon: "quiz" }, { text: "Ansat: mikrotalous", href: "/ansat", icon: "warn" }] },
  { day: 13, offset: 12, label: "10.5", phase: "B", focus: "Makrotalous — teoria", isSimDay: false, isRestDay: false, target: 40,
    tasks: [{ text: "Lue teoria: makrotalous", href: "/teoria", icon: "study" }, { text: "40 kys: makrotalous", href: "/harjoituskoe?topic=makrotalous&limit=40", icon: "quiz" }, { text: "Kaavat: makrotalous", href: "/kaavat", icon: "study" }] },
  { day: 14, offset: 13, label: "11.5", phase: "B", focus: "Makrotalous — syvennys", isSimDay: false, isRestDay: false, target: 40,
    tasks: [{ text: "Kertausjono", href: "/kertaus", icon: "review" }, { text: "40 kys: makrotalous", href: "/harjoituskoe?topic=makrotalous&limit=40", icon: "quiz" }, { text: "Ansat: makrotalous", href: "/ansat", icon: "warn" }] },
  { day: 15, offset: 14, label: "12.5", phase: "B", focus: "Ulkomaankauppa + Valuutta", isSimDay: false, isRestDay: false, target: 40,
    tasks: [{ text: "Lue teoria: ulkomaankauppa + valuutta", href: "/teoria", icon: "study" }, { text: "20 kys: ulkomaankauppa", href: "/harjoituskoe?topic=ulkomaankauppa&limit=20", icon: "quiz" }, { text: "20 kys: valuutta", href: "/harjoituskoe?topic=valuutta&limit=20", icon: "quiz" }] },
  { day: 16, offset: 15, label: "13.5", phase: "B", focus: "Verotus — teoria + harjoittelu", isSimDay: false, isRestDay: false, target: 40,
    tasks: [{ text: "Lue teoria: verotus", href: "/teoria", icon: "study" }, { text: "40 kys: verotus", href: "/harjoituskoe?topic=verotus&limit=40", icon: "quiz" }, { text: "Ansat: verotus", href: "/ansat", icon: "warn" }] },

  // ── Phase C: Remaining topics (Days 17-21) ──
  { day: 17, offset: 16, label: "14.5", phase: "C", focus: "Rahoitus + Sijoittaminen", isSimDay: false, isRestDay: false, target: 40,
    tasks: [{ text: "Lue teoria: rahoitus + sijoittaminen", href: "/teoria", icon: "study" }, { text: "20 kys: rahoitus", href: "/harjoituskoe?topic=rahoitus&limit=20", icon: "quiz" }, { text: "20 kys: sijoittaminen", href: "/harjoituskoe?topic=sijoittaminen&limit=20", icon: "quiz" }] },
  { day: 18, offset: 17, label: "15.5", phase: "C", focus: "Kestävä kehitys + Logiikka", isSimDay: false, isRestDay: false, target: 40,
    tasks: [{ text: "Lue teoria: kestävä kehitys + logiikka", href: "/teoria", icon: "study" }, { text: "20 kys: kestävä kehitys", href: "/harjoituskoe?topic=kestava_kehitys&limit=20", icon: "quiz" }, { text: "20 kys: logiikka", href: "/harjoituskoe?topic=logiikka&limit=20", icon: "quiz" }] },
  { day: 19, offset: 18, label: "16.5", phase: "C", focus: "Aineistotehtävät — taulukoiden hallinta", isSimDay: false, isRestDay: false, target: 36,
    tasks: [{ text: "Aineistotehtävät (kaikki 24 set)", href: "/aineisto", icon: "study" }, { text: "Kertausjono", href: "/kertaus", icon: "review" }] },
  { day: 20, offset: 19, label: "17.5", phase: "C", focus: "SIMULAATIO 2 — 80 kysymystä", isSimDay: true, isRestDay: false, target: 80,
    tasks: [{ text: "🎯 Täysi simulaatio (80Q, 180min)", href: "/simulaatio", icon: "sim" }, { text: "Ajasta itse — ei keskeytyksiä", icon: "warn" }] },
  { day: 21, offset: 20, label: "18.5", phase: "C", focus: "Simulaation purku + kaikkien aiheiden kertaus", isSimDay: false, isRestDay: false, target: 40,
    tasks: [{ text: "Käy väärät vastaukset läpi", href: "/edistyminen", icon: "review" }, { text: "40 kys: heikoimmat aiheet", href: "/harjoituskoe?mode=heikot&limit=40", icon: "quiz" }, { text: "Kertausjono — tyhjennä", href: "/kertaus", icon: "review" }] },

  // ── Phase D: Intensive simulation + reinforcement (Days 22-28) ──
  { day: 22, offset: 21, label: "19.5", phase: "D", focus: "Ansat + heikoimmat aiheet", isSimDay: false, isRestDay: false, target: 40,
    tasks: [{ text: "Ansaluettelo läpi kokonaan", href: "/ansat", icon: "warn" }, { text: "40 kys: ansat-tila", href: "/harjoituskoe?mode=ansat&limit=40", icon: "quiz" }, { text: "Kaavat: merkitse osatut", href: "/kaavat", icon: "study" }] },
  { day: 23, offset: 22, label: "20.5", phase: "D", focus: "SIMULAATIO 3 — 80 kysymystä", isSimDay: true, isRestDay: false, target: 80,
    tasks: [{ text: "🎯 Täysi simulaatio (80Q, 180min)", href: "/simulaatio", icon: "sim" }, { text: "Merkitse arvaukset! Älä muuta yli 25 tyhjäksi.", icon: "warn" }] },
  { day: 24, offset: 23, label: "21.5", phase: "D", focus: "Purku + matikka-sprint", isSimDay: false, isRestDay: false, target: 40,
    tasks: [{ text: "Simulaation väärät vastaukset", href: "/edistyminen", icon: "review" }, { text: "40 kys: matikka (heikoin)", href: "/harjoituskoe?mode=heikot&limit=40", icon: "quiz" }, { text: "Funktiolaskin-drill", href: "/laskin", icon: "study" }] },
  { day: 25, offset: 24, label: "22.5", phase: "D", focus: "Kaikki kaavat + kertausjono", isSimDay: false, isRestDay: false, target: 20,
    tasks: [{ text: "Kaavakirjasto — osaa kaikki 40", href: "/kaavat", icon: "study" }, { text: "Kertausjono — tyhjennä", href: "/kertaus", icon: "review" }, { text: "Flashcards", href: "/opiskele", icon: "study" }] },
  { day: 26, offset: 25, label: "23.5", phase: "D", focus: "SIMULAATIO 4 — kilpailuolosuhteet", isSimDay: true, isRestDay: false, target: 80,
    tasks: [{ text: "🎯 Täysi simulaatio (80Q, 180min)", href: "/simulaatio", icon: "sim" }, { text: "Tavoite: yli 50/80 oikein", icon: "warn" }] },
  { day: 27, offset: 26, label: "24.5", phase: "D", focus: "Purku + strategian viilaus", isSimDay: false, isRestDay: false, target: 40,
    tasks: [{ text: "Käy väärät läpi — etsi patternit", href: "/edistyminen", icon: "review" }, { text: "Missä aiheen sisäiset ansat toistuvat?", href: "/ansat", icon: "warn" }, { text: "40 kys: heikoimmat aiheet", href: "/harjoituskoe?mode=heikot&limit=40", icon: "quiz" }] },
  { day: 28, offset: 27, label: "25.5", phase: "D", focus: "Aineistotehtävät + kertausjono", isSimDay: false, isRestDay: false, target: 36,
    tasks: [{ text: "Aineistotehtävät — vaikeimmat setit", href: "/aineisto", icon: "study" }, { text: "Kertausjono", href: "/kertaus", icon: "review" }, { text: "Flashcards", href: "/opiskele", icon: "study" }] },

  // ── Phase E: Final stretch (Days 29-35) ──
  { day: 29, offset: 28, label: "26.5", phase: "E", focus: "SIMULAATIO 5 — nopeus + tarkkuus", isSimDay: true, isRestDay: false, target: 80,
    tasks: [{ text: "🎯 Täysi simulaatio (80Q, 180min)", href: "/simulaatio", icon: "sim" }, { text: "Seuraa: kuinka monta tyhjäksi jätät?", icon: "warn" }] },
  { day: 30, offset: 29, label: "27.5", phase: "E", focus: "Simulaation purku + kaava-kertaus", isSimDay: false, isRestDay: false, target: 20,
    tasks: [{ text: "Simulaation purku — heikoimmat", href: "/edistyminen", icon: "review" }, { text: "Kaikki 40 kaavaa läpi", href: "/kaavat", icon: "study" }, { text: "Kertausjono", href: "/kertaus", icon: "review" }] },
  { day: 31, offset: 30, label: "28.5", phase: "E", focus: "Heikoimmat aiheet — massiivinen drill", isSimDay: false, isRestDay: false, target: 60,
    tasks: [{ text: "60 kys: heikoimmat aiheet", href: "/harjoituskoe?mode=heikot&limit=40", icon: "quiz" }, { text: "Kertausjono — tyhjennä", href: "/kertaus", icon: "review" }] },
  { day: 32, offset: 31, label: "29.5", phase: "E", focus: "SIMULAATIO 6 — viimeinen täysi harjoitus", isSimDay: true, isRestDay: false, target: 80,
    tasks: [{ text: "🎯 Täysi simulaatio (80Q, 180min)", href: "/simulaatio", icon: "sim" }, { text: "Tämä on viimeinen iso harjoitus", icon: "warn" }] },
  { day: 33, offset: 32, label: "30.5", phase: "E", focus: "Strategia + ansat + tyhjäksi jättäminen", isSimDay: false, isRestDay: false, target: 20,
    tasks: [{ text: "Ansaluettelo läpi — viimeinen kerta", href: "/ansat", icon: "warn" }, { text: "Kaavat: osaamattomat", href: "/kaavat", icon: "study" }, { text: "20 kys: heikoin aihe", href: "/harjoituskoe?mode=heikot&limit=20", icon: "quiz" }] },
  { day: 34, offset: 33, label: "31.5", phase: "E", focus: "Kertausjono + flashcards — viimeinen taisto", isSimDay: false, isRestDay: false, target: 20,
    tasks: [{ text: "Kertausjono — tyhjennä kaikki", href: "/kertaus", icon: "review" }, { text: "Flashcards: kaavat + ansat", href: "/opiskele", icon: "study" }, { text: "20 kys — ei enempää!", href: "/harjoituskoe?limit=20", icon: "quiz" }] },

  // ── Phase F: Exam eve & exam day ──
  { day: 35, offset: 34, label: "1.6", phase: "F", focus: "LEPOPÄIVÄ — ei harjoituskoetta", isSimDay: false, isRestDay: true, target: 0,
    tasks: [{ text: "Koepäivä-checklist läpi", href: "/koepaiva", icon: "study" }, { text: "Kaavat ja ansat — silmäile vain", href: "/kaavat", icon: "study" }, { text: "Nuku hyvin. Syö hyvin. Varaa aika.", icon: "rest" }] },
  { day: 36, offset: 35, label: "2.6", phase: "F", focus: "LEPOPÄIVÄ — viimeinen rentoutuminen", isSimDay: false, isRestDay: true, target: 0,
    tasks: [{ text: "Koepäivä-checklist — TARKISTA", href: "/koepaiva", icon: "study" }, { text: "Nuku aikaisin. Aseta herätys.", icon: "rest" }, { text: "Olet valmis.", icon: "rest" }] },
  { day: 37, offset: 36, label: "3.6", phase: "EXAM", focus: "🎯 VALINTAKOE F — KOEPÄIVÄ", isSimDay: false, isRestDay: true, target: 0,
    tasks: [{ text: "Koepäivä-checklist", href: "/koepaiva", icon: "study" }, { text: "+1 oikein · −0.5 väärin · 0 tyhjä", icon: "warn" }, { text: "Arvaile vain jos P(oikein) > 33 %", icon: "warn" }] },
];

const PHASE_COLORS: Record<string, string> = {
  A: "#d4a853",
  B: "#5b8fcc",
  C: "#4a9f6a",
  D: "#9a6aaf",
  E: "#cc5b5b",
  F: "#5bccb8",
  EXAM: "#d4a853",
};

const PHASE_NAMES: Record<string, string> = {
  A: "Matikka-sprint",
  B: "Ekonomia osa 1",
  C: "Ekonomia osa 2",
  D: "Simulaatiot",
  E: "Loppukiri",
  F: "Lepopäivät",
  EXAM: "Koepäivä",
};

export default function StudyPlanPage() {
  const [today, setToday] = useState<string>("");
  const [daysLeft, setDaysLeft] = useState<number | null>(null);
  const [examDateLabel, setExamDateLabel] = useState<string>("");
  const [plan, setPlan] = useState<DayPlan[]>([]);

  useEffect(() => {
    const now = new Date();
    const nextExam = getNextExamDate(now);
    const startDate = new Date(nextExam.getFullYear(), nextExam.getMonth(), nextExam.getDate() - 36);
    const startDateStr = formatIsoLocalDate(startDate);
    setToday(formatIsoLocalDate(now));
    setDaysLeft(getDaysUntilExam(now));
    setExamDateLabel(formatFinnishDate(nextExam));
    setPlan(PLAN_TEMPLATE.map((item) => ({ ...item, date: addDays(startDateStr, item.offset) })));
  }, []);

  const todayPlan = today ? plan.find((d) => d.date === today) : undefined;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-serif text-[#d4a853]">36-päivän suunnitelma</h1>
        <p className="text-sm text-[#9a8a6a] mt-1">
          {daysLeft == null
            ? "…"
            : daysLeft > 0
              ? `${daysLeft} päivää kokeeseen · ${examDateLabel}`
              : `Tänään on koepäivä! · ${examDateLabel}`}
        </p>
      </div>

      {/* Phase legend */}
      <div className="flex flex-wrap gap-2 mb-6">
        {Object.entries(PHASE_NAMES).map(([key, name]) => (
          <span key={key} className="text-xs rounded-full px-3 py-1 border font-medium"
            style={{ color: PHASE_COLORS[key], borderColor: `${PHASE_COLORS[key]}40`, background: `${PHASE_COLORS[key]}15` }}>
            {key !== "EXAM" ? `Vaihe ${key}` : ""} {name}
          </span>
        ))}
      </div>

      {/* Today's spotlight */}
      {todayPlan && (
        <div className="mb-6 rounded-xl border-2 p-5" style={{ borderColor: PHASE_COLORS[todayPlan.phase], background: `${PHASE_COLORS[todayPlan.phase]}08` }}>
          <div className="flex items-center gap-2 mb-3">
            <Zap className="w-5 h-5" style={{ color: PHASE_COLORS[todayPlan.phase] }} />
            <span className="font-bold text-[#e8dcc4]">Tänään — Päivä {todayPlan.day}</span>
            <span className="text-xs text-[#9a8a6a]">{todayPlan.label}</span>
          </div>
          <p className="font-semibold text-[#e8dcc4] mb-3">{todayPlan.focus}</p>
          <div className="space-y-2">
            {todayPlan.tasks.map((task, i) => (
              <TaskRow key={i} task={task} />
            ))}
          </div>
          {todayPlan.target > 0 && (
            <div className="mt-3 text-xs text-[#9a8a6a]">Tavoite tänään: <span className="font-mono text-[#d4a853]">{todayPlan.target} kysymystä</span></div>
          )}
        </div>
      )}

      {/* Full plan */}
      <div className="space-y-1">
        {plan.map((day) => {
          const isPast = day.date < today;
          const isToday = day.date === today;
          const isFuture = day.date > today;
          const phaseColor = PHASE_COLORS[day.phase];

          return (
            <div key={day.day}
              className={`rounded-lg border transition-all ${
                isToday   ? "border-[#d4a853] bg-[#d4a853]/5" :
                isPast    ? "border-[#2a2519] bg-[#15130f] opacity-60" :
                day.isSimDay  ? "border-red-800/40 bg-red-900/5" :
                day.isRestDay ? "border-green-800/30 bg-green-900/5" :
                "border-[#3a3228] bg-[#1e1b14]"
              }`}
            >
              <button
                className="w-full text-left px-4 py-3"
                onClick={(e) => {
                  const detail = (e.currentTarget.nextElementSibling as HTMLElement);
                  if (detail) detail.style.display = detail.style.display === "none" ? "block" : "none";
                }}
              >
                <div className="flex items-center gap-3">
                  {/* Day number */}
                  <div className="font-mono text-xs shrink-0 w-6 text-center"
                    style={{ color: isToday ? "#d4a853" : isPast ? "#4a4238" : phaseColor }}>
                    {day.day}
                  </div>

                  {/* Date */}
                  <div className="text-xs text-[#9a8a6a] shrink-0 w-10">{day.label}</div>

                  {/* Phase badge */}
                  <div className="text-xs rounded px-1.5 py-0.5 shrink-0 font-mono"
                    style={{ color: phaseColor, background: `${phaseColor}20` }}>
                    {day.phase}
                  </div>

                  {/* Focus */}
                  <div className={`flex-1 text-sm truncate ${isToday ? "text-[#e8dcc4] font-semibold" : isPast ? "text-[#4a4238]" : "text-[#c9b99a]"}`}>
                    {day.focus}
                  </div>

                  {/* Icons */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isToday && <span className="text-xs text-[#d4a853] font-semibold">← TÄNÄÄN</span>}
                    {isPast  && <CheckCircle2 className="w-4 h-4 text-[#3a3228]" />}
                    {day.isSimDay  && !isPast && <Timer className="w-4 h-4 text-red-400" />}
                    {day.isRestDay && !isPast && <span className="text-xs text-green-400">🌿</span>}
                    {day.target > 0 && isFuture && <span className="text-xs font-mono text-[#9a8a6a]">{day.target}Q</span>}
                  </div>
                </div>
              </button>

              {/* Expandable tasks — hidden by default for past/future, shown for today */}
              <div style={{ display: isToday ? "block" : "none" }}>
                <div className="px-4 pb-3 space-y-1.5 border-t border-[#2a2519] mt-1 pt-2">
                  {day.tasks.map((task, i) => (
                    <TaskRow key={i} task={task} small />
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Padding at bottom */}
      <div className="h-8" />
    </div>
  );
}

type TaskIcon = "quiz" | "sim" | "review" | "study" | "rest" | "warn";

function taskIcon(icon: TaskIcon) {
  if (icon === "quiz")   return <FlaskConical className="w-3.5 h-3.5 text-[#d4a853]" />;
  if (icon === "sim")    return <Timer className="w-3.5 h-3.5 text-red-400" />;
  if (icon === "review") return <RotateCcw className="w-3.5 h-3.5 text-purple-400" />;
  if (icon === "study")  return <BookOpen className="w-3.5 h-3.5 text-blue-400" />;
  if (icon === "warn")   return <AlertTriangle className="w-3.5 h-3.5 text-orange-400" />;
  return <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />;
}

function TaskRow({ task, small }: { task: DayPlan["tasks"][0]; small?: boolean }) {
  const inner = (
    <div className={`flex items-center gap-2 ${small ? "text-xs" : "text-sm"}`}>
      {taskIcon(task.icon)}
      <span className={task.href ? "text-[#c9b99a] hover:text-[#d4a853]" : "text-[#9a8a6a]"}>{task.text}</span>
    </div>
  );
  if (task.href) {
    return <Link href={task.href}>{inner}</Link>;
  }
  return <div>{inner}</div>;
}
