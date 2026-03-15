"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { loadQuestionsData } from "@/lib/data";
import { DIFFICULTY_LABELS, TOPIC_LABELS } from "@/lib/constants";
import { loadState, saveAttempt } from "@/lib/storage";
import type { AppState, Question, QuestionsData, QuizAttempt } from "@/lib/types";

export default function ReviewPage() {
  const [questionsData, setQuestionsData] = useState<QuestionsData | null>(null);
  const [state, setState] = useState<AppState | null>(null);
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number | null | undefined>(undefined);

  useEffect(() => {
    loadQuestionsData().then(setQuestionsData);
  }, []);

  useEffect(() => setState(loadState()), []);

  const dueQuestions = useMemo(() => {
    if (!state || !questionsData) return [];
    const now = Date.now();
    return questionsData.questions
      .filter((question) => {
        const stat = state.questionStats[question.id];
        return stat && (stat.wrong > 0 || stat.blank > 0 || Date.parse(stat.due) <= now);
      })
      .slice(0, 40);
  }, [state, questionsData]);

  const active = dueQuestions[index];
  const dueTheory = state ? Math.max(0, 54 - state.studiedTopics.length) : 0;
  const dueFormulas = state ? Math.max(0, 40 - state.studiedFormulas.length) : 0;
  const dueTraps = state ? Math.max(0, 32 - state.studiedTraps.length) : 0;

  function submit(question: Question, answer: number | null) {
    const correct = answer === question.correctIndex ? 1 : 0;
    const wrong = answer !== null && answer !== question.correctIndex ? 1 : 0;
    const attempt: QuizAttempt = {
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      mode: "kertaus",
      topic: question.topic,
      difficulty: question.difficulty,
      totalQuestions: 1,
      correct,
      wrong,
      blank: answer === null ? 1 : 0,
      score: correct - wrong * 0.5,
      maxScore: 1,
      percentage: correct ? 100 : 0,
      answers: { [question.id]: answer },
    };
    saveAttempt(attempt, [question]);
    setState(loadState());
    setChosen(answer);
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-serif text-[#d4a853] mb-2">Kertausjono</h1>
      <p className="text-sm text-[#9a8a6a] mb-6">Tänne nousevat väärin menneet, tyhjäksi jätetyt ja erääntyneet kysymykset.</p>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Metric label="Kysymykset" value={dueQuestions.length} />
        <Metric label="Teoria" value={dueTheory} />
        <Metric label="Kaavat" value={dueFormulas} />
        <Metric label="Ansat" value={dueTraps} />
      </div>
      {!questionsData ? (
        <div className="bg-[#1e1b14] border border-[#3a3228] rounded-lg p-8 text-center">
          <p className="text-[#9a8a6a] animate-pulse">Ladataan kysymyksiä…</p>
        </div>
      ) : !active ? (
        <div className="bg-[#1e1b14] border border-[#3a3228] rounded-lg p-8 text-center">
          <RotateCcw className="w-8 h-8 text-[#d4a853] mx-auto mb-3" />
          <p className="text-[#9a8a6a] mb-4">Ei erääntyneitä kysymyksiä vielä. Tee simulaatio tai harjoituskoe, niin jono täyttyy automaattisesti.</p>
          <Link href="/simulaatio" className="inline-flex bg-[#d4a853] text-[#15130f] font-semibold rounded-md px-4 py-2">Tee simulaatio</Link>
        </div>
      ) : (
        <section className="bg-[#1e1b14] border border-[#3a3228] rounded-lg p-5">
          <div className="flex flex-wrap gap-2 text-xs text-[#9a8a6a] mb-4">
            <span className="font-mono text-[#d4a853]">{index + 1}/{dueQuestions.length}</span>
            <span>{TOPIC_LABELS[active.topic] ?? active.topic}</span>
            <span>{DIFFICULTY_LABELS[active.difficulty]}</span>
          </div>
          {active.context && <p className="text-sm text-[#c9b99a] mb-3">{active.context}</p>}
          <h2 className="text-xl text-[#e8dcc4] mb-5">{active.question}</h2>
          <div className="space-y-2">
            {active.options.map((option, optionIndex) => (
              <button key={option} onClick={() => submit(active, optionIndex)} disabled={chosen !== undefined} className={`w-full text-left rounded-lg border px-4 py-3 ${chosen !== undefined && optionIndex === active.correctIndex ? "border-green-500 bg-green-500/10" : chosen === optionIndex ? "border-red-500 bg-red-500/10" : "border-[#3a3228] hover:border-[#d4a853]"}`}>
                {option}
              </button>
            ))}
          </div>
          <button onClick={() => submit(active, null)} disabled={chosen !== undefined} className="mt-3 rounded-md border border-[#3a3228] px-3 py-2 text-sm text-[#9a8a6a]">Tyhjä</button>
          {chosen !== undefined && (
            <div className="mt-5 rounded-lg bg-[#15130f] border border-[#3a3228] p-4">
              <div className="text-[#d4a853] font-semibold mb-2">Selitys</div>
              <p className="text-sm text-[#e8dcc4]">{active.explanation}</p>
              {index < dueQuestions.length - 1 ? (
                <button onClick={() => { setChosen(undefined); setIndex((v) => v + 1); }} className="mt-4 bg-[#d4a853] text-[#15130f] rounded-md px-4 py-2 font-semibold">Seuraava →</button>
              ) : (
                <div className="mt-4 space-y-2">
                  <p className="text-sm text-green-300 font-semibold">✓ Jono käyty läpi!</p>
                  <button onClick={() => { setState(loadState()); setIndex(0); setChosen(undefined); }} className="bg-[#d4a853] text-[#15130f] rounded-md px-4 py-2 font-semibold text-sm">Päivitä jono</button>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return <div className="bg-[#1e1b14] border border-[#3a3228] rounded-lg p-4"><div className="text-xs uppercase tracking-wider text-[#9a8a6a]">{label}</div><div className="font-mono text-3xl text-[#d4a853]">{value}</div></div>;
}
