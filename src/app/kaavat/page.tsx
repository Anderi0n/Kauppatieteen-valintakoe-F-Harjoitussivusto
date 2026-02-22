"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Search, X } from "lucide-react";
import { formulasData } from "@/lib/data";
import { TOPIC_LABELS } from "@/lib/constants";
import { loadState, toggleFormulaStudied } from "@/lib/storage";

const ALL = "kaikki";

export default function FormulasPage() {
  const [studied, setStudied] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(ALL);

  useEffect(() => setStudied(loadState().studiedFormulas), []);

  const categories = useMemo(
    () => [ALL, ...Array.from(new Set(formulasData.formulas.map((f) => f.category)))],
    []
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return formulasData.formulas.filter((f) => {
      const matchCat = category === ALL || f.category === category;
      const matchQ =
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.formula.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [search, category]);

  const studiedCount = studied.length;
  const total = formulasData.formulas.length;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end gap-3 mb-6">
        <div>
          <h1 className="text-3xl font-serif text-[#d4a853]">Kaavakirjasto</h1>
          <p className="text-sm text-[#9a8a6a] mt-1">
            {total} kaavaa · {studiedCount} opittu ({Math.round((studiedCount / total) * 100)}%)
          </p>
        </div>
        {/* Progress bar */}
        <div className="sm:ml-auto flex items-center gap-2 min-w-40">
          <div className="flex-1 h-2 rounded-full bg-[#2a2519] overflow-hidden">
            <div
              className="h-full bg-[#d4a853] transition-all"
              style={{ width: `${(studiedCount / total) * 100}%` }}
            />
          </div>
          <span className="text-xs text-[#9a8a6a] tabular-nums">{studiedCount}/{total}</span>
        </div>
      </div>

      {/* Search + filter */}
      <div className="flex flex-col sm:flex-row gap-2 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9a8a6a]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Hae kaavaa tai avainsanaa…"
            className="w-full bg-[#1e1b14] border border-[#3a3228] rounded-lg pl-9 pr-9 py-2 text-sm text-[#e8dcc4] placeholder:text-[#9a8a6a] focus:outline-none focus:border-[#d4a853]"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9a8a6a] hover:text-[#e8dcc4]">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                category === cat
                  ? "bg-[#d4a853] text-[#15130f] border-[#d4a853]"
                  : "border-[#3a3228] text-[#9a8a6a] hover:border-[#d4a853] hover:text-[#e8dcc4]"
              }`}
            >
              {cat === ALL ? "Kaikki" : (TOPIC_LABELS[cat] ?? cat)}
            </button>
          ))}
        </div>
      </div>

      {/* Results count */}
      {(search || category !== ALL) && (
        <p className="text-xs text-[#9a8a6a] mb-4">{filtered.length} kaavaa</p>
      )}

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-[#9a8a6a]">Ei tuloksia hakusanalla &ldquo;{search}&rdquo;</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((formula) => {
            const done = studied.includes(formula.id);
            return (
              <article
                key={formula.id}
                className={`bg-[#1e1b14] border rounded-lg p-4 transition-colors ${
                  done ? "border-green-800/50" : "border-[#3a3228]"
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <div className="text-xs text-[#9a8a6a]">
                      {TOPIC_LABELS[formula.category] ?? formula.category}
                    </div>
                    <h2 className="font-semibold text-[#e8dcc4]">{formula.name}</h2>
                  </div>
                  <button
                    onClick={() => setStudied(toggleFormulaStudied(formula.id).studiedFormulas)}
                    className={`shrink-0 rounded-md px-2.5 py-1 text-xs border flex items-center gap-1 transition-colors ${
                      done
                        ? "border-green-600 text-green-300 bg-green-900/20"
                        : "border-[#3a3228] text-[#9a8a6a] hover:border-[#d4a853]"
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {done ? "Opittu" : "Merkitse"}
                  </button>
                </div>

                {/* Formula box */}
                <div className="formula-text rounded-md bg-[#15130f] border border-[#3a3228] px-3 py-2 text-[#d4a853] mb-3 text-sm">
                  {formula.formula}
                </div>

                <p className="text-sm text-[#c9b99a] mb-2">{formula.description}</p>
                <p className="text-sm text-[#9a8a6a]">
                  <span className="text-[#9a8a6a]">Esim: </span>{formula.example}
                </p>
                {formula.trap && (
                  <p className="text-xs text-red-400 mt-2 border-t border-[#3a3228] pt-2">
                    ⚠️ {formula.trap}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
