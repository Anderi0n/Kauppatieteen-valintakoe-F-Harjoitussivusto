"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, ChevronDown, ChevronLeft } from "lucide-react";
import { topicsData } from "@/lib/data";
import { TOPIC_LABELS } from "@/lib/constants";
import { loadState, toggleTopicStudied } from "@/lib/storage";
import type { Topic } from "@/lib/types";

const CATEGORY_LABELS: Record<string, string> = {
  matematiikka: "Matematiikka",
  talous: "Talous",
  logiikka: "Logiikka & Päättely",
};

const STATUS_CONFIG = {
  completed: { dot: "bg-green-500", label: "Valmis", text: "text-green-300" },
  partial:   { dot: "bg-yellow-500", label: "Kesken", text: "text-yellow-300" },
  missing:   { dot: "bg-red-500",   label: "Puuttuu", text: "text-red-300" },
};

export default function TheoryPage() {
  const [studied, setStudied] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState("kaikki");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<"list" | "detail">("list");

  useEffect(() => {
    const s = loadState();
    setStudied(s.studiedTopics);
    if (topicsData.topics.length > 0 && !selectedId) {
      setSelectedId(topicsData.topics[0].id);
    }
  }, []);// eslint-disable-line react-hooks/exhaustive-deps

  const categories = useMemo(() => {
    const cats = Array.from(new Set(topicsData.topics.map((t) => t.category)));
    return ["kaikki", ...cats];
  }, []);

  const filteredTopics = useMemo(() =>
    activeCategory === "kaikki"
      ? topicsData.topics
      : topicsData.topics.filter((t) => t.category === activeCategory),
    [activeCategory]
  );

  const selectedTopic = topicsData.topics.find((t) => t.id === selectedId) ?? null;
  const studiedCount = studied.length;
  const total = topicsData.topics.length;

  function selectTopic(topic: Topic) {
    setSelectedId(topic.id);
    setMobileView("detail");
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header + progress */}
      <div className="flex flex-col sm:flex-row sm:items-end gap-3 mb-5">
        <div>
          <h1 className="text-3xl font-serif text-[#d4a853]">Teoria</h1>
          <p className="text-sm text-[#9a8a6a] mt-1">{total} aihetta · {studiedCount} opittu</p>
        </div>
        <div className="sm:ml-auto flex items-center gap-2 min-w-40">
          <div className="flex-1 h-2 rounded-full bg-[#2a2519] overflow-hidden">
            <div className="h-full bg-[#d4a853] transition-all" style={{ width: `${(studiedCount / total) * 100}%` }} />
          </div>
          <span className="text-xs text-[#9a8a6a] tabular-nums">{studiedCount}/{total}</span>
        </div>
      </div>

      {/* Category tabs */}
      <div className="flex gap-1.5 flex-wrap mb-5">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
              activeCategory === cat
                ? "bg-[#d4a853] text-[#15130f] border-[#d4a853]"
                : "border-[#3a3228] text-[#9a8a6a] hover:border-[#d4a853] hover:text-[#e8dcc4]"
            }`}
          >
            {cat === "kaikki" ? `Kaikki (${total})` : (CATEGORY_LABELS[cat] ?? cat)}
          </button>
        ))}
      </div>

      {/* Two-pane layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-5 items-start">

        {/* LEFT: topic list */}
        <aside className={`${mobileView === "detail" ? "hidden lg:block" : "block"}`}>
          <div className="bg-[#1e1b14] border border-[#3a3228] rounded-lg overflow-hidden divide-y divide-[#3a3228]">
            {filteredTopics.map((topic) => {
              const done = studied.includes(topic.id);
              const isSelected = topic.id === selectedId;
              const sc = STATUS_CONFIG[topic.status];
              return (
                <button
                  key={topic.id}
                  onClick={() => selectTopic(topic)}
                  className={`w-full text-left flex items-center gap-3 px-4 py-3 transition-colors ${
                    isSelected ? "bg-[#2a2519]" : "hover:bg-[#1a1810]"
                  }`}
                >
                  <div className={`w-2 h-2 rounded-full shrink-0 ${sc.dot}`} />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-[#9a8a6a] truncate">{TOPIC_LABELS[topic.id] ?? topic.id}</div>
                    <div className={`text-sm font-medium truncate ${isSelected ? "text-[#d4a853]" : "text-[#e8dcc4]"}`}>
                      {topic.name}
                    </div>
                  </div>
                  {done && <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" />}
                </button>
              );
            })}
          </div>
        </aside>

        {/* RIGHT: topic detail */}
        <section className={`${mobileView === "list" ? "hidden lg:block" : "block"}`}>
          {/* Mobile back button */}
          <button
            onClick={() => setMobileView("list")}
            className="lg:hidden flex items-center gap-1 text-sm text-[#9a8a6a] mb-4 hover:text-[#e8dcc4]"
          >
            <ChevronLeft className="w-4 h-4" /> Kaikki aiheet
          </button>

          {selectedTopic ? (
            <TopicDetail
              topic={selectedTopic}
              done={studied.includes(selectedTopic.id)}
              onToggleStudied={() => setStudied(toggleTopicStudied(selectedTopic.id).studiedTopics)}
            />
          ) : (
            <div className="flex items-center justify-center h-64 bg-[#1e1b14] border border-[#3a3228] rounded-lg text-[#9a8a6a] text-sm">
              Valitse aihe vasemmalta
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function TopicDetail({ topic, done, onToggleStudied }: {
  topic: Topic;
  done: boolean;
  onToggleStudied: () => void;
}) {
  const [openSection, setOpenSection] = useState<string | null>("teoria");
  const sc = STATUS_CONFIG[topic.status];

  return (
    <div className="bg-[#1e1b14] border border-[#3a3228] rounded-lg p-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <div className={`w-2 h-2 rounded-full ${sc.dot}`} />
            <span className={`text-xs ${sc.text}`}>{sc.label}</span>
            <span className="text-xs text-[#9a8a6a]">·</span>
            <span className="text-xs text-[#9a8a6a]">{TOPIC_LABELS[topic.category] ?? topic.category}</span>
          </div>
          <h2 className="text-xl font-semibold text-[#e8dcc4]">{topic.name}</h2>
          <p className="text-sm text-[#c9b99a] mt-1.5 leading-relaxed">{topic.summary}</p>
        </div>
        <button
          onClick={onToggleStudied}
          className={`shrink-0 flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs border transition-colors ${
            done
              ? "border-green-600 text-green-300 bg-green-900/20"
              : "border-[#3a3228] text-[#9a8a6a] hover:border-[#d4a853] hover:text-[#e8dcc4]"
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          {done ? "Opittu ✓" : "Merkitse opituksi"}
        </button>
      </div>

      <p className="text-xs text-[#9a8a6a] mb-4 pb-3 border-b border-[#3a3228]">{topic.source}</p>

      {/* Accordion sections */}
      <div className="space-y-2">
        <AccordionSection
          id="teoria" title="📖 Teoria"
          open={openSection === "teoria"} onToggle={(id) => setOpenSection(openSection === id ? null : id)}
        >
          <div className="space-y-2.5">
            {topic.theory.map((p, i) => (
              <p key={i} className="text-sm text-[#e8dcc4] leading-relaxed">{p}</p>
            ))}
          </div>
        </AccordionSection>

        <AccordionSection
          id="esimerkki" title="🔢 Laskettu esimerkki"
          open={openSection === "esimerkki"} onToggle={(id) => setOpenSection(openSection === id ? null : id)}
        >
          <p className="text-sm text-[#c9b99a] mb-3">{topic.example.prompt}</p>
          <div className="rounded-md bg-[#15130f] border border-[#d4a853]/30 px-3 py-2.5 formula-text text-sm text-[#d4a853]">
            {topic.example.solution}
          </div>
        </AccordionSection>

        <AccordionSection
          id="ansa" title="⚠️ Yleinen ansa — varo tätä"
          open={openSection === "ansa"} onToggle={(id) => setOpenSection(openSection === id ? null : id)}
        >
          <div className="flex gap-3">
            <div className="w-1 rounded-full bg-red-500 shrink-0" />
            <p className="text-sm text-red-200 leading-relaxed">{topic.commonTrap}</p>
          </div>
        </AccordionSection>

        <AccordionSection
          id="harjoittele" title="✏️ Miten harjoitella"
          open={openSection === "harjoittele"} onToggle={(id) => setOpenSection(openSection === id ? null : id)}
        >
          <ul className="space-y-2">
            {topic.howToPractice.map((item, i) => (
              <li key={i} className="flex gap-2 text-sm text-[#c9b99a]">
                <span className="text-[#d4a853] shrink-0 mt-0.5">→</span>
                {item}
              </li>
            ))}
          </ul>
        </AccordionSection>
      </div>

      {/* Key terms */}
      <div className="mt-4 pt-3 border-t border-[#3a3228]">
        <div className="text-xs text-[#9a8a6a] mb-2 uppercase tracking-wider">Avainkäsitteet</div>
        <div className="flex flex-wrap gap-1.5">
          {topic.keyTerms.map((term) => (
            <span key={term} className="text-xs rounded-full bg-[#15130f] border border-[#3a3228] px-2.5 py-1 text-[#c9b99a]">
              {term}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function AccordionSection({ id, title, open, onToggle, children }: {
  id: string;
  title: string;
  open: boolean;
  onToggle: (id: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-md border border-[#3a3228] overflow-hidden">
      <button
        onClick={() => onToggle(id)}
        className="w-full flex items-center justify-between gap-3 px-4 py-2.5 bg-[#15130f] text-sm font-medium text-[#e8dcc4] hover:text-[#d4a853] transition-colors text-left"
      >
        {title}
        <ChevronDown className={`w-4 h-4 shrink-0 transition-transform text-[#9a8a6a] ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="px-4 py-3.5">
          {children}
        </div>
      )}
    </div>
  );
}
