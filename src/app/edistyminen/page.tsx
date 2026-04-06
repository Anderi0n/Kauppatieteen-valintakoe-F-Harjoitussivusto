"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { AlertTriangle, BookOpen, Target, TrendingUp, Zap, X, ChevronRight } from "lucide-react";
import {
  Bar, BarChart, Cell, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts";
import { TOPIC_LABELS } from "@/lib/constants";
import { loadState } from "@/lib/storage";
import { loadQuestionsData } from "@/lib/data";
import type { AppState, QuizAttempt, Question, QuestionsData } from "@/lib/types";

// ─── helpers ───
function last14Days() {
  const days: string[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}
function shortDate(iso: string) { const [, m, d] = iso.split("-"); return `${d}.${m}`; }
function acc(correct: number, attempted: number) {
  if (!attempted) return null;
  return Math.round((correct / attempted) * 100);
}
const WEAK = 60; const STRONG = 80;

// ─── Exam Review Overlay ───
function ExamReview({ attempt, questionsData, onClose }: {
  attempt: QuizAttempt;
  questionsData: QuestionsData;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"wrong" | "blank" | "correct">("wrong");
  const [reviewIdx, setReviewIdx] = useState(0);

  const qMap = useMemo(() =>
    new Map(questionsData.questions.map(q => [q.id, q])),
    [questionsData]
  );

  const entries = useMemo(() => {
    return Object.entries(attempt.answers).map(([qId, chosen]) => {
      const q = qMap.get(qId);
      if (!q) return null;
      const isCorrect = chosen === q.correctIndex;
      const isBlank = chosen === null || chosen === undefined;
      const isWrong = !isBlank && !isCorrect;
      return { q, chosen: chosen as number | null, isCorrect, isBlank, isWrong };
    }).filter(Boolean) as { q: Question; chosen: number | null; isCorrect: boolean; isBlank: boolean; isWrong: boolean }[];
  }, [attempt.answers, qMap]);

  const wrong   = entries.filter(e => e.isWrong);
  const blank   = entries.filter(e => e.isBlank);
  const correct = entries.filter(e => e.isCorrect);

  const tabItems = tab === "wrong" ? wrong : tab === "blank" ? blank : correct;
  const current = tabItems[reviewIdx];

  // topic breakdown for this attempt
  const topicMap: Record<string, { correct: number; wrong: number; blank: number }> = {};
  entries.forEach(({ q, isCorrect, isWrong }) => {
    if (!topicMap[q.topic]) topicMap[q.topic] = { correct: 0, wrong: 0, blank: 0 };
    if (isCorrect) topicMap[q.topic].correct++;
    else if (isWrong) topicMap[q.topic].wrong++;
    else topicMap[q.topic].blank++;
  });
  const topicRows = Object.entries(topicMap).map(([topic, v]) => ({
    topic, label: TOPIC_LABELS[topic] ?? topic,
    ...v, total: v.correct + v.wrong + v.blank,
    pct: Math.round((v.correct / (v.correct + v.wrong + v.blank)) * 100),
  })).sort((a, b) => a.pct - b.pct);

  const pctColor = attempt.percentage >= 70 ? "text-green-400" : attempt.percentage >= 50 ? "text-[#d4a853]" : "text-red-400";

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center overflow-y-auto py-6 px-3">
      <div className="w-full max-w-4xl bg-[#1a1710] border border-[#3a3228] rounded-2xl shadow-2xl" onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="flex items-center gap-4 px-6 py-4 border-b border-[#3a3228] bg-[#2a2519] rounded-t-2xl">
          <div className="flex-1">
            <p className="text-lg font-bold text-[#e8dcc4]">
              Koeanalyysi — {new Date(attempt.date).toLocaleDateString("fi-FI", { day: "numeric", month: "long", year: "numeric" })}
            </p>
            <p className="text-xs text-[#9a8a6a]">
              {attempt.mode} · {attempt.topic ? (TOPIC_LABELS[attempt.topic] ?? attempt.topic) : "kaikki aiheet"} · {attempt.totalQuestions} kysymystä
            </p>
          </div>
          <div className="flex items-center gap-4 text-center">
            <div><div className={`text-2xl font-mono font-bold ${pctColor}`}>{attempt.percentage}%</div><div className="text-xs text-[#9a8a6a]">tarkkuus</div></div>
            <div><div className="text-2xl font-mono font-bold text-[#d4a853]">{attempt.score.toFixed(1)}</div><div className="text-xs text-[#9a8a6a]">pistettä</div></div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-[#9a8a6a] hover:text-[#e8dcc4] hover:bg-[#3a3228] transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Stats row */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg bg-green-900/15 border border-green-700/30 p-3 text-center">
              <div className="text-2xl font-mono font-bold text-green-400">{attempt.correct}</div>
              <div className="text-xs text-[#9a8a6a]">oikein</div>
            </div>
            <div className="rounded-lg bg-red-900/15 border border-red-700/30 p-3 text-center">
              <div className="text-2xl font-mono font-bold text-red-400">{attempt.wrong}</div>
              <div className="text-xs text-[#9a8a6a]">väärin</div>
            </div>
            <div className="rounded-lg bg-[#15130f] border border-[#3a3228] p-3 text-center">
              <div className="text-2xl font-mono font-bold text-[#9a8a6a]">{attempt.blank}</div>
              <div className="text-xs text-[#9a8a6a]">tyhjä</div>
            </div>
          </div>

          {/* Topic breakdown */}
          <div className="bg-[#15130f] border border-[#3a3228] rounded-xl p-4">
            <p className="text-sm font-semibold text-[#e8dcc4] mb-3 flex items-center gap-2"><Target size={14} className="text-[#d4a853]" /> Aihekohtainen tulos</p>
            <div className="space-y-2">
              {topicRows.map(({ topic, label, correct: c, total, pct }) => {
                const col = pct >= 70 ? "#4ade80" : pct >= 50 ? "#d4a853" : "#f87171";
                return (
                  <div key={topic}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-[#c9b99a]">{label}</span>
                      <span className="font-mono" style={{ color: col }}>{c}/{total} · {pct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#2a2519] overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: col }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Question review tabs */}
          <div className="bg-[#15130f] border border-[#3a3228] rounded-xl overflow-hidden">
            <div className="flex border-b border-[#3a3228]">
              {([["wrong", `🔴 Väärät (${wrong.length})`, "text-red-300"], ["blank", `⬜ Tyhjät (${blank.length})`, "text-[#9a8a6a]"], ["correct", `✅ Oikein (${correct.length})`, "text-green-300"]] as const).map(([key, label, color]) => (
                <button key={key} onClick={() => { setTab(key as typeof tab); setReviewIdx(0); }}
                  className={`flex-1 py-2.5 text-xs font-semibold transition-colors ${tab === key ? `bg-[#1e1b14] ${color} border-b-2 border-[#d4a853]` : "text-[#9a8a6a] hover:text-[#e8dcc4]"}`}>
                  {label}
                </button>
              ))}
            </div>

            {tabItems.length === 0 ? (
              <div className="p-6 text-center text-[#9a8a6a] text-sm">Ei kysymyksiä tässä kategoriassa.</div>
            ) : (
              <div className="p-4">
                {/* Nav */}
                <div className="flex items-center justify-between mb-4">
                  <button onClick={() => setReviewIdx(v => Math.max(0, v - 1))} disabled={reviewIdx === 0}
                    className="px-3 py-1.5 text-xs border border-[#3a3228] rounded-lg text-[#9a8a6a] hover:text-[#e8dcc4] disabled:opacity-30">← Edellinen</button>
                  <span className="text-xs text-[#9a8a6a] font-mono">{reviewIdx + 1} / {tabItems.length}</span>
                  <button onClick={() => setReviewIdx(v => Math.min(tabItems.length - 1, v + 1))} disabled={reviewIdx >= tabItems.length - 1}
                    className="px-3 py-1.5 text-xs border border-[#3a3228] rounded-lg text-[#9a8a6a] hover:text-[#e8dcc4] disabled:opacity-30">Seuraava →</button>
                </div>

                {current && (
                  <div>
                    <div className="flex flex-wrap gap-2 text-xs mb-3">
                      <span className="bg-[#2a2519] px-2 py-0.5 rounded-full text-[#9a8a6a]">{TOPIC_LABELS[current.q.topic] ?? current.q.topic}</span>
                      <span className={`px-2 py-0.5 rounded-full ${current.q.difficulty === "easy" ? "bg-green-900/30 text-green-300" : current.q.difficulty === "medium" ? "bg-yellow-900/30 text-yellow-300" : "bg-red-900/30 text-red-300"}`}>
                        {current.q.difficulty === "easy" ? "Helppo" : current.q.difficulty === "medium" ? "Keskitaso" : "Vaikea"}
                      </span>
                      {current.q.source?.year && <span className="bg-amber-900/20 text-amber-300 border border-amber-700/30 px-2 py-0.5 rounded-full">KY {current.q.source.year}</span>}
                      {current.q.isTrap && <span className="text-red-300 bg-red-900/20 border border-red-700/30 px-2 py-0.5 rounded-full flex items-center gap-1"><AlertTriangle size={10} /> Ansa</span>}
                    </div>
                    {current.q.context && <p className="text-xs text-[#9a8a6a] bg-[#2a2519] rounded px-3 py-2 mb-3">{current.q.context}</p>}
                    <p className="text-base text-[#e8dcc4] font-medium mb-3 leading-relaxed">{current.q.question}</p>
                    <div className="space-y-2 mb-4">
                      {current.q.options.map((opt, i) => {
                        const isCorrect = i === current.q.correctIndex;
                        const isChosen = i === current.chosen;
                        return (
                          <div key={i} className={`rounded-lg border px-3 py-2.5 text-sm ${isCorrect ? "border-green-500 bg-green-500/10 text-green-200" : isChosen ? "border-red-500 bg-red-500/10 text-red-200" : "border-[#2a2519] text-[#9a8a6a] opacity-50"}`}>
                            <span className="font-mono text-xs mr-2 opacity-60">{String.fromCharCode(65 + i)})</span>
                            {opt}
                            {isCorrect && <span className="float-right text-green-400 text-xs font-bold">✓ OIKEA</span>}
                            {isChosen && !isCorrect && <span className="float-right text-red-400 text-xs">✗ sinä</span>}
                          </div>
                        );
                      })}
                    </div>
                    <div className="rounded-lg border border-[#d4a853]/30 bg-[#1e1b14] p-3">
                      <p className="text-xs font-semibold text-[#d4a853] mb-1">Selitys</p>
                      <p className="text-sm text-[#e8dcc4] leading-relaxed">{current.q.explanation}</p>
                      {current.q.calculation && <p className="text-xs text-[#9a8a6a] mt-2 bg-[#15130f] rounded px-2 py-1 font-mono">{current.q.calculation}</p>}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main ───
export default function ProgressPage() {
  const [state, setState] = useState<AppState | null>(null);
  const [reviewAttempt, setReviewAttempt] = useState<QuizAttempt | null>(null);
  const [questionsData, setQuestionsData] = useState<QuestionsData | null>(null);
  const [loadingReview, setLoadingReview] = useState(false);

  useEffect(() => { setState(loadState()); }, []);

  async function openReview(attempt: QuizAttempt) {
    setLoadingReview(true);
    let qd = questionsData;
    if (!qd) { qd = await loadQuestionsData(); setQuestionsData(qd); }
    setReviewAttempt(attempt);
    setLoadingReview(false);
  }

  const attempts = state?.attempts ?? [];
  const totalQ   = attempts.reduce((s, a) => s + a.totalQuestions, 0);
  const avgPct   = attempts.length ? Math.round(attempts.reduce((s, a) => s + a.percentage, 0) / attempts.length) : 0;
  const studied  = (state?.studiedFormulas.length ?? 0) + (state?.studiedTraps.length ?? 0) + (state?.studiedTopics.length ?? 0);
  const dueCount = Object.values(state?.questionStats ?? {}).filter(s => s.wrong > 0 || s.blank > 0 || Date.parse(s.due) <= Date.now()).length;

  const days = last14Days();
  const dailyData = days.map(day => ({ day: shortDate(day), questions: state?.dailyLog[day]?.questions ?? 0 }));

  const topicEntries = Object.entries(state?.topicProgress ?? {})
    .filter(([k, v]) => k !== "all" && v.attempted > 0)
    .map(([topic, v]) => ({ topic, label: TOPIC_LABELS[topic] ?? topic, pct: acc(v.correct, v.attempted) ?? 0, attempted: v.attempted, correct: v.correct }))
    .sort((a, b) => a.pct - b.pct);

  const weakTopics   = topicEntries.filter(t => t.pct < WEAK);
  const strongTopics = topicEntries.filter(t => t.pct >= STRONG);
  const mediumTopics = topicEntries.filter(t => t.pct >= WEAK && t.pct < STRONG);

  // Strategic plan based on all-time accuracy
  const alwaysAnswer = topicEntries.filter(t => t.pct >= 67);
  const answerIfSure = topicEntries.filter(t => t.pct >= 40 && t.pct < 67);
  const alwaysSkip   = topicEntries.filter(t => t.pct < 40);

  const hasSomeData = attempts.length > 0;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {reviewAttempt && questionsData && (
        <ExamReview attempt={reviewAttempt} questionsData={questionsData} onClose={() => setReviewAttempt(null)} />
      )}

      <h1 className="text-3xl font-serif text-[#d4a853] mb-2">Edistyminen</h1>
      <p className="text-sm text-[#9a8a6a] mb-6">Kaikki data tallennetaan tähän selaimeen.</p>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
        <Metric label="Kokeita"     value={attempts.length} />
        <Metric label="Kysymyksiä"  value={totalQ} />
        <Metric label="Keskiarvo"   value={`${avgPct}%`} color={avgPct >= 70 ? "#4ade80" : avgPct >= 50 ? "#d4a853" : "#f87171"} />
        <Metric label="Opittuja"    value={studied} />
        <Metric label="Kertausjono" value={dueCount} color={dueCount > 20 ? "#f87171" : "#d4a853"} />
      </div>

      {!hasSomeData ? (
        <div className="bg-[#1e1b14] border border-[#3a3228] rounded-lg p-10 text-center">
          <TrendingUp className="w-10 h-10 text-[#d4a853] mx-auto mb-3" />
          <p className="text-[#9a8a6a] mb-5">Tee ensin muutama harjoituskoe, niin tilastot ilmestyvät tähän.</p>
          <Link href="/harjoituskoe" className="inline-flex bg-[#d4a853] text-[#15130f] font-semibold rounded-md px-5 py-2.5 text-sm">Aloita harjoittelu</Link>
        </div>
      ) : (
        <div className="space-y-5">

          {/* Weak-spot alert */}
          {weakTopics.length > 0 && (
            <div className="rounded-lg border border-red-800/50 bg-red-900/10 p-4">
              <div className="flex items-center gap-2 text-red-300 font-semibold mb-2"><AlertTriangle className="w-4 h-4" /> Panostettavat aiheet (alle {WEAK}% tarkkuus)</div>
              <div className="flex flex-wrap gap-2">
                {weakTopics.map(t => (
                  <Link key={t.topic} href={`/harjoituskoe?topic=${t.topic}`}
                    className="flex items-center gap-1.5 bg-red-900/20 border border-red-700/40 rounded-full px-3 py-1 text-xs text-red-200 hover:bg-red-900/40 transition-colors">
                    <span className="font-medium">{t.label}</span><span className="font-mono">{t.pct}%</span>
                  </Link>
                ))}
              </div>
              <p className="text-xs text-red-400/70 mt-2">Klikkaa aihetta tehdäksesi kohdennetun harjoituskokeen.</p>
            </div>
          )}

          {/* ── STRATEGIC PLAN ── */}
          {topicEntries.length >= 3 && (
            <div className="rounded-xl border-2 border-[#d4a853]/50 bg-[#1a1710] p-5 space-y-4">
              <div>
                <h2 className="text-lg font-bold text-[#d4a853] mb-0.5">⚔️ Henkilökohtainen kokestrategia</h2>
                <p className="text-xs text-[#9a8a6a]">Perustuu kaikkien kokeittesi dataan. Päivittyy automaattisesti kun harjoittelet lisää.</p>
              </div>

              <div className="rounded-lg bg-[#15130f] border border-[#3a3228] p-3 text-sm text-[#9a8a6a]">
                <strong className="text-[#e8dcc4]">Perusmatematiikka:</strong> Oikein +1 · Väärin −0.5 · Tyhjä 0 · Vastaa VAIN jos tarkkuus ≥67% TAI pystyt eliminoimaan 2+ vaihtoehtoa.
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {alwaysAnswer.length > 0 && (
                  <div className="rounded-lg bg-green-900/10 border border-green-700/40 p-3">
                    <p className="text-xs font-bold text-green-300 mb-2">✅ VASTAA AINA</p>
                    <div className="flex flex-wrap gap-1.5">
                      {alwaysAnswer.sort((a,b)=>b.pct-a.pct).map(t => (
                        <span key={t.topic} className="text-xs bg-green-900/20 border border-green-700/30 rounded-full px-2 py-0.5 text-green-200">{t.label} {t.pct}%</span>
                      ))}
                    </div>
                  </div>
                )}
                {answerIfSure.length > 0 && (
                  <div className="rounded-lg bg-yellow-900/10 border border-yellow-700/40 p-3">
                    <p className="text-xs font-bold text-yellow-300 mb-2">🟡 VAIN JOS VARMA</p>
                    <div className="flex flex-wrap gap-1.5">
                      {answerIfSure.sort((a,b)=>b.pct-a.pct).map(t => (
                        <span key={t.topic} className="text-xs bg-yellow-900/20 border border-yellow-700/30 rounded-full px-2 py-0.5 text-yellow-200">{t.label} {t.pct}%</span>
                      ))}
                    </div>
                  </div>
                )}
                {alwaysSkip.length > 0 && (
                  <div className="rounded-lg bg-red-900/10 border border-red-700/40 p-3">
                    <p className="text-xs font-bold text-red-300 mb-2">🔴 JÄTÄ TYHJÄKSI</p>
                    <div className="flex flex-wrap gap-1.5">
                      {alwaysSkip.sort((a,b)=>a.pct-b.pct).map(t => (
                        <span key={t.topic} className="text-xs bg-red-900/20 border border-red-700/30 rounded-full px-2 py-0.5 text-red-200">{t.label} {t.pct}%</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Activity chart */}
          <div className="bg-[#1e1b14] border border-[#3a3228] rounded-lg p-4">
            <div className="flex items-center gap-2 mb-4"><Zap className="w-4 h-4 text-[#d4a853]" /><h2 className="font-semibold text-[#e8dcc4]">Päivittäinen aktiivisuus — 14 pv</h2></div>
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={dailyData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                <XAxis dataKey="day" tick={{ fill: "#9a8a6a", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#9a8a6a", fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ background: "#1e1b14", border: "1px solid #3a3228", borderRadius: 8, fontSize: 12 }} labelStyle={{ color: "#d4a853", fontWeight: 600 }} itemStyle={{ color: "#e8dcc4" }} formatter={(v) => [`${v} kysymystä`, ""]} />
                <Bar dataKey="questions" radius={[3, 3, 0, 0]}>
                  {dailyData.map((entry, idx) => <Cell key={idx} fill={entry.questions > 0 ? "#d4a853" : "#2a2519"} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Topic accuracy + strength/weakness */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-[#1e1b14] border border-[#3a3228] rounded-lg p-4">
              <div className="flex items-center gap-2 mb-4"><Target className="w-4 h-4 text-[#d4a853]" /><h2 className="font-semibold text-[#e8dcc4]">Aihekohtainen tarkkuus</h2></div>
              {topicEntries.length === 0 ? <p className="text-sm text-[#9a8a6a]">Ei vielä dataa.</p> : (
                <div className="space-y-2.5">
                  {topicEntries.map(({ topic, label, pct, attempted }) => {
                    const barColor = pct >= STRONG ? "#4ade80" : pct >= WEAK ? "#d4a853" : "#f87171";
                    return (
                      <div key={topic}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-[#c9b99a]">{label}</span>
                          <span className="font-mono" style={{ color: barColor }}>{pct}% · {attempted} kpl</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[#2a2519] overflow-hidden">
                          <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: barColor }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="space-y-3">
              {strongTopics.length > 0 && (
                <div className="bg-[#1e1b14] border border-green-800/40 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-green-300 text-sm font-semibold mb-2"><div className="w-2 h-2 rounded-full bg-green-500" /> Vahvuudet (≥{STRONG}%)</div>
                  <div className="flex flex-wrap gap-1.5">
                    {strongTopics.map(t => <span key={t.topic} className="text-xs rounded-full bg-green-900/20 border border-green-700/30 px-2.5 py-1 text-green-200">{t.label} {t.pct}%</span>)}
                  </div>
                </div>
              )}
              {mediumTopics.length > 0 && (
                <div className="bg-[#1e1b14] border border-yellow-800/40 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-yellow-300 text-sm font-semibold mb-2"><div className="w-2 h-2 rounded-full bg-yellow-500" /> Kehittyvät ({WEAK}–{STRONG - 1}%)</div>
                  <div className="flex flex-wrap gap-1.5">
                    {mediumTopics.map(t => <span key={t.topic} className="text-xs rounded-full bg-yellow-900/20 border border-yellow-700/30 px-2.5 py-1 text-yellow-200">{t.label} {t.pct}%</span>)}
                  </div>
                </div>
              )}
              <div className="bg-[#1e1b14] border border-[#3a3228] rounded-lg p-4">
                <div className="flex items-center gap-2 text-[#d4a853] text-sm font-semibold mb-3"><BookOpen className="w-4 h-4" /> Tänään suositellaan</div>
                <div className="space-y-2">
                  {dueCount > 0 && (
                    <Link href="/kertaus" className="flex items-center justify-between rounded-md bg-[#15130f] border border-[#3a3228] px-3 py-2 hover:border-[#d4a853] transition-colors">
                      <span className="text-sm text-[#e8dcc4]">Kertausjono</span><span className="text-xs font-mono text-[#d4a853]">{dueCount} kpl</span>
                    </Link>
                  )}
                  {weakTopics.slice(0, 2).map(t => (
                    <Link key={t.topic} href={`/harjoituskoe?topic=${t.topic}`} className="flex items-center justify-between rounded-md bg-[#15130f] border border-[#3a3228] px-3 py-2 hover:border-[#d4a853] transition-colors">
                      <span className="text-sm text-[#e8dcc4]">{t.label}</span><span className="text-xs font-mono text-red-400">{t.pct}% → paranna</span>
                    </Link>
                  ))}
                  <Link href="/simulaatio" className="flex items-center justify-between rounded-md bg-[#15130f] border border-[#3a3228] px-3 py-2 hover:border-[#d4a853] transition-colors">
                    <span className="text-sm text-[#e8dcc4]">Simulaatio (40 kys.)</span><span className="text-xs text-[#9a8a6a]">+1 / −0.5</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Attempts table — clickable */}
          <div className="bg-[#1e1b14] border border-[#3a3228] rounded-lg p-4">
            <h2 className="font-semibold text-[#e8dcc4] mb-1">Viimeisimmät kokeet</h2>
            <p className="text-xs text-[#9a8a6a] mb-3">Klikkaa riviä nähdäksesi täyden koeanalyysin kysymys kysymykseltä.</p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-[#9a8a6a] border-b border-[#3a3228]">
                    <th className="text-left pb-2 pr-4">Päivä</th>
                    <th className="text-left pb-2 pr-4">Tila</th>
                    <th className="text-left pb-2 pr-4">Aihe</th>
                    <th className="text-right pb-2 pr-4">Kpl</th>
                    <th className="text-right pb-2 pr-4">Oikein</th>
                    <th className="text-right pb-2 pr-2">Pisteet</th>
                    <th className="pb-2"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2a2519]">
                  {attempts.slice(0, 20).map(a => {
                    const pctColor = a.percentage >= 70 ? "text-green-300" : a.percentage >= 50 ? "text-[#d4a853]" : "text-red-300";
                    return (
                      <tr key={a.id}
                        onClick={() => openReview(a)}
                        className="hover:bg-[#2a2519] cursor-pointer transition-colors group">
                        <td className="py-2 pr-4 text-[#9a8a6a] whitespace-nowrap">{new Date(a.date).toLocaleDateString("fi-FI")}</td>
                        <td className="py-2 pr-4 text-[#c9b99a] capitalize">{a.mode}</td>
                        <td className="py-2 pr-4 text-[#c9b99a]">{TOPIC_LABELS[a.topic ?? ""] ?? "Kaikki"}</td>
                        <td className="py-2 pr-4 text-right font-mono text-[#9a8a6a]">{a.totalQuestions}</td>
                        <td className={`py-2 pr-4 text-right font-mono ${pctColor}`}>{a.percentage}%</td>
                        <td className="py-2 pr-2 text-right font-mono text-[#d4a853]">{a.score.toFixed(1)}</td>
                        <td className="py-2 pl-1">
                          {loadingReview
                            ? <span className="text-xs text-[#9a8a6a]">…</span>
                            : <ChevronRight size={14} className="text-[#3a3228] group-hover:text-[#d4a853] transition-colors" />}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}

function Metric({ label, value, color = "#d4a853" }: { label: string; value: string | number; color?: string }) {
  return (
    <div className="bg-[#1e1b14] border border-[#3a3228] rounded-lg p-4">
      <div className="text-xs uppercase tracking-wider text-[#9a8a6a] mb-1">{label}</div>
      <div className="font-mono text-2xl font-bold" style={{ color }}>{value}</div>
    </div>
  );
}
