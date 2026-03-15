"use client";

import { useEffect, useState } from "react";
import { FileText } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { materialsData } from "@/lib/data";
import { TOPIC_LABELS } from "@/lib/constants";
import type { MaterialSet } from "@/lib/types";

export default function MaterialPage() {
  const [setIndex, setSetIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [mounted, setMounted] = useState(false);
  const active = materialsData.sets[setIndex];
  const correct = active.questions.filter((question) => answers[question.id] === question.correctIndex).length;

  useEffect(() => setMounted(true), []);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-serif text-[#d4a853] mb-2">Aineistotehtävät</h1>
      <p className="text-sm text-[#9a8a6a] mb-6">Harjoittele kokeessa annettavan aineiston lukemista: taulukot, indeksit, väitteet ja soveltava päättely.</p>
      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-5">
        <aside className="bg-[#1e1b14] border border-[#3a3228] rounded-lg p-3 h-fit">
          {materialsData.sets.map((set, index) => (
            <button key={set.id} onClick={() => { setSetIndex(index); setAnswers({}); }} className={`w-full text-left rounded-md px-3 py-2 mb-1 ${index === setIndex ? "bg-[#d4a853] text-[#15130f]" : "text-[#9a8a6a] hover:bg-[#15130f]"}`}>
              <div className="text-sm font-medium">{set.title}</div>
              <div className="text-xs opacity-80">{TOPIC_LABELS[set.topic] ?? set.topic}</div>
            </button>
          ))}
        </aside>
        <section className="bg-[#1e1b14] border border-[#3a3228] rounded-lg p-5">
          <div className="flex items-start gap-3 mb-4">
            <FileText className="w-6 h-6 text-[#d4a853] shrink-0" />
            <div>
              <div className="text-xs text-[#9a8a6a]">{active.source}</div>
              <h2 className="text-xl font-semibold text-[#e8dcc4]">{active.title}</h2>
              <p className="text-sm text-[#c9b99a] mt-1">{active.intro}</p>
            </div>
          </div>
          <div className="overflow-x-auto mb-6">
            <table className="w-full text-sm border border-[#3a3228]">
              <thead className="bg-[#15130f] text-[#d4a853]">
                <tr>{active.table.columns.map((column) => <th key={column} className="text-left p-2 border-b border-[#3a3228]">{column}</th>)}</tr>
              </thead>
              <tbody>
                {active.table.rows.map((row, rowIndex) => (
                  <tr key={rowIndex} className="border-b border-[#3a3228] last:border-b-0">
                    {row.map((cell, cellIndex) => <td key={`${rowIndex}-${cellIndex}`} className="p-2 text-[#e8dcc4]">{cell}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {active.chart && mounted && <MaterialChart set={active} />}
          <div className="space-y-5">
            {active.questions.map((question, questionIndex) => {
              const chosen = answers[question.id];
              const revealed = chosen !== undefined;
              return (
                <article key={question.id} className="rounded-lg bg-[#15130f] border border-[#3a3228] p-4">
                  <h3 className="text-[#e8dcc4] mb-3">{questionIndex + 1}. {question.question}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {question.options.map((option, optionIndex) => (
                      <button key={option} onClick={() => setAnswers((prev) => ({ ...prev, [question.id]: optionIndex }))} className={`text-left rounded-md border px-3 py-2 text-sm ${revealed && optionIndex === question.correctIndex ? "border-green-500 bg-green-500/10" : revealed && optionIndex === chosen ? "border-red-500 bg-red-500/10" : "border-[#3a3228] hover:border-[#d4a853]"}`}>
                        {option}
                      </button>
                    ))}
                  </div>
                  {revealed && <p className="text-sm text-[#9a8a6a] mt-3">{question.explanation}</p>}
                </article>
              );
            })}
          </div>
          <div className="mt-5 text-sm text-[#9a8a6a]">Tulos tässä aineistossa: <span className="font-mono text-[#d4a853]">{correct}/{active.questions.length}</span></div>
        </section>
      </div>
    </div>
  );
}

function MaterialChart({ set }: { set: MaterialSet }) {
  const chart = set.chart;
  if (!chart) return null;

  return (
    <div className="mb-6 rounded-lg border border-[#3a3228] bg-[#15130f] p-4">
      <h3 className="text-sm font-semibold text-[#d4a853] mb-3">{chart.title}</h3>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          {chart.type === "bar" ? (
            <BarChart data={chart.data}>
              <CartesianGrid stroke="#3a3228" />
              <XAxis dataKey={chart.xKey} stroke="#9a8a6a" />
              <YAxis stroke="#9a8a6a" />
              <Tooltip contentStyle={{ background: "#1e1b14", border: "1px solid #3a3228", color: "#e8dcc4" }} />
              <Legend />
              {chart.yKeys.map((key, index) => <Bar key={key} dataKey={key} fill={chartColor(index)} />)}
            </BarChart>
          ) : chart.type === "scatter" ? (
            <ScatterChart>
              <CartesianGrid stroke="#3a3228" />
              <XAxis dataKey={chart.xKey} name={chart.xKey} stroke="#9a8a6a" type="number" />
              <YAxis dataKey={chart.yKeys[0]} name={chart.yKeys[0]} stroke="#9a8a6a" type="number" />
              <Tooltip cursor={{ strokeDasharray: "3 3" }} contentStyle={{ background: "#1e1b14", border: "1px solid #3a3228", color: "#e8dcc4" }} />
              <Scatter data={chart.data} fill="#d4a853" name={chart.yKeys[0]} />
            </ScatterChart>
          ) : (
            <LineChart data={chart.data}>
              <CartesianGrid stroke="#3a3228" />
              <XAxis dataKey={chart.xKey} stroke="#9a8a6a" />
              <YAxis stroke="#9a8a6a" />
              <Tooltip contentStyle={{ background: "#1e1b14", border: "1px solid #3a3228", color: "#e8dcc4" }} />
              <Legend />
              {chart.yKeys.map((key, index) => <Line key={key} type="monotone" dataKey={key} stroke={chartColor(index)} strokeWidth={2} dot />)}
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function chartColor(index: number) {
  return ["#d4a853", "#5b8fcc", "#4a9f6a", "#cc5b5b", "#9a6aaf"][index % 5];
}
