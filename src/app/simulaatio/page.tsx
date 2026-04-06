"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, RefreshCw, TimerReset, TrendingUp } from "lucide-react";
import { loadQuestionsData } from "@/lib/data";
import { DIFFICULTY_LABELS, SCORING, TOPIC_LABELS } from "@/lib/constants";
import { addSimSeenIds, clearSimHistory, getSimSeenIds, saveAttempt } from "@/lib/storage";
import { shuffle } from "@/lib/utils";
import type { Question, QuestionsData, QuizAttempt } from "@/lib/types";

type Confidence = "sure" | "maybe" | "guess" | "blank";

const EXAM_SECONDS = 90 * 60;
const EXAM_QUESTION_COUNT = 40;

export default function SimulationPage() {
  const [questionsData, setQuestionsData] = useState<QuestionsData | null>(null);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(EXAM_SECONDS);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | null>>({});
  const [confidence, setConfidence] = useState<Record<string, Confidence>>({});
  const [seenCount, setSeenCount] = useState(0);
  const [totalPool, setTotalPool] = useState(0);

  useEffect(() => {
    loadQuestionsData().then(setQuestionsData);
  }, []);

  // Update fresh-question stats on load and after each exam
  useEffect(() => {
    if (!questionsData) return;
    const pool = buildPool(questionsData);
    setTotalPool(pool.length);
    const seen = getSimSeenIds();
    setSeenCount(pool.filter(q => seen.has(q.id)).length);
  }, [questionsData, finished]);

  const questions = useMemo(() => {
    if (!questionsData) return [];
    return buildExamSet(questionsData);
  }, [questionsData]);

  const active = questions[current];

  const finishExam = useCallback(() => {
    const filledAnswers = Object.fromEntries(
      questions.map((q) => [q.id, answers[q.id] ?? null])
    );
    const finalResult = calculateResult(questions, filledAnswers);
    const attempt: QuizAttempt = {
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      mode: "simulaatio",
      topic: null,
      difficulty: null,
      totalQuestions: questions.length,
      correct: finalResult.correct,
      wrong: finalResult.wrong,
      blank: finalResult.blank,
      score: finalResult.score,
      maxScore: questions.length,
      percentage: Math.round((finalResult.correct / questions.length) * 100),
      answers: filledAnswers,
      confidence,
    };
    saveAttempt(attempt, questions);
    addSimSeenIds(questions.map(q => q.id));
    setAnswers(filledAnswers);
    setFinished(true);
  }, [answers, confidence, questions]);

  useEffect(() => {
    if (!started || finished) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((v) => {
        if (v <= 1) { window.clearInterval(timer); finishExam(); return 0; }
        return v - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [finishExam, finished, started]);

  const result = calculateResult(questions, answers);

  const confidenceBreakdown = useMemo(() => {
    if (!finished) return null;
    const levels: Confidence[] = ["sure", "maybe", "guess", "blank"];
    return levels.map((level) => {
      const qs = questions.filter((q) => confidence[q.id] === level);
      const correct = qs.filter((q) => answers[q.id] === q.correctIndex).length;
      const wrong = qs.filter((q) => answers[q.id] !== null && answers[q.id] !== undefined && answers[q.id] !== q.correctIndex).length;
      return { level, total: qs.length, correct, wrong };
    });
  }, [finished, questions, answers, confidence]);

  const topicBreakdown = useMemo(() => {
    if (!finished) return [];
    const map: Record<string, { correct: number; wrong: number; blank: number }> = {};
    questions.forEach((q) => {
      if (!map[q.topic]) map[q.topic] = { correct: 0, wrong: 0, blank: 0 };
      const ans = answers[q.id];
      if (ans === q.correctIndex) map[q.topic].correct++;
      else if (ans !== null && ans !== undefined) map[q.topic].wrong++;
      else map[q.topic].blank++;
    });
    return Object.entries(map)
      .map(([topic, v]) => ({
        topic, label: TOPIC_LABELS[topic] ?? topic, ...v,
        total: v.correct + v.wrong + v.blank,
        pct: Math.round((v.correct / (v.correct + v.wrong + v.blank)) * 100),
      }))
      .sort((a, b) => a.pct - b.pct);
  }, [finished, questions, answers]);

  const riskyWrong = questions.filter(
    (q) => answers[q.id] !== null && answers[q.id] !== undefined &&
      answers[q.id] !== q.correctIndex && confidence[q.id] === "guess"
  ).length;

  function choose(choice: number | null, level: Confidence = choice === null ? "blank" : confidence[active?.id] ?? "maybe") {
    if (!active || finished) return;
    setAnswers((prev) => ({ ...prev, [active.id]: choice }));
    setConfidence((prev) => ({ ...prev, [active.id]: level }));
  }

  const freshLeft = totalPool - seenCount;
  const freshPct = totalPool > 0 ? Math.round((freshLeft / totalPool) * 100) : 100;

  if (!questionsData) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-serif text-[#d4a853] mb-2">Valintakoe F -simulaatio</h1>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-[#9a8a6a] text-sm animate-pulse">Ladataan kysymyksiä…</div>
        </div>
      </div>
    );
  }

  const pct = Math.round((result.correct / Math.max(questions.length, 1)) * 100);
  const pctColor = pct >= 70 ? "text-green-400" : pct >= 50 ? "text-[#d4a853]" : "text-red-400";

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-serif text-[#d4a853]">Valintakoe F -simulaatio</h1>
          <p className="text-sm text-[#9a8a6a]">90 minuuttia · 40 kysymystä · ei selityksiä ennen palautusta.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="font-mono text-2xl text-[#d4a853] flex items-center gap-2">
            <Clock className="w-5 h-5" /> {formatTime(secondsLeft)}
          </div>
          {!started ? (
            <button onClick={() => setStarted(true)} className="bg-[#d4a853] text-[#15130f] font-semibold rounded-md px-4 py-2">Aloita</button>
          ) : !finished ? (
            <button onClick={finishExam} className="border border-[#d4a853] text-[#d4a853] rounded-md px-4 py-2">Palauta</button>
          ) : (
            <button onClick={() => window.location.reload()} className="border border-[#3a3228] rounded-md px-4 py-2 flex items-center gap-2">
              <TimerReset className="w-4 h-4" /> Uusi koe
            </button>
          )}
        </div>
      </div>

      {/* ── Pre-start screen ── */}
      {!started && (
        <div className="space-y-4">
          {/* Freshness meter */}
          <div className="bg-[#1e1b14] border border-[#3a3228] rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-[#e8dcc4]">Kysymyspankki</h2>
              <button
                onClick={() => { clearSimHistory(); setSeenCount(0); }}
                className="flex items-center gap-1.5 text-xs text-[#9a8a6a] hover:text-[#d4a853] border border-[#3a3228] rounded-md px-2 py-1 transition-colors"
              >
                <RefreshCw className="w-3 h-3" /> Nollaa historia
              </button>
            </div>

            {/* Fresh bar */}
            <div className="mb-3">
              <div className="flex justify-between text-sm mb-1">
                <span className="text-[#9a8a6a]">Tuoreita kysymyksiä</span>
                <span className={`font-mono font-bold ${freshPct > 50 ? "text-green-400" : freshPct > 20 ? "text-[#d4a853]" : "text-red-400"}`}>
                  {freshLeft} / {totalPool}
                </span>
              </div>
              <div className="h-3 rounded-full bg-[#2a2519] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${freshPct > 50 ? "bg-green-500" : freshPct > 20 ? "bg-[#d4a853]" : "bg-red-500"}`}
                  style={{ width: `${freshPct}%` }}
                />
              </div>
              <p className="text-xs text-[#9a8a6a] mt-1">
                {freshLeft === 0
                  ? "⚠️ Olet nähnyt kaikki kysymykset! Nollaa historia aloittaaksesi alusta."
                  : freshLeft < 40
                  ? `⚠️ Tuoreita vain ${freshLeft} kpl — seuraava koe sisältää joitain jo nähtyjä.`
                  : `✅ Seuraava koe sisältää ${Math.min(freshLeft, 40)} täysin uutta kysymystä.`}
              </p>
            </div>

            <div className="border-t border-[#3a3228] pt-3 text-xs text-[#9a8a6a]">
              <p><span className="text-[#e8dcc4]">{totalPool} kysymystä</span> yhteensä — oikeat koekysymykset (2018–2025) + exam-tyylisiä harjoituskysymyksiä + 2026-ennustuksia. Kaikki saman vaikeustason.</p>
            </div>
          </div>

          <div className="bg-[#1e1b14] border border-[#3a3228] rounded-lg p-8 text-center text-[#9a8a6a]">
            <p className="mb-2">Paineharjoitus — merkitse arvaukset, niin näet lopussa mitä olisi pitänyt jättää tyhjäksi.</p>
            <p className="text-xs">Järjestelmä muistaa kaikki kysymykset jotka olet jo nähnyt ja palvelee aina tuoreet ensin.</p>
          </div>
        </div>
      )}

      {/* ── Results screen ── */}
      {started && finished && (
        <div className="space-y-5">
          <div className="rounded-xl border border-[#d4a853]/50 bg-[#1e1b14] p-6">
            <div className="flex items-center gap-3 mb-4">
              <CheckCircle2 className="w-6 h-6 text-[#d4a853]" />
              <h2 className="text-xl font-semibold text-[#e8dcc4]">Simulaatio valmis — tulos tallennettu</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
              <ScoreCard label="Pisteet" value={`${result.score.toFixed(1)} / ${questions.length}`} color="text-[#d4a853]" big />
              <ScoreCard label="Tarkkuus" value={`${pct}%`} color={pctColor} big />
              <ScoreCard label="Oikein" value={result.correct} color="text-green-400" />
              <ScoreCard label="Väärin" value={result.wrong} color="text-red-400" />
            </div>
            <div className="flex flex-wrap gap-3 text-sm text-[#9a8a6a]">
              <span>Tyhjä: <span className="text-[#e8dcc4] font-mono">{result.blank}</span></span>
              <span>·</span>
              <span>Pistelasku: {result.correct} × 1 + {result.wrong} × (−0,5) = <span className="text-[#d4a853] font-mono">{result.score.toFixed(1)}</span></span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Topic breakdown */}
            <div className="bg-[#1e1b14] border border-[#3a3228] rounded-xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="w-4 h-4 text-[#d4a853]" />
                <h3 className="font-semibold text-[#e8dcc4]">Aihekohtainen tulos</h3>
              </div>
              <div className="space-y-2.5">
                {topicBreakdown.map(({ topic, label, correct: c, total, pct: tPct }) => {
                  const col = tPct >= 70 ? "#4ade80" : tPct >= 50 ? "#d4a853" : "#f87171";
                  return (
                    <div key={topic}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-[#c9b99a]">{label}</span>
                        <span className="font-mono" style={{ color: col }}>{c}/{total} · {tPct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#2a2519] overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${tPct}%`, backgroundColor: col }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4">
              {/* Confidence breakdown */}
              {confidenceBreakdown && (
                <div className="bg-[#1e1b14] border border-[#3a3228] rounded-xl p-5">
                  <h3 className="font-semibold text-[#e8dcc4] mb-3">Varmuusanalyysi</h3>
                  <div className="space-y-2 text-sm">
                    {confidenceBreakdown.map(({ level, total, correct: c, wrong }) => {
                      if (total === 0) return null;
                      const label = level === "sure" ? "✅ Varma" : level === "maybe" ? "🟡 50/50" : level === "guess" ? "🎲 Arvaus" : "⬜ Tyhjä";
                      const acc = total > 0 ? Math.round((c / total) * 100) : 0;
                      return (
                        <div key={level} className="flex items-center justify-between">
                          <span className="text-[#c9b99a]">{label}</span>
                          <span className="font-mono text-xs text-[#9a8a6a]">
                            {c}/{total} oikein{level !== "blank" && <span className="ml-1">({acc}%)</span>}
                            {level === "guess" && wrong > 0 && <span className="text-red-400 ml-1">· {wrong} turhaa arvausta</span>}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  {riskyWrong > 0 && (
                    <div className="mt-3 rounded-lg bg-red-900/20 border border-red-700/40 px-3 py-2 text-xs text-red-300">
                      ⚠️ Arvasit väärin {riskyWrong}× → menetit {(riskyWrong * 0.5).toFixed(1)} pistettä tyhjän sijaan.
                    </div>
                  )}
                </div>
              )}

              {/* Question grid */}
              <div className="bg-[#1e1b14] border border-[#3a3228] rounded-xl p-4">
                <h3 className="font-semibold text-[#e8dcc4] mb-3 text-sm">Kysymykset (klikkaa selitykseen)</h3>
                <div className="grid grid-cols-8 gap-1">
                  {questions.map((q, idx) => {
                    const ans = answers[q.id];
                    const isCorrect = ans === q.correctIndex;
                    const isWrong = ans !== null && ans !== undefined && !isCorrect;
                    return (
                      <button key={q.id} onClick={() => setCurrent(idx)}
                        className={`h-7 rounded text-xs font-mono transition-colors ${idx === current ? "ring-2 ring-[#d4a853]" : ""} ${isCorrect ? "bg-green-500/20 text-green-300" : isWrong ? "bg-red-500/20 text-red-300" : "bg-[#2a2519] text-[#9a8a6a]"}`}>
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Fresh questions remaining after this exam */}
              <div className="bg-[#1e1b14] border border-[#3a3228] rounded-xl p-4 text-xs text-[#9a8a6a]">
                <p className="text-[#e8dcc4] font-medium mb-1">Kysymyspankki päivitetty</p>
                <p>Tuoreita jäljellä: <span className={`font-mono font-bold ${freshLeft < 40 ? "text-[#d4a853]" : "text-green-400"}`}>{freshLeft}</span> / {totalPool}</p>
                {freshLeft < 40 && <p className="mt-1 text-[#d4a853]">Seuraava koe voi toistaa joitain kysymyksiä. Nollaa historia jos haluat aloittaa puhtaalta pöydältä.</p>}
              </div>
            </div>
          </div>

          {/* Question review */}
          {active && (
            <div className="bg-[#1e1b14] border border-[#3a3228] rounded-xl p-5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#9a8a6a] mb-3">
                <span className="font-mono text-[#d4a853] font-semibold">{current + 1}/{questions.length}</span>
                <span className="bg-[#2a2519] px-2 py-0.5 rounded-full">{TOPIC_LABELS[active.topic] ?? active.topic}</span>
                <span className={`px-2 py-0.5 rounded-full ${active.difficulty === "easy" ? "bg-green-900/30 text-green-300" : active.difficulty === "medium" ? "bg-yellow-900/30 text-yellow-300" : "bg-red-900/30 text-red-300"}`}>
                  {DIFFICULTY_LABELS[active.difficulty]}
                </span>
                {active.source?.year && <span className="bg-amber-900/20 text-amber-300 border border-amber-700/30 px-2 py-0.5 rounded-full">KY {active.source.year}</span>}
                {active.source?.book && !active.source.year && <span className="bg-blue-900/20 text-blue-300 border border-blue-700/30 px-2 py-0.5 rounded-full">{active.source.book}</span>}
                {active.isTrap && <span className="text-red-300 bg-red-900/20 border border-red-700/30 px-2 py-0.5 rounded-full flex items-center gap-1"><AlertTriangle size={10} /> Ansa</span>}
              </div>
              {active.context && <p className="text-xs text-[#9a8a6a] bg-[#2a2519] rounded px-3 py-2 mb-3">{active.context}</p>}
              <p className="text-base text-[#e8dcc4] font-medium mb-3 leading-relaxed">{active.question}</p>
              <div className="space-y-2 mb-4">
                {active.options.map((opt, i) => {
                  const isCorrect = i === active.correctIndex;
                  const isChosen = answers[active.id] === i;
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
              <div className="rounded-lg border border-[#d4a853]/30 bg-[#15130f] p-3">
                <p className="text-xs font-semibold text-[#d4a853] mb-1">Selitys</p>
                <p className="text-sm text-[#e8dcc4] leading-relaxed">{active.explanation}</p>
                {active.calculation && <p className="text-xs text-[#9a8a6a] mt-2 bg-[#1e1b14] rounded px-2 py-1 font-mono">{active.calculation}</p>}
              </div>
              <div className="flex justify-between mt-4">
                <button onClick={() => setCurrent(v => Math.max(0, v - 1))} disabled={current === 0} className="border border-[#3a3228] rounded-md px-4 py-2 text-sm text-[#9a8a6a] disabled:opacity-40">← Edellinen</button>
                <button onClick={() => setCurrent(v => Math.min(questions.length - 1, v + 1))} disabled={current >= questions.length - 1} className="border border-[#3a3228] rounded-md px-4 py-2 text-sm text-[#9a8a6a] disabled:opacity-40">Seuraava →</button>
              </div>
            </div>
          )}

          {/* Strategic plan */}
          <StrategyPlan topicBreakdown={topicBreakdown} riskyWrong={riskyWrong} result={result} />
        </div>
      )}

      {/* ── Quiz in progress ── */}
      {started && !finished && (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-5">
          <section className="bg-[#1e1b14] border border-[#3a3228] rounded-lg p-5">
            {active && (
              <>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#9a8a6a] mb-4">
                  <span className="font-mono text-[#d4a853]">{current + 1}/{questions.length}</span>
                  <span>{TOPIC_LABELS[active.topic] ?? active.topic}</span>
                  <span>{DIFFICULTY_LABELS[active.difficulty]}</span>
                  {active.isTrap && <span className="inline-flex items-center gap-1 text-red-300"><AlertTriangle className="w-3 h-3" /> ansa</span>}
                </div>
                {active.context && <p className="text-sm text-[#c9b99a] mb-3">{active.context}</p>}
                <h2 className="text-xl text-[#e8dcc4] mb-5 leading-relaxed">{active.question}</h2>
                <div className="space-y-2">
                  {active.options.map((option, index) => (
                    <button key={option} onClick={() => choose(index)}
                      className={`w-full text-left rounded-lg border px-4 py-3 transition-colors ${answers[active.id] === index ? "border-[#d4a853] bg-[#d4a853]/10" : "border-[#3a3228] hover:border-[#d4a853]"}`}>
                      {option}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 mt-5">
                  {(["sure", "maybe", "guess"] as Confidence[]).map((level) => (
                    <button key={level} onClick={() => setConfidence(prev => ({ ...prev, [active.id]: level }))}
                      className={`rounded-md px-3 py-2 text-sm border ${confidence[active.id] === level ? "border-[#d4a853] text-[#d4a853]" : "border-[#3a3228] text-[#9a8a6a]"}`}>
                      {level === "sure" ? "Varma" : level === "maybe" ? "50/50" : "Arvaus"}
                    </button>
                  ))}
                  <button onClick={() => choose(null, "blank")}
                    className={`rounded-md px-3 py-2 text-sm border ${answers[active.id] === null ? "border-red-400 text-red-300" : "border-[#3a3228] text-[#9a8a6a]"}`}>
                    Jätä tyhjä
                  </button>
                </div>
                <div className="flex items-center justify-between mt-6 pt-4 border-t border-[#3a3228]">
                  <button onClick={() => setCurrent(v => Math.max(0, v - 1))} className="border border-[#3a3228] rounded-md px-4 py-2">Edellinen</button>
                  <button onClick={() => setCurrent(v => Math.min(questions.length - 1, v + 1))} className="border border-[#3a3228] rounded-md px-4 py-2">Seuraava</button>
                </div>
              </>
            )}
          </section>
          <aside className="space-y-4">
            <div className="bg-[#1e1b14] border border-[#3a3228] rounded-lg p-4">
              <h2 className="font-semibold text-[#e8dcc4] mb-3">Tilanne</h2>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <Metric label="Vastattu" value={Object.values(answers).filter(v => v !== null && v !== undefined).length} />
                <Metric label="Tyhjä" value={Object.values(answers).filter(v => v === null).length} />
              </div>
            </div>
            <div className="bg-[#1e1b14] border border-[#3a3228] rounded-lg p-3 grid grid-cols-5 gap-1">
              {questions.map((q, index) => (
                <button key={q.id} onClick={() => setCurrent(index)}
                  className={`h-8 rounded text-xs font-mono ${index === current ? "bg-[#d4a853] text-[#15130f]" : answers[q.id] === null ? "bg-red-500/20 text-red-200" : answers[q.id] !== undefined ? "bg-green-500/20 text-green-200" : "bg-[#15130f] text-[#9a8a6a]"}`}>
                  {index + 1}
                </button>
              ))}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

// ── Helpers ──

function buildPool(questionsData: QuestionsData): Question[] {
  return questionsData.questions.filter(q => !q.missingContext);
}

function buildExamSet(questionsData: QuestionsData): Question[] {
  const pool = buildPool(questionsData);
  const seenIds = getSimSeenIds();

  // Separate unseen and seen
  const unseen = pool.filter(q => !seenIds.has(q.id));
  const seen   = pool.filter(q => seenIds.has(q.id));

  const topics = Object.keys(TOPIC_LABELS);

  // Build topic groups from unseen first, fill with seen
  function pickFromPool(source: Question[]): Question[] {
    const byTopic = topics.map(topic => shuffle(source.filter(q => q.topic === topic)));
    const ungrouped = shuffle(source.filter(q => !topics.includes(q.topic)));
    const result: Question[] = [];
    let i = 0;
    while (result.length < EXAM_QUESTION_COUNT) {
      let any = false;
      for (const group of byTopic) {
        if (group[i]) { result.push(group[i]); any = true; }
        if (result.length >= EXAM_QUESTION_COUNT) break;
      }
      if (!any) break;
      i++;
    }
    for (const q of ungrouped) {
      if (result.length >= EXAM_QUESTION_COUNT) break;
      if (!result.find(r => r.id === q.id)) result.push(q);
    }
    return result;
  }

  // Fill from unseen first
  let result = pickFromPool(unseen);

  // If not enough unseen, top up with seen (avoiding duplicates)
  if (result.length < EXAM_QUESTION_COUNT) {
    const needed = EXAM_QUESTION_COUNT - result.length;
    const usedIds = new Set(result.map(q => q.id));
    const fallback = shuffle(seen.filter(q => !usedIds.has(q.id))).slice(0, needed);
    result = [...result, ...fallback];
  }

  if (result.length < EXAM_QUESTION_COUNT) {
    console.warn(`Only ${result.length} questions available (need ${EXAM_QUESTION_COUNT})`);
  }

  return shuffle(result);
}

function calculateResult(questions: Question[], answers: Record<string, number | null>) {
  const correct = questions.filter(q => answers[q.id] === q.correctIndex).length;
  const wrong   = questions.filter(q => answers[q.id] !== undefined && answers[q.id] !== null && answers[q.id] !== q.correctIndex).length;
  const blank   = questions.length - correct - wrong;
  return { correct, wrong, blank, score: correct * SCORING.correct + wrong * SCORING.wrong };
}

function formatTime(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return <div className="rounded-md bg-[#15130f] border border-[#3a3228] p-2"><div className="text-xs text-[#9a8a6a]">{label}</div><div className="font-mono text-lg text-[#d4a853]">{value}</div></div>;
}

function ScoreCard({ label, value, color, big }: { label: string; value: string | number; color: string; big?: boolean }) {
  return (
    <div className="rounded-lg bg-[#15130f] border border-[#2a2519] p-4 text-center">
      <div className="text-xs text-[#9a8a6a] mb-1">{label}</div>
      <div className={`font-mono font-bold ${big ? "text-3xl" : "text-2xl"} ${color}`}>{value}</div>
    </div>
  );
}

function StrategyPlan({ topicBreakdown, riskyWrong, result }: {
  topicBreakdown: { topic: string; label: string; correct: number; wrong: number; blank: number; total: number; pct: number }[];
  riskyWrong: number;
  result: { correct: number; wrong: number; blank: number; score: number };
}) {
  const alwaysAnswer = topicBreakdown.filter(t => t.pct >= 67);
  const answerIfSure = topicBreakdown.filter(t => t.pct >= 40 && t.pct < 67);
  const alwaysSkip   = topicBreakdown.filter(t => t.pct < 40);
  const scoreIfSkipped = (result.score + riskyWrong * 0.5).toFixed(1);

  return (
    <div className="rounded-xl border-2 border-[#d4a853]/60 bg-[#1a1710] p-6 space-y-5">
      <div>
        <h2 className="text-xl font-bold text-[#d4a853] mb-1">⚔️ Strateginen suunnitelma</h2>
        <p className="text-sm text-[#9a8a6a]">Perustuu tähän kokeeseen. Kun harjoittelet lisää, strategia tarkentuu.</p>
      </div>
      <div className="rounded-lg bg-[#15130f] border border-[#3a3228] p-4 text-sm text-[#9a8a6a]">
        <p>Oikein <span className="text-green-400">+1.0 p</span> · Väärin <span className="text-red-400">−0.5 p</span> · Tyhjä <span className="text-[#e8dcc4]">0 p</span></p>
        <p className="mt-1">Vastaa VAIN jos tarkkuus ≥67% TAI pystyt eliminoimaan 2+ vaihtoehtoa.</p>
      </div>
      {riskyWrong > 0 && (
        <div className="rounded-lg bg-red-900/20 border border-red-700/50 p-4 text-sm">
          <p className="text-red-300 font-semibold mb-1">🔴 Tässä kokeessa: {riskyWrong} turhaa arvausta</p>
          <p className="text-[#9a8a6a]">Pisteet olisivat olleet <span className="text-green-400 font-mono font-bold">{scoreIfSkipped}</span> jos olisit jättänyt ne tyhjäksi.</p>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {alwaysAnswer.length > 0 && (
          <div className="rounded-lg bg-green-900/10 border border-green-700/40 p-3">
            <p className="text-xs font-bold text-green-300 mb-2">✅ VASTAA AINA (≥67%)</p>
            <div className="flex flex-wrap gap-1.5">{alwaysAnswer.sort((a,b)=>b.pct-a.pct).map(t=><span key={t.topic} className="text-xs bg-green-900/20 border border-green-700/30 rounded-full px-2 py-0.5 text-green-200">{t.label} {t.pct}%</span>)}</div>
          </div>
        )}
        {answerIfSure.length > 0 && (
          <div className="rounded-lg bg-yellow-900/10 border border-yellow-700/40 p-3">
            <p className="text-xs font-bold text-yellow-300 mb-2">🟡 VAIN JOS VARMA (40–67%)</p>
            <div className="flex flex-wrap gap-1.5">{answerIfSure.sort((a,b)=>b.pct-a.pct).map(t=><span key={t.topic} className="text-xs bg-yellow-900/20 border border-yellow-700/30 rounded-full px-2 py-0.5 text-yellow-200">{t.label} {t.pct}%</span>)}</div>
          </div>
        )}
        {alwaysSkip.length > 0 && (
          <div className="rounded-lg bg-red-900/10 border border-red-700/40 p-3">
            <p className="text-xs font-bold text-red-300 mb-2">🔴 JÄTÄ TYHJÄKSI (&lt;40%)</p>
            <div className="flex flex-wrap gap-1.5">{alwaysSkip.sort((a,b)=>a.pct-b.pct).map(t=><span key={t.topic} className="text-xs bg-red-900/20 border border-red-700/30 rounded-full px-2 py-0.5 text-red-200">{t.label} {t.pct}%</span>)}</div>
          </div>
        )}
      </div>
    </div>
  );
}
