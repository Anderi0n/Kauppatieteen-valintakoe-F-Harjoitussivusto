"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { MessageCircle, X, Send, Loader2, Bot, TrendingUp, BookOpen } from "lucide-react";
import { loadState } from "@/lib/storage";
import { TOPIC_LABELS, DIFFICULTY_LABELS, formatFinnishDate, getDaysUntilExam, getNextExamDate } from "@/lib/constants";
import type { Question } from "@/lib/types";

// ────────── Module-level questions cache ──────────
let _questionsCache: Question[] | null = null;
async function getQuestions(): Promise<Question[]> {
  if (_questionsCache) return _questionsCache;
  const res = await fetch("/data/questions.json");
  const data = await res.json();
  _questionsCache = data.questions as Question[];
  return _questionsCache;
}

// ────────── Progress context (aggregate stats) ──────────
function buildProgressContext(): string {
  if (typeof window === "undefined") return "";
  const state = loadState();
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const daysLeft = getDaysUntilExam(now);
  const examDateLabel = formatFinnishDate(getNextExamDate(now));

  const totalAttempts = state.attempts.length;
  const totalQ = state.attempts.reduce((s, a) => s + a.totalQuestions, 0);
  const avgPct = totalAttempts > 0
    ? Math.round(state.attempts.reduce((s, a) => s + a.percentage, 0) / totalAttempts)
    : null;

  const topicRows = Object.entries(state.topicProgress)
    .filter(([k, v]) => k !== "all" && v.attempted > 0)
    .map(([topic, v]) => ({
      label: TOPIC_LABELS[topic] ?? topic,
      pct: Math.round((v.correct / v.attempted) * 100),
      attempted: v.attempted,
      correct: v.correct,
    }))
    .sort((a, b) => a.pct - b.pct);

  const dueCount = Object.values(state.questionStats)
    .filter((s) => s.wrong > 0 || s.blank > 0 || Date.parse(s.due) <= Date.now()).length;

  const recentLines = state.attempts.slice(0, 7).map((a) => {
    const topic = a.topic ? (TOPIC_LABELS[a.topic] ?? a.topic) : "kaikki";
    return `  ${a.date.slice(0, 10)} | ${a.mode} | ${topic} | ${a.percentage}% | ${a.correct}/${a.totalQuestions} oikein`;
  });

  const lines: string[] = [
    `=== OPISKELIJAN TILANNE (${today}) ===`,
    `Aikaa kokeeseen: ${daysLeft} päivää (${examDateLabel})`,
    "",
    "--- YLEISTILANNE ---",
    `Kokeita tehty: ${totalAttempts}`,
    `Kysymyksiä yhteensä: ${totalQ}`,
    `Keskimääräinen tulos: ${avgPct !== null ? avgPct + "%" : "ei vielä"}`,
    `Viimeisin: ${state.attempts[0] ? state.attempts[0].date.slice(0, 10) + " → " + state.attempts[0].percentage + "%" : "–"}`,
    `Tänään: ${state.dailyLog[today] ? state.dailyLog[today].questions + " kysymystä" : "0"}`,
    `Kertausjonossa: ${dueCount}`,
    "",
  ];

  if (topicRows.length > 0) {
    lines.push("--- AIHEKOHTAINEN TARKKUUS (heikoimmat ensin) ---");
    topicRows.forEach((t) => {
      const dot = t.pct >= 80 ? "✅" : t.pct >= 60 ? "🟡" : "🔴";
      lines.push(`  ${dot} ${t.label}: ${t.pct}% (${t.correct}/${t.attempted})`);
    });
    lines.push("");
  }

  if (recentLines.length > 0) {
    lines.push("--- VIIMEISET KOKEET ---");
    lines.push(...recentLines);
  }

  return lines.join("\n");
}

