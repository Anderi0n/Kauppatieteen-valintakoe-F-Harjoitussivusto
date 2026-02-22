"use client";

import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { formatFinnishDate, getNextExamDate } from "@/lib/constants";

const sections = [
  {
    title: "Mukaan",
    items: ["Kannettava tietokone", "Virtajohto", "Voimassa oleva henkilöllisyystodistus", "Tunniste / QR-koodi", "Kynä", "Pienet eväät", "Langallinen hiiri tai näppäimistö vain jos tarvitset"],
  },
  {
    title: "Pois",
    items: ["Puhelin kokeen ajaksi pois hallusta", "Ei erillistä laskinta", "Ei kuulokkeita", "Ei langattomia hiiriä, näppäimistöjä tai älykelloja", "Ei omia tiedostoja tai ohjelmia auki", "Ei näytönsuojakalvoa"],
  },
  {
    title: "Ennen koetta",
    items: ["Testaa Vallu-harjoituskoe", "Päivitä selain", "Varmista akun kunto", "Sulje VPN ja ylimääräiset tietoturva-/selainlaajennukset", "Saavu paikalle vähintään tuntia ennen", "Pukeudu lämpimästi"],
  },
];

export default function ExamDayPage() {
  const [examDateLabel, setExamDateLabel] = useState<string>("");

  useEffect(() => {
    setExamDateLabel(formatFinnishDate(getNextExamDate()));
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-serif text-[#d4a853] mb-2">
        Koepäivä {examDateLabel}
      </h1>
      <p className="text-sm text-[#9a8a6a] mb-6">Valintakoe F alkaa klo 9.00 ja kestää 3 tuntia. Myöhässä saapuvia ei oteta kokeeseen.</p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {sections.map((section) => (
          <section key={section.title} className="bg-[#1e1b14] border border-[#3a3228] rounded-lg p-4">
            <h2 className="font-semibold text-[#e8dcc4] mb-3">{section.title}</h2>
            <div className="space-y-2">
              {section.items.map((item) => (
                <div key={item} className="flex items-start gap-2 text-sm text-[#c9b99a]">
                  <CheckCircle2 className="w-4 h-4 text-[#d4a853] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
      <div className="mt-6 bg-[#1e1b14] border border-[#3a3228] rounded-lg p-4">
        <h2 className="font-semibold text-[#e8dcc4] mb-2">Viimeinen strategia</h2>
        <p className="text-sm text-[#9a8a6a]">Vastaa varmoihin ensin, merkitse epävarmat, älä jää yhteen tehtävään kiinni. Miinuspisteillä puhdas arvaus on kallis, mutta kahden vaihtoehdon väliin rajattu vastaus voi olla järkevä.</p>
      </div>
    </div>
  );
}

