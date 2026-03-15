"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, RotateCcw, TrendingUp } from "lucide-react";
import { loadQuestionsData } from "@/lib/data";
import { DIFFICULTY_LABELS, SCORING, TOPIC_LABELS } from "@/lib/constants";
import { getWeakTopics, loadState, saveAttempt } from "@/lib/storage";
import { shuffle } from "@/lib/utils";
import type { Difficulty, Question, QuestionsData } from "@/lib/types";

type Mode = "normaali" | "ansat" | "heikot" | "uudet" | "harjoitellut" | "kokeet";

const TOPIC_IDS = Object.keys(TOPIC_LABELS);
const EXAM_YEARS = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025] as const;
type ExamYear = typeof EXAM_YEARS[number] | "";

export default function QuizPage() {
  const [questionsData, setQuestionsData] = useState<QuestionsData | null>(null);
  const [loadError, setLoadError]         = useState(false);
  const [mode, setMode]               = useState<Mode>("normaali");
  const [topic, setTopic]             = useState<string>("");
  const [difficulty, setDifficulty]   = useState<Difficulty | "">("");
  const [examYear, setExamYear]       = useState<ExamYear>("");
  const [questionLimit, setLimit]     = useState<20 | 40 | "all">(20);
  const [onlyUnseen, setOnlyUnseen]   = useState(false);
  const [started, setStarted]         = useState(false);
  const [current, setCurrent]         = useState(0);
  const [answers, setAnswers]         = useState<Record<string, number | null>>({});
  const [saved, setSaved]             = useState(false);
  const [reviewWrong, setReviewWrong] = useState(false);

  useEffect(() => {
    loadQuestionsData().then(setQuestionsData).catch(() => setLoadError(true));
  }, []);

  // Read URL params (topic / mode from dashboard links)
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const m = p.get("mode");
    const t = p.get("topic");
    if (m === "ansat" || m === "heikot" || m === "uudet" || m === "harjoitellut" || m === "kokeet") setMode(m as Mode);
    if (t) setTopic(t);
  }, []);

  const allQuestions = useMemo(() => {
    if (!questionsData) return [];
    const state = loadState();
    const seenIds = new Set(Object.keys(state?.questionStats ?? {}));

    let items = [...questionsData.questions];
    if (mode === "ansat")        items = items.filter((q) => q.isTrap);
    if (mode === "kokeet") {
      items = items.filter((q) => !!q.source?.year);
      if (examYear) items = items.filter((q) => q.source?.year === examYear);
      if (onlyUnseen) items = items.filter((q) => !seenIds.has(q.id));
    }
    if (mode === "heikot") {
      const weak = getWeakTopics(state);
      if (weak.length) items = items.filter((q) => weak.includes(q.topic));
    }
    if (mode === "uudet")        items = items.filter((q) => !seenIds.has(q.id));
    if (mode === "harjoitellut") items = shuffle(items.filter((q) => seenIds.has(q.id)));

    if (topic)      items = items.filter((q) => q.topic === topic);
    if (difficulty) items = items.filter((q) => q.difficulty === difficulty);
    if (!topic && mode !== "harjoitellut") items = interleaveByTopic(items);
    return questionLimit === "all" ? items : items.slice(0, questionLimit);
  }, [difficulty, examYear, mode, onlyUnseen, questionLimit, questionsData, topic]);

  // If "review wrong answers" is active, filter to only the ones got wrong
  const quizQuestions = useMemo(() => {
    if (!reviewWrong) return allQuestions;
    return allQuestions.filter((q) => answers[q.id] !== undefined && answers[q.id] !== q.correctIndex);
  }, [allQuestions, answers, reviewWrong]);

  const active   = quizQuestions[current];
  const answered = Object.keys(answers).filter((id) => quizQuestions.some((q) => q.id === id)).length;
  const correct  = quizQuestions.filter((q) => answers[q.id] === q.correctIndex).length;
  const wrong    = quizQuestions.filter((q) => answers[q.id] !== undefined && answers[q.id] !== null && answers[q.id] !== q.correctIndex).length;
  // blank = everything that isn't correct or wrong (null answers + unanswered)
  const blank    = quizQuestions.length - correct - wrong;
  const score    = correct * SCORING.correct + wrong * SCORING.wrong;
  const finished = started && quizQuestions.length > 0 &&
    quizQuestions.every((q) => answers[q.id] !== undefined);

  // Per-topic breakdown for results screen
  const topicBreakdown = useMemo(() => {
    if (!finished) return [];
    const map: Record<string, { correct: number; total: number }> = {};
    quizQuestions.forEach((q) => {
      if (!map[q.topic]) map[q.topic] = { correct: 0, total: 0 };
      map[q.topic].total += 1;
      if (answers[q.id] === q.correctIndex) map[q.topic].correct += 1;
    });
    return Object.entries(map)
      .map(([t, v]) => ({ topic: t, ...v, pct: Math.round((v.correct / v.total) * 100) }))
      .sort((a, b) => a.pct - b.pct);
  }, [finished, quizQuestions, answers]);

  useEffect(() => {
    if (!finished || saved) return;
    saveAttempt({
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      mode: mode as "normaali" | "ansat" | "heikot",
      topic: topic || null,
      difficulty: difficulty || null,
      totalQuestions: quizQuestions.length,
      correct, wrong, blank, score,
      maxScore: quizQuestions.length,
      percentage: Math.round((correct / quizQuestions.length) * 100),
      answers,
    }, quizQuestions);
    setSaved(true);
  }, [answers, blank, correct, difficulty, finished, mode, quizQuestions.length, saved, score, topic, wrong]);

  function resetQuiz() {
    setStarted(false);
    setCurrent(0);
    setAnswers({});
    setSaved(false);
    setReviewWrong(false);
  }

  function switchMode(m: Mode) {
    setMode(m);
    setExamYear("");
    resetQuiz();
  }

  function startReviewWrong() {
    setReviewWrong(true);
    setCurrent(0);
  }

  // Skip current question (records null = blank) and advance
  function skip() {
    if (!active) return;
    setAnswers((prev) => ({ ...prev, [active.id]: null }));
    setCurrent((v) => Math.min(quizQuestions.length - 1, v + 1));
  }

  // Finish early — mark all still-unanswered as blank then let effect save
  function finishNow() {
    const blanks: Record<string, null> = {};
    quizQuestions.forEach((q) => {
      if (answers[q.id] === undefined) blanks[q.id] = null;
    });
    setAnswers((prev) => ({ ...prev, ...blanks }));
  }

  // Loading / error state
  if (!questionsData) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-serif text-[#d4a853]">Harjoituskoe</h1>
        </div>
        <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
          {loadError ? (
            <>
              <p className="text-red-400 text-sm">Kysymysten lataus epäonnistui.</p>
              <button
                onClick={() => { setLoadError(false); loadQuestionsData().then(setQuestionsData).catch(() => setLoadError(true)); }}
                className="bg-[#d4a853] text-[#15130f] font-semibold rounded-md px-4 py-2 text-sm"
              >
                Yritä uudelleen
              </button>
            </>
          ) : (
            <div className="text-[#9a8a6a] text-sm animate-pulse">Ladataan kysymyksiä…</div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-serif text-[#d4a853]">Harjoituskoe</h1>
        <p className="text-sm text-[#9a8a6a] mt-1">Valitse rajaukset, vastaa, katso selitys heti vastauksen jälkeen.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-5">
        {/* Sidebar */}
        <aside className="bg-[#1e1b14] border border-[#3a3228] rounded-lg p-4 h-fit">
          <div className="space-y-4">
            <Field label="Tila">
              <select value={mode} onChange={(e) => switchMode(e.target.value as Mode)}
                className="w-full bg-[#15130f] border border-[#3a3228] rounded-md px-3 py-2 text-sm text-[#e8dcc4]">
                <option value="normaali">Normaali</option>
                <option value="kokeet">📋 Koekysymykset</option>
                <option value="uudet">⭐ Uudet kysymykset</option>
                <option value="harjoitellut">🔁 Harjoitellut uudelleen</option>
                <option value="ansat">⚠️ Vain ansat</option>
                <option value="heikot">📉 Heikoimmat aiheet</option>
              </select>
            </Field>
            {mode === "kokeet" && (
              <Field label="Vuosi">
                <select value={examYear} onChange={(e) => { setExamYear(e.target.value === "" ? "" : Number(e.target.value) as ExamYear); resetQuiz(); }}
                  className="w-full bg-[#15130f] border border-[#3a3228] rounded-md px-3 py-2 text-sm text-[#e8dcc4]">
                  <option value="">Kaikki vuodet</option>
                  {EXAM_YEARS.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </Field>
            )}
            {mode === "kokeet" && (
              <>
                <label className="flex items-center gap-2 text-xs text-[#9a8a6a] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={onlyUnseen}
                    onChange={(e) => { setOnlyUnseen(e.target.checked); resetQuiz(); }}
                    className="accent-[#d4a853]"
                  />
                  Vain vastamattomat
                </label>
                <div className="text-xs px-3 py-2 rounded-lg border bg-amber-900/20 border-amber-700/30 text-amber-300 space-y-1">
                  <div>
                    {examYear
                      ? `${allQuestions.filter((q) => !q.missingContext).length} / ${allQuestions.length} kysymystä vuodelta ${examYear}`
                      : `${allQuestions.filter((q) => !q.missingContext).length} / ${allQuestions.length} oikeaa koekysymystä (2018–2025)`}
                  </div>
                  {allQuestions.some((q) => q.missingContext) && (
                    <div className="text-orange-400/80 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      {allQuestions.filter((q) => q.missingContext).length} kysymyksessä puuttuu kuvio/taulukko
                    </div>
                  )}
                </div>
              </>
            )}
            {(mode === "uudet" || mode === "harjoitellut") && (
              <div className={`text-xs px-3 py-2 rounded-lg border ${
                mode === "uudet"
                  ? "bg-blue-900/20 border-blue-700/30 text-blue-300"
                  : "bg-purple-900/20 border-purple-700/30 text-purple-300"
              }`}>
                {mode === "uudet"
                  ? `${allQuestions.length} kysymystä joita et ole vielä nähnyt`
                  : `${allQuestions.length} aiemmin harjoiteltua kysymystä`}
              </div>
            )}
            <Field label="Aihe">
              <select value={topic} onChange={(e) => { setTopic(e.target.value); resetQuiz(); }}
                className="w-full bg-[#15130f] border border-[#3a3228] rounded-md px-3 py-2 text-sm text-[#e8dcc4]">
                <option value="">Kaikki aiheet</option>
                {TOPIC_IDS.map((id) => (
                  <option key={id} value={id}>{TOPIC_LABELS[id] ?? id}</option>
                ))}
              </select>
            </Field>
            <Field label="Vaikeustaso">
              <select value={difficulty} onChange={(e) => { setDifficulty(e.target.value as Difficulty | ""); resetQuiz(); }}
                className="w-full bg-[#15130f] border border-[#3a3228] rounded-md px-3 py-2 text-sm text-[#e8dcc4]">
                <option value="">Kaikki</option>
                <option value="easy">Helppo</option>
                <option value="medium">Keskitaso</option>
                <option value="hard">Vaikea</option>
              </select>
            </Field>
            <Field label="Kysymyksiä">
              <select value={questionLimit} onChange={(e) => { setLimit(e.target.value === "all" ? "all" : Number(e.target.value) as 20 | 40); resetQuiz(); }}
                className="w-full bg-[#15130f] border border-[#3a3228] rounded-md px-3 py-2 text-sm text-[#e8dcc4]">
                <option value={20}>20 kysymystä</option>
                <option value={40}>40 kysymystä</option>
                <option value="all">Kaikki osuvat</option>
              </select>
            </Field>

            {!started || finished ? (
              <button
                onClick={() => { resetQuiz(); setStarted(true); }}
                disabled={!allQuestions.length}
                className="w-full bg-[#d4a853] text-[#15130f] font-semibold rounded-md px-4 py-2 text-sm disabled:opacity-40 hover:bg-[#c49843] transition-colors"
              >
                {finished ? "Uusi koe" : `Aloita — ${allQuestions.length} kysymystä`}
              </button>
            ) : (
              <button
                onClick={finishNow}
                className="w-full border border-[#d4a853] text-[#d4a853] font-semibold rounded-md px-4 py-2 text-sm hover:bg-[#d4a853]/10 transition-colors"
              >
                Lopeta koe ({answered}/{quizQuestions.length})
              </button>
            )}
            <button onClick={resetQuiz} className="w-full flex items-center justify-center gap-2 border border-[#3a3228] rounded-md px-4 py-2 text-sm text-[#9a8a6a] hover:text-[#e8dcc4] transition-colors">
              <RotateCcw className="w-4 h-4" /> Nollaa
            </button>
          </div>
        </aside>

        {/* Main panel */}
        <section className="bg-[#1e1b14] border border-[#3a3228] rounded-lg p-5 min-h-[520px] flex flex-col">
          <div className="flex-1">
            {!started
              ? <EmptyState count={allQuestions.length} />
              : active
              ? (
                <QuestionView
                  question={active}
                  index={current}
                  total={quizQuestions.length}
                  chosen={answers[active.id]}
                  onChoose={(choice) => setAnswers((prev) => ({ ...prev, [active.id]: choice }))}
                />
              )
              : null
            }
          </div>

          {/* Navigation */}
          {started && !finished && (
            <div className="mt-6 pt-4 border-t border-[#3a3228] space-y-2">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => setCurrent((v) => Math.max(0, v - 1))}
                  disabled={current === 0}
                  className="flex items-center gap-2 px-3 py-2 rounded-md border border-[#3a3228] text-sm text-[#9a8a6a] hover:text-[#e8dcc4] disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" /> Edellinen
                </button>
                <div className="text-xs text-[#9a8a6a]">{answered}/{quizQuestions.length} vastattu</div>
                <button
                  onClick={() => setCurrent((v) => Math.min(quizQuestions.length - 1, v + 1))}
                  disabled={current >= quizQuestions.length - 1}
                  className="flex items-center gap-2 px-3 py-2 rounded-md border border-[#3a3228] text-sm text-[#9a8a6a] hover:text-[#e8dcc4] disabled:opacity-40"
                >
                  Seuraava <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              {/* Skip — only shown when current question is unanswered */}
              {active && answers[active.id] === undefined && (
                <button
                  onClick={skip}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-dashed border-[#3a3228] text-xs text-[#9a8a6a] hover:text-[#d4a853] hover:border-[#d4a853]/50 transition-colors"
                >
                  Ohita tämä kysymys →
                </button>
              )}
            </div>
          )}

          {/* Results */}
          {finished && (
            <div className="mt-5 space-y-4">
              {/* Score summary */}
              <div className="rounded-lg border border-[#d4a853] bg-[#15130f] p-4">
                <div className="flex items-center gap-2 text-[#d4a853] font-semibold mb-3">
                  <CheckCircle2 className="w-5 h-5" /> Tulos tallennettu
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm mb-3">
                  <Result label="Oikein"  value={correct} color="text-green-300" />
                  <Result label="Väärin"  value={wrong}   color="text-red-300" />
                  <Result label="Tyhjä"   value={blank}   color="text-[#9a8a6a]" />
                  <Result label="Pisteet" value={`${score.toFixed(1)} / ${quizQuestions.length}`} color="text-[#d4a853]" />
                </div>

                {/* Review wrong button */}
                {wrong > 0 && !reviewWrong && (
                  <button
                    onClick={startReviewWrong}
                    className="flex items-center gap-2 bg-red-900/20 border border-red-700/40 text-red-200 rounded-md px-4 py-2 text-sm hover:bg-red-900/30 transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" /> Kertaa {wrong} väärää vastausta
                  </button>
                )}
              </div>

              {/* Per-topic breakdown */}
              {topicBreakdown.length > 1 && (
                <div className="rounded-lg border border-[#3a3228] bg-[#15130f] p-4">
                  <div className="flex items-center gap-2 text-[#e8dcc4] font-semibold mb-3 text-sm">
                    <TrendingUp className="w-4 h-4 text-[#d4a853]" /> Aiheittain tässä kokeessa
                  </div>
                  <div className="space-y-2">
                    {topicBreakdown.map(({ topic: t, correct: c, total, pct }) => {
                      const color = pct >= 80 ? "#4ade80" : pct >= 60 ? "#d4a853" : "#f87171";
                      return (
                        <div key={t}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-[#c9b99a]">{TOPIC_LABELS[t] ?? t}</span>
                            <span className="font-mono" style={{ color }}>{c}/{total} · {pct}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[#2a2519] overflow-hidden">
                            <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

// ────────── sub-components ──────────

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs text-[#9a8a6a] mb-1">{label}</span>
      {children}
    </label>
  );
}

function EmptyState({ count }: { count: number }) {
  return (
    <div className="h-full min-h-[440px] flex flex-col items-center justify-center text-center text-[#9a8a6a] gap-3">
      {count > 0
        ? <><CheckCircle2 className="w-8 h-8 text-[#d4a853]/40" /><p>{count} kysymystä valittuna.<br/>Paina &ldquo;Aloita&rdquo; sivupalkista.</p></>
        : <p>Valinnoilla ei löytynyt kysymyksiä.</p>
      }
    </div>
  );
}

function QuestionView({ question, index, total, chosen, onChoose }: {
  question: Question;
  index: number;
  total: number;
  chosen?: number | null;
  onChoose: (choice: number) => void;
}) {
  const revealed  = chosen !== undefined && chosen !== null;
  const isCorrect = (idx: number) => idx === question.correctIndex;
  const isChosen  = (idx: number) => idx === chosen;

  function optionStyle(idx: number) {
    if (!revealed && chosen === undefined) return "border-[#3a3228] hover:border-[#d4a853] cursor-pointer";
    if (isCorrect(idx))   return "border-green-500 bg-green-500/10 cursor-default";
    if (isChosen(idx))    return "border-red-500 bg-red-500/10 cursor-default";
    return "border-[#3a3228] opacity-50 cursor-default";
  }

  const wasWrong = revealed && chosen !== question.correctIndex;

  return (
    <div>
      {/* Meta row */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#9a8a6a] mb-4">
        <span className="font-mono text-[#d4a853] font-semibold">{index + 1}/{total}</span>
        <span className="bg-[#2a2519] px-2 py-0.5 rounded-full">{TOPIC_LABELS[question.topic] ?? question.topic}</span>
        <span className={`px-2 py-0.5 rounded-full ${
          question.difficulty === "easy" ? "bg-green-900/30 text-green-300" :
          question.difficulty === "medium" ? "bg-yellow-900/30 text-yellow-300" : "bg-red-900/30 text-red-300"
        }`}>{DIFFICULTY_LABELS[question.difficulty]}</span>
        {question.source?.year && (
          <span className="bg-amber-900/20 text-amber-300 border border-amber-700/30 px-2 py-0.5 rounded-full">
            KY {question.source.year}
          </span>
        )}
        {question.isTrap && (
          <span className="inline-flex items-center gap-1 text-red-300 bg-red-900/20 px-2 py-0.5 rounded-full border border-red-800/40">
            <AlertTriangle className="w-3 h-3" /> Ansa
          </span>
        )}
      </div>

      {/* Context */}
      {question.context && (
        <div className="mb-3 rounded-md bg-[#15130f] border border-[#3a3228] px-3 py-2 text-sm text-[#c9b99a]">
          {question.context}
        </div>
      )}

      {/* Missing context warning */}
      {question.missingContext && (
        <div className="mb-4 rounded-lg border border-orange-700/50 bg-orange-900/20 px-4 py-3 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-orange-400 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm text-orange-300 font-semibold mb-0.5">Kuvio/taulukko puuttuu</p>
            <p className="text-xs text-orange-400/80 leading-relaxed">
              Tämä kysymys viittaa kuvioon tai taulukkoon, jota ei pystytä näyttämään tässä.
              Alkuperäinen aineisto löytyy KY Valintakoe {question.source?.year} -kokeesta.
            </p>
          </div>
        </div>
      )}

      {/* Question */}
      <h2 className="text-lg text-[#e8dcc4] mb-5 leading-relaxed font-medium">{question.question}</h2>

      {/* Options */}
      <div className="space-y-2">
        {question.options.map((option, idx) => (
          <button
            key={`${question.id}-${idx}`}
            onClick={() => !revealed && onChoose(idx)}
            className={`w-full text-left rounded-lg border px-4 py-3 text-sm transition-colors ${optionStyle(idx)}`}
          >
            <span className="font-mono text-[#9a8a6a] mr-2">{String.fromCharCode(65 + idx)})</span>
            {option}
            {revealed && isCorrect(idx) && <span className="float-right text-green-400">✓</span>}
            {revealed && isChosen(idx) && !isCorrect(idx) && <span className="float-right text-red-400">✗</span>}
          </button>
        ))}
      </div>

      {/* Explanation */}
      {revealed && (
        <div className={`mt-4 rounded-lg border p-4 ${wasWrong ? "border-red-800/40 bg-red-900/10" : "border-green-800/40 bg-green-900/10"}`}>
          <div className={`font-semibold mb-2 text-sm ${wasWrong ? "text-red-300" : "text-green-300"}`}>
            {wasWrong ? "❌ Väärä — tässä miksi:" : "✅ Oikein!"}
          </div>
          <p className="text-sm text-[#e8dcc4] leading-relaxed">{question.explanation}</p>
          {question.calculation && (
            <div className="formula-text mt-2 text-sm text-[#d4a853] bg-[#15130f] border border-[#3a3228] rounded-md px-3 py-2">
              {question.calculation}
            </div>
          )}
          {wasWrong && question.isTrap && (
            <div className="mt-2 flex items-start gap-2 text-xs text-red-400 border-t border-red-800/30 pt-2">
              <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              Tämä on klassinen ansatilanne. Lisää ansaluetteloon ja opi tunnistamaan se.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Result({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div className="rounded-md bg-[#1e1b14] border border-[#3a3228] p-3">
      <div className="text-xs text-[#9a8a6a] mb-1">{label}</div>
      <div className={`font-mono text-lg font-bold ${color}`}>{value}</div>
    </div>
  );
}

function interleaveByTopic(items: Question[]): Question[] {
  const topicSet = new Set(TOPIC_IDS);
  const groups = TOPIC_IDS.map((id) =>
    shuffle(items.filter((q) => q.topic === id))
  );
  // Questions with topics not in TOPIC_IDS go at the end
  const ungrouped = shuffle(items.filter((q) => !topicSet.has(q.topic)));
  const result: Question[] = [];
  let i = 0;
  while (result.length < items.length - ungrouped.length) {
    let anyAdded = false;
    for (const g of groups) if (g[i]) { result.push(g[i]); anyAdded = true; }
    if (!anyAdded) break; // safety: no more grouped items
    i++;
  }
  return [...result, ...ungrouped];
}