// ────────── Wrong-questions tutor context ──────────
async function buildWrongQuestionsContext(targetAttemptIdx = 0): Promise<{
  context: string;
  count: number;
  date: string;
} | null> {
  if (typeof window === "undefined") return null;
  const state = loadState();
  const attempt = state.attempts[targetAttemptIdx];
  if (!attempt) return null;

  const questions = await getQuestions();
  const qMap = new Map(questions.map((q) => [q.id, q]));

  const wrongEntries = Object.entries(attempt.answers)
    .map(([qId, chosen]) => {
      const q = qMap.get(qId);
      if (!q || chosen === null || chosen === undefined) return null;
      if (chosen === q.correctIndex) return null;
      return { q, chosen: chosen as number };
    })
    .filter(Boolean) as { q: Question; chosen: number }[];

  if (wrongEntries.length === 0) return null;

  const lines: string[] = [
    `=== VÄÄRÄT VASTAUKSET — ${attempt.date.slice(0, 10)} (${attempt.mode}) ===`,
    `Yhteensä väärin: ${wrongEntries.length} / ${attempt.totalQuestions}`,
    `Tulos: ${attempt.percentage}% | Pisteet: ${attempt.score.toFixed(1)}`,
    "",
  ];

  wrongEntries.slice(0, 20).forEach(({ q, chosen }, idx) => {
    lines.push(`--- KYSYMYS ${idx + 1}/${wrongEntries.length} ---`);
    lines.push(`Aihe: ${TOPIC_LABELS[q.topic] ?? q.topic} | Taso: ${DIFFICULTY_LABELS[q.difficulty] ?? q.difficulty}${q.source?.year ? " | KY " + q.source.year : ""}`);
    if (q.context) lines.push(`Konteksti: ${q.context}`);
    lines.push(`Kysymys: ${q.question}`);
    lines.push("Vastausvaihtoehdot:");
    q.options.forEach((opt, i) => {
      const letter = String.fromCharCode(65 + i);
      const tag = i === q.correctIndex ? " ← OIKEA" : i === chosen ? " ← OPISKELIJA VALITSI (VÄÄRÄ)" : "";
      lines.push(`  ${letter}) ${opt}${tag}`);
    });
    lines.push(`Selitys: ${q.explanation}`);
    if (q.calculation) lines.push(`Lasku: ${q.calculation}`);
    lines.push("");
  });

  return {
    context: lines.join("\n"),
    count: wrongEntries.length,
    date: attempt.date.slice(0, 10),
  };
}

interface Message {
  role: "user" | "assistant";
  content: string;
}

const QUICK_PROMPTS = [
  { icon: "📋", label: "Viikkosuunnitelma", text: "Tee minulle realistinen viikkosuunnitelma kokeeseen valmistautumiseen datani perusteella. Mitä aiheita priorisoin?" },
  { icon: "📊", label: "Analysoi heikkoudet", text: "Analysoi tulokseni tarkasti. Mitkä ovat kriittisimmät heikkouteni ja miten korjaan ne nopeasti?" },
  { icon: "🎯", label: "Mitä tänään?", text: "Mitä minun kannattaa harjoitella tänään juuri nyt edistymistietojeni perusteella? Perustele." },
  { icon: "📈", label: "Pistemääräarvio", text: "Mikä on realistinen pistemääräarvio oikeassa kokeessa tällä hetkellä? Mitä pitää parantaa?" },
];

