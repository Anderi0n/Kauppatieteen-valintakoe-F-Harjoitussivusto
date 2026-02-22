"use client";

import { useState } from "react";
import { Calculator } from "lucide-react";

const drills = [
  { prompt: "502 / 1,255", answer: 400, help: "ALV verollisesta verottomaksi." },
  { prompt: "(126 - 120) / 120 * 100", answer: 5, help: "Inflaatio indeksistä." },
  { prompt: "1000 * 1,04^3", answer: 1124.86, help: "Korkoa korolle." },
  { prompt: "(85 - 70) / 10", answer: 1.5, help: "Z-arvo." },
  { prompt: "0,4 + 0,3 - 0,1", answer: 0.6, help: "Yhteenlaskusääntö." },
  { prompt: "10 * 9 * 8 / (3 * 2 * 1)", answer: 120, help: "Kombinaatio C(10,3)." },
  { prompt: "1,06 / 1,04 - 1", answer: 0.0192, help: "Reaalimuutos kertoimilla." },
  { prompt: "70 / 7", answer: 10, help: "Sääntö 70." },
];

export default function CalculatorPage() {
  const [answers, setAnswers] = useState<Record<number, string>>({});

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-serif text-[#d4a853] mb-2">Funktiolaskin-drillit</h1>
      <p className="text-sm text-[#9a8a6a] mb-6">Harjoittele kirjoittamaan laskut käsin. Valintakoe F:ssä on koejärjestelmän funktiolaskin, joten rutiinin pitää olla nopea.</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {drills.map((drill, index) => {
          const raw = answers[index] ?? "";
          const parsed = Number(raw.replace(",", "."));
          const ok = raw !== "" && Math.abs(parsed - drill.answer) <= Math.max(0.01, Math.abs(drill.answer) * 0.002);
          return (
            <article key={drill.prompt} className="bg-[#1e1b14] border border-[#3a3228] rounded-lg p-4">
              <div className="flex items-center gap-2 text-[#d4a853] mb-3"><Calculator className="w-5 h-5" /> <span className="formula-text">{drill.prompt}</span></div>
              <input value={raw} onChange={(event) => setAnswers((prev) => ({ ...prev, [index]: event.target.value }))} className="w-full bg-[#15130f] border border-[#3a3228] rounded-md px-3 py-2 mb-2" placeholder="Vastaus" />
              <div className={`text-sm ${ok ? "text-green-300" : "text-[#9a8a6a]"}`}>{ok ? "Oikein" : drill.help}</div>
            </article>
          );
        })}
      </div>
      <div className="mt-6 bg-[#1e1b14] border border-[#3a3228] rounded-lg p-4 text-sm text-[#9a8a6a]">
        Koepäivänä erillinen laskin ja tietokoneen oma laskinsovellus ovat kiellettyjä. Harjoittele siis näitä laskuja samalla tavalla kuin kokeessa: kaava, sulut, desimaalit ja tarkistus.
      </div>
    </div>
  );
}

