"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, ChevronLeft, ChevronRight, RotateCcw, Shuffle } from "lucide-react";
import { loadQuestionsData } from "@/lib/data";
import { DIFFICULTY_LABELS, TOPIC_LABELS } from "@/lib/constants";
import { loadState } from "@/lib/storage";
import type { Difficulty, Question, QuestionsData } from "@/lib/types";

// ── Shuffle helper ──
function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function LearnPage() {
  const [questionsData, setQuestionsData] = useState<QuestionsData | null>(null);
  const [topic, setTopic]         = useState("");
  const [difficulty, setDiff]     = useState<Difficulty | "">("");
  const [onlyWrong, setOnlyWrong] = useState(false);
  const [deck, setDeck]           = useState<Question[]>([]);
  const [idx, setIdx]             = useState(0);
  const [flipped, setFlipped]     = useState(false);
  const [known, setKnown]         = useState<Set<string>>(new Set());
  const [started, setStarted]     = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadQuestionsData().then(setQuestionsData);
  }, []);

  // For "only wrong" mode we need question stats
  const [wrongIds, setWrongIds] = useState<Set<string>>(new Set());
  useEffect(() => {
    const stats = loadState().questionStats;
    const ids = new Set(Object.entries(stats).filter(([, s]) => s.wrong > 0).map(([id]) => id));
    setWrongIds(ids);
  }, []);

  const filteredQuestions = useMemo(() => {
    if (!questionsData) return [];
    let items = [...questionsData.questions];
    if (topic)      items = items.filter((q) => q.topic === topic);
    if (difficulty) items = items.filter((q) => q.difficulty === difficulty);
    if (onlyWrong)  items = items.filter((q) => wrongIds.has(q.id));
    return items;
  }, [topic, difficulty, onlyWrong, wrongIds, questionsData]);

  function startDeck() {
    setDeck(shuffleArray(filteredQuestions));
    setIdx(0);
    setFlipped(false);
    setKnown(new Set());
    setStarted(true);
  }

  function next() {
    if (idx < deck.length - 1) { setIdx((i) => i + 1); setFlipped(false); }
  }
  function prev() {
    if (idx > 0) { setIdx((i) => i - 1); setFlipped(false); }
  }
  function markKnown() {
    setKnown((prev) => { const n = new Set(prev); n.add(deck[idx].id); return n; });
    if (idx < deck.length - 1) { setIdx((i) => i + 1); setFlipped(false); }
  }
  function markAgain() {
    setKnown((prev) => { const n = new Set(prev); n.delete(deck[idx].id); return n; });
    if (idx < deck.length - 1) { setIdx((i) => i + 1); setFlipped(false); }
  }

  // Keyboard shortcuts
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!started) return;
      if (e.code === "Space")       { e.preventDefault(); setFlipped((v) => !v); }
      if (e.code === "ArrowRight")  { next(); }
      if (e.code === "ArrowLeft")   { prev(); }
      if (e.code === "KeyK")        { markKnown(); }
      if (e.code === "KeyA")        { markAgain(); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }); // runs each render so closures are fresh

  const card = deck[idx];
  const progress = deck.length > 0 ? Math.round((known.size / deck.length) * 100) : 0;
  const remaining = deck.length - known.size;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-serif text-[#d4a853]">Opiskele — Flashcards</h1>
        <p className="text-sm text-[#9a8a6a] mt-1">
          Välilyönti = käännä · → / ← selaa · K = tiedän · A = harjoittele lisää
        </p>
      </div>

      {!started ? (
        /* Setup screen */
        <div className="bg-[#1e1b14] border border-[#3a3228] rounded-xl p-6 max-w-md mx-auto">
          <h2 className="font-semibold text-[#e8dcc4] mb-4">Luo korttipakka</h2>
          {!questionsData ? (
            <p className="text-[#9a8a6a] text-sm animate-pulse py-4 text-center">Ladataan kysymyksiä…</p>
          ) : (
            <div className="space-y-4">
              <Field label="Aihe">
                <select value={topic} onChange={(e) => setTopic(e.target.value)}
                  className="w-full bg-[#15130f] border border-[#3a3228] rounded-md px-3 py-2 text-sm text-[#e8dcc4]">
                  <option value="">Kaikki aiheet</option>
                  {Object.keys(TOPIC_LABELS).map((id) => (
                    <option key={id} value={id}>{TOPIC_LABELS[id] ?? id}</option>
                  ))}
                </select>
              </Field>
              <Field label="Vaikeustaso">
                <select value={difficulty} onChange={(e) => setDiff(e.target.value as Difficulty | "")}
                  className="w-full bg-[#15130f] border border-[#3a3228] rounded-md px-3 py-2 text-sm text-[#e8dcc4]">
                  <option value="">Kaikki</option>
                  <option value="easy">Helppo</option>
                  <option value="medium">Keskitaso</option>
                  <option value="hard">Vaikea</option>
                </select>
              </Field>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={onlyWrong} onChange={(e) => setOnlyWrong(e.target.checked)}
                  className="w-4 h-4 accent-[#d4a853]" />
                <span className="text-sm text-[#c9b99a]">Vain aiemmin väärin menneet ({wrongIds.size} kpl)</span>
              </label>
              <div className="text-sm text-[#9a8a6a] border-t border-[#3a3228] pt-3">
                {filteredQuestions.length} korttia valittuna
              </div>
              <button
                onClick={startDeck}
                disabled={filteredQuestions.length === 0}
                className="w-full bg-[#d4a853] text-[#15130f] font-semibold rounded-md px-4 py-2.5 text-sm disabled:opacity-40 hover:bg-[#c49843] transition-colors flex items-center justify-center gap-2"
              >
                <Shuffle className="w-4 h-4" /> Aloita {filteredQuestions.length} korttia
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Card screen */
        <div>
          {/* Progress bar */}
          <div className="flex items-center gap-3 mb-5">
            <div className="flex-1 h-2 rounded-full bg-[#2a2519] overflow-hidden">
              <div className="h-full bg-[#d4a853] transition-all" style={{ width: `${progress}%` }} />
            </div>
            <span className="text-xs text-[#9a8a6a] tabular-nums shrink-0">
              {known.size}/{deck.length} tiedän · {remaining} jäljellä
            </span>
            <button onClick={() => setStarted(false)} className="text-xs text-[#9a8a6a] hover:text-[#e8dcc4] shrink-0">
              ✕ Lopeta
            </button>
          </div>

          {remaining === 0 ? (
            /* All known */
            <div className="bg-[#1e1b14] border border-green-700/40 rounded-xl p-10 text-center">
              <div className="text-4xl mb-3">🎉</div>
              <h2 className="text-xl font-semibold text-green-300 mb-2">Kaikki kortit käyty läpi!</h2>
              <p className="text-sm text-[#9a8a6a] mb-5">{known.size} korttia merkattu &ldquo;tiedän&rdquo;.</p>
              <div className="flex gap-3 justify-center">
                <button onClick={startDeck} className="flex items-center gap-2 bg-[#d4a853] text-[#15130f] font-semibold rounded-md px-4 py-2 text-sm">
                  <RotateCcw className="w-4 h-4" /> Uusi kierros
                </button>
                <button onClick={() => setStarted(false)} className="border border-[#3a3228] text-[#9a8a6a] rounded-md px-4 py-2 text-sm">
                  Muuta asetuksia
                </button>
              </div>
            </div>
          ) : card ? (
            <div>
              {/* Card */}
              <div
                ref={cardRef}
                onClick={() => setFlipped((v) => !v)}
                className={`relative min-h-[320px] rounded-xl border cursor-pointer transition-all select-none ${
                  known.has(card.id)
                    ? "border-green-700/40 bg-green-900/10"
                    : "border-[#3a3228] bg-[#1e1b14] hover:border-[#d4a853]/50"
                }`}
              >
                {/* Card counter */}
                <div className="absolute top-4 left-4 text-xs font-mono text-[#9a8a6a]">
                  {idx + 1} / {deck.length}
                </div>

                {/* Card status */}
                {known.has(card.id) && (
                  <div className="absolute top-4 right-4 text-xs text-green-300 bg-green-900/30 border border-green-700/30 rounded-full px-2 py-0.5">
                    ✓ Tiedän
                  </div>
                )}

                <div className="p-8 pt-10 flex flex-col min-h-[320px]">
                  {/* Front — always visible */}
                  <div className="flex-1">
                    {/* Meta */}
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      <span className="text-xs bg-[#2a2519] text-[#9a8a6a] px-2 py-0.5 rounded-full">
                        {TOPIC_LABELS[card.topic] ?? card.topic}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        card.difficulty === "easy" ? "bg-green-900/30 text-green-300" :
                        card.difficulty === "medium" ? "bg-yellow-900/30 text-yellow-300" : "bg-red-900/30 text-red-300"
                      }`}>{DIFFICULTY_LABELS[card.difficulty]}</span>
                      {card.isTrap && (
                        <span className="text-xs bg-red-900/20 text-red-300 border border-red-800/30 px-2 py-0.5 rounded-full flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> Ansa
                        </span>
                      )}
                    </div>
                    {card.context && (
                      <p className="text-sm text-[#9a8a6a] mb-3 leading-relaxed">{card.context}</p>
                    )}
                    <p className="text-lg text-[#e8dcc4] leading-relaxed font-medium">{card.question}</p>
                  </div>

                  {/* Back — revealed after flip */}
                  {flipped ? (
                    <div className="mt-5 pt-4 border-t border-[#3a3228] space-y-3">
                      <div className="text-xs text-[#9a8a6a] uppercase tracking-wider">Vastaus</div>
                      <div className="rounded-md bg-[#15130f] border border-green-700/30 px-4 py-2.5 text-[#d4a853] font-semibold">
                        {card.options[card.correctIndex]}
                      </div>
                      <p className="text-sm text-[#c9b99a] leading-relaxed">{card.explanation}</p>
                      {card.calculation && (
                        <div className="formula-text text-sm text-[#9a8a6a] bg-[#15130f] border border-[#3a3228] rounded-md px-3 py-2">
                          {card.calculation}
                        </div>
                      )}
                      {/* All options faded */}
                      <div className="space-y-1 mt-2">
                        {card.options.map((opt, i) => (
                          <div key={opt} className={`text-xs rounded px-3 py-1.5 ${
                            i === card.correctIndex
                              ? "bg-green-900/20 text-green-300 border border-green-700/30"
                              : "text-[#9a8a6a] opacity-50"
                          }`}>
                            <span className="font-mono mr-1.5">{String.fromCharCode(65 + i)})</span>{opt}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 text-center text-xs text-[#9a8a6a]">
                      Klikkaa tai paina välilyöntiä nähdäksesi vastauksen
                    </div>
                  )}
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center justify-between mt-4 gap-3">
                <button onClick={prev} disabled={idx === 0}
                  className="flex items-center gap-1.5 px-3 py-2 border border-[#3a3228] rounded-md text-sm text-[#9a8a6a] hover:text-[#e8dcc4] disabled:opacity-40">
                  <ChevronLeft className="w-4 h-4" /> Edellinen
                </button>

                <div className="flex gap-2">
                  {flipped && (
                    <>
                      <button onClick={markAgain}
                        className="flex items-center gap-1.5 px-4 py-2 bg-red-900/20 border border-red-700/40 text-red-200 rounded-md text-sm hover:bg-red-900/30 transition-colors">
                        <RotateCcw className="w-3.5 h-3.5" /> Harjoittele (A)
                      </button>
                      <button onClick={markKnown}
                        className="flex items-center gap-1.5 px-4 py-2 bg-green-900/20 border border-green-700/40 text-green-200 rounded-md text-sm hover:bg-green-900/30 transition-colors">
                        ✓ Tiedän (K)
                      </button>
                    </>
                  )}
                  {!flipped && (
                    <button onClick={() => setFlipped(true)}
                      className="px-4 py-2 bg-[#d4a853] text-[#15130f] font-semibold rounded-md text-sm hover:bg-[#c49843] transition-colors">
                      Näytä vastaus (välilyönti)
                    </button>
                  )}
                </div>

                <button onClick={next} disabled={idx >= deck.length - 1}
                  className="flex items-center gap-1.5 px-3 py-2 border border-[#3a3228] rounded-md text-sm text-[#9a8a6a] hover:text-[#e8dcc4] disabled:opacity-40">
                  Seuraava <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs text-[#9a8a6a] mb-1">{label}</span>
      {children}
    </label>
  );
}