export function ChatPanel() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Hei! Olen sinun henkilökohtainen valmentajasi 📚\n\nNäen kaikki tuloksesi — kokeet, aihekohtainen tarkkuus, heikkoudet, kertausjono. Voin:\n• Käydä läpi väärät vastauksesi yksitellen ja opettaa jokaisen\n• Tehdä sinulle henkilökohtaisen opiskelusuunnitelman\n• Analysoida heikkoutesi tarkasti\n\nKlikkaa nappia tai kirjoita kysymys!",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [progressCtx, setProgressCtx] = useState("");
  const [rateLimit, setRateLimit] = useState<{
    remainingTokens: string | null;
    limitTokens: string | null;
    remainingRequests: string | null;
    limitRequests: string | null;
    resetTokens: string | null;
    usedTokens: number | null;
  } | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (open) {
      setProgressCtx(buildProgressContext());
      setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
        inputRef.current?.focus();
      }, 50);
    }
  }, [open]);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const sendRaw = useCallback(async (
    userText: string,
    displayText: string,
    extraContext?: string,
  ) => {
    const freshCtx = buildProgressContext();
    setProgressCtx(freshCtx);

    const userMsg: Message = { role: "user", content: displayText };
    const history = [...messages, userMsg];
    setMessages(history);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history.map((m) =>
            m === userMsg ? { role: "user", content: userText } : m
          ),
          progressContext: freshCtx,
          wrongQuestionsContext: extraContext ?? null,
        }),
      });
      const data = await res.json();
      if (data.rateLimit) setRateLimit(data.rateLimit);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply || data.error || "Virhe." },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Verkkovirhe. Yritä uudelleen." },
      ]);
    } finally {
      setLoading(false);
    }
  }, [messages]);

  const send = useCallback((overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || loading) return;
    sendRaw(text, text);
  }, [input, loading, sendRaw]);

  const startWrongReview = useCallback(async () => {
    if (reviewLoading || loading) return;
    setReviewLoading(true);
    try {
      const result = await buildWrongQuestionsContext(0);
      if (!result) {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: "En löydä vääriin vastattuisia kysymyksiä. Tee ensin harjoituskoe!" },
        ]);
        return;
      }
      const displayText = `Käy läpi ${result.count} väärää vastaustani kokeesta ${result.date} — yksi kerrallaan, opeta minulle jokainen.`;
      const fullPrompt = `Sinulle on annettu opiskelijan ${result.count} väärää vastausta alla. Toimi nyt henkilökohtaisena opettajana:\n\n1. Aloita HETI ensimmäisestä kysymyksestä\n2. Selitä MIKSI opiskelijan valittu vastaus oli väärä\n3. Selitä MIKSI oikea vastaus on oikea — vaihe vaiheelta, konkreettisesti\n4. Anna muistisääntö tai tapa tunnistaa vastaavanlainen tilanne jatkossa\n5. Kysy lopuksi "Selvä? Mennään seuraavaan?" ennen kuin jatkat\n\nOpiskelijaa ei saa ylikuormittaa — käsittele yksi kysymys kerrallaan ja odota kuittausta.\n\n${result.context}`;
      await sendRaw(fullPrompt, displayText, result.context);
    } finally {
      setReviewLoading(false);
    }
  }, [loading, reviewLoading, sendRaw]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  };

  const daysMatch = progressCtx.match(/Aikaa kokeeseen: (\d+)/);
  const daysLeft = daysMatch?.[1];
  const avgMatch = progressCtx.match(/Keskimääräinen tulos: (\d+%)/);
  const avgPct = avgMatch?.[1];
  const hasProgress = progressCtx.includes("Kokeita tehty:");
  const isIdle = !loading && !reviewLoading;
  const showQuickPrompts = messages.length <= 2 && isIdle;

  return (
    <>
      {/* Floating trigger button */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-24 md:bottom-6 right-4 md:right-6 z-50 flex items-center gap-2 bg-[#d4a853] hover:bg-[#e8c87a] text-[#15130f] font-semibold px-4 py-3 rounded-full shadow-lg transition-all duration-200 hover:scale-105 active:scale-95"
      >
        <MessageCircle size={20} />
        <span className="text-sm">AI-valmentaja</span>
      </button>

      {/* Backdrop + centered modal */}
      {open && (
        <>
          {/* Dark backdrop — click to close */}
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />

          {/* Modal window — centered */}
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
            <div
              className="pointer-events-auto w-full max-w-lg flex flex-col rounded-2xl border border-[#3a3228] bg-[#1e1b14] shadow-2xl overflow-hidden"
              style={{ height: "min(80vh, 680px)" }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center gap-3 px-4 py-3 bg-[#2a2519] border-b border-[#3a3228] flex-shrink-0">
                <div className="w-8 h-8 rounded-full bg-[#d4a853]/20 flex items-center justify-center">
                  <Bot size={16} className="text-[#d4a853]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#e8dcc4]">AI-valmentaja</p>
                  {hasProgress && daysLeft && avgPct
                    ? <p className="text-xs text-[#9a8a6a] flex items-center gap-1"><TrendingUp size={10} className="text-[#d4a853]" />{daysLeft} pv kokeeseen · ka. {avgPct}</p>
                    : <p className="text-xs text-[#9a8a6a]">Näkee kaikki tuloksesi</p>}
                </div>
                <button onClick={() => setOpen(false)} className="text-[#9a8a6a] hover:text-[#e8dcc4] transition-colors p-1 rounded-lg hover:bg-[#3a3228]">
                  <X size={18} />
                </button>
              </div>

              {/* Messages — scrollable */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
                {messages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[85%] px-3 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === "user"
                        ? "bg-[#d4a853] text-[#15130f] rounded-br-sm font-medium"
                        : "bg-[#2a2519] text-[#e8dcc4] rounded-bl-sm border border-[#3a3228]"
                    }`}>
                      {msg.content}
                    </div>
                  </div>
                ))}
                {(loading || reviewLoading) && (
                  <div className="flex justify-start">
                    <div className="bg-[#2a2519] border border-[#3a3228] px-3 py-2 rounded-2xl rounded-bl-sm flex items-center gap-2">
                      <Loader2 size={14} className="animate-spin text-[#d4a853]" />
                      <span className="text-xs text-[#9a8a6a]">{reviewLoading ? "Ladataan kysymyksiä…" : "Analysoidaan…"}</span>
                    </div>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              {/* Review wrong answers button */}
              {isIdle && (
                <div className="px-4 pt-2 pb-1 flex-shrink-0">
                  <button
                    onClick={startWrongReview}
                    className="w-full flex items-center justify-center gap-2 bg-red-900/20 border border-red-700/40 text-red-200 hover:bg-red-900/35 hover:border-red-500/60 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors"
                  >
                    <BookOpen size={15} />
                    Käy läpi väärät vastaukseni — opeta minulle
                  </button>
                </div>
              )}

              {/* Quick prompts */}
              {showQuickPrompts && (
                <div className="px-4 pb-2 pt-1 flex flex-wrap gap-1.5 flex-shrink-0">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q.label}
                      onClick={() => send(q.text)}
                      className="text-xs bg-[#2a2519] border border-[#3a3228] text-[#c9b99a] hover:border-[#d4a853] hover:text-[#d4a853] rounded-full px-2.5 py-1 transition-colors"
                    >
                      {q.icon} {q.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Input */}
              <div className="p-4 border-t border-[#3a3228] bg-[#2a2519] flex-shrink-0">
                <div className="flex items-end gap-2">
                  <textarea
                    ref={inputRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={onKeyDown}
                    placeholder="Kysy jotain tai pyydä suunnitelmaa…"
                    rows={1}
                    className="flex-1 bg-[#15130f] border border-[#3a3228] rounded-xl px-3 py-2 text-sm text-[#e8dcc4] placeholder-[#9a8a6a] resize-none focus:outline-none focus:border-[#d4a853] transition-colors"
                    style={{ maxHeight: "7rem", overflowY: "auto" }}
                    onInput={(e) => {
                      const t = e.currentTarget;
                      t.style.height = "auto";
                      t.style.height = `${Math.min(t.scrollHeight, 112)}px`;
                    }}
                  />
                  <button
                    onClick={() => send()}
                    disabled={!input.trim() || loading}
                    className="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-xl bg-[#d4a853] hover:bg-[#e8c87a] disabled:opacity-40 text-[#15130f] transition-all active:scale-95"
                  >
                    <Send size={16} />
                  </button>
                </div>
                {/* Token usage bar */}
                {rateLimit?.remainingTokens && rateLimit?.limitTokens ? (
                  (() => {
                    const remaining = parseInt(rateLimit.remainingTokens);
                    const limit = parseInt(rateLimit.limitTokens);
                    const pct = Math.round((remaining / limit) * 100);
                    const isLow = pct < 20;
                    const isCritical = pct < 5;
                    return (
                      <div className="mt-2 space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className={isCritical ? "text-red-400" : isLow ? "text-yellow-400" : "text-[#9a8a6a]"}>
                            {isCritical ? "⛔" : isLow ? "⚠️" : "🟢"} {remaining.toLocaleString()} / {limit.toLocaleString()} tokens
                          </span>
                          {rateLimit.resetTokens && isLow && (
                            <span className="text-[#9a8a6a]">reset {rateLimit.resetTokens}</span>
                          )}
                        </div>
                        <div className="h-1 rounded-full bg-[#15130f] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${isCritical ? "bg-red-500" : isLow ? "bg-yellow-500" : "bg-[#d4a853]"}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  <p className="text-xs text-[#9a8a6a] mt-1.5 text-center">Shift+Enter uusi rivi · Esc sulkee</p>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
