"use client";

import { useState } from "react";
import Link from "next/link";
import { ShieldCheck, Scale, Database, Bot, Trash2, CheckCircle2, ExternalLink } from "lucide-react";
import { clearAllData, clearSimHistory } from "@/lib/storage";

export default function PrivacyLegalPage() {
  const [confirmClear, setConfirmClear] = useState(false);
  const [cleared, setCleared] = useState(false);

  const handleClearLocal = () => {
    clearAllData();
    clearSimHistory();
    setConfirmClear(false);
    setCleared(true);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 pb-24 md:pb-12">
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 text-xs text-[#d4a853] bg-[#d4a853]/10 border border-[#d4a853]/30 rounded-full px-3 py-1 mb-3">
          <ShieldCheck className="w-3.5 h-3.5" />
          Tietosuoja &amp; Käyttöehdot
        </div>
        <h1 className="text-3xl font-serif text-[#d4a853] mb-2">
          Tietosuojaseloste ja käyttöehdot
        </h1>
        <p className="text-sm text-[#9a8a6a]">
          Selkeä yhteenveto siitä, mitä tietoja tämä sivusto käsittelee, mitä kolmansien osapuolien palveluita käytetään ja mitkä ovat palvelun käyttöehdot.
        </p>
      </div>

      <div className="space-y-6">
        {/* 1. Legal / Disclaimer */}
        <section className="rounded-xl border border-[#3a3228] bg-[#1e1b14] p-6">
          <div className="flex items-center gap-2.5 mb-3">
            <Scale className="w-5 h-5 text-[#d4a853] shrink-0" />
            <h2 className="text-lg font-semibold text-[#e8dcc4]">
              1. Epävirallinen palvelu ja vastuuvapauslauseke
            </h2>
          </div>
          <div className="space-y-3 text-sm text-[#c9b99a] leading-relaxed">
            <p>
              Tämä sivusto on itsenäinen, ei-kaupallinen opiskeluprojekti. Palvelu <strong className="text-[#e8dcc4]">ei ole</strong> Aalto-yliopiston, Aalto-yliopiston kauppakorkeakoulun tai Kauppatieteellisen alan yhteisvalinnan virallinen palvelu eikä sidoksissa niihin.
            </p>
            <p>
              Kaikki kysymykset, kaavat, teoria-aineistot, koepäivämuistilistat ja AI-valmentajan vastaukset tarjotaan sellaisenaan (<span className="italic">as-is</span>) itseopiskelun tueksi. Sivuston ylläpitäjä ei takaa sisällön virheettömyyttä tai koemenestystä. Tarkista aina viralliset valintaperusteet, koepäivät ja ohjeet{" "}
              <a
                href="https://opintopolku.fi"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#d4a853] underline hover:text-[#e8c87a]"
              >
                Opintopolusta
              </a>{" "}
              ja Kauppatieteellisen alan yhteisvalinnan virallisilta sivuilta.
            </p>
          </div>
        </section>

        {/* 2. Data & Privacy */}
        <section className="rounded-xl border border-[#3a3228] bg-[#1e1b14] p-6">
          <div className="flex items-center gap-2.5 mb-3">
            <Database className="w-5 h-5 text-[#5b8fcc] shrink-0" />
            <h2 className="text-lg font-semibold text-[#e8dcc4]">
              2. Tietosuojaseloste (EU GDPR)
            </h2>
          </div>
          <div className="space-y-4 text-sm text-[#c9b99a] leading-relaxed">
            <p>
              Sivustoa voi käyttää täysin ilman rekisteröitymistä. Emme käytä mainos- tai seurantaevästeitä (ei Google Analyticsia, mainosverkkoja tai kolmannen osapuolen seurantapikseleitä).
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-lg border border-[#3a3228] bg-[#15130f] p-4">
                <h3 className="font-semibold text-[#e8dcc4] mb-1.5 text-sm">Paikallinen tallennus (localStorage)</h3>
                <p className="text-xs text-[#9a8a6a] leading-relaxed">
                  Harjoitustulokset, aihekohtainen edistyminen, kertausjono ja opitut aiheet tallennetaan vain oman selaimesi paikalliseen muistiin (<code className="text-[#d4a853]">aalto-prep-v1</code> ja <code className="text-[#d4a853]">aalto-simhistory-v1</code>). Nämä tiedot eivät lähde laitteeltasi, ellet kirjaudu sisään.
                </p>
              </div>

              <div className="rounded-lg border border-[#3a3228] bg-[#15130f] p-4">
                <h3 className="font-semibold text-[#e8dcc4] mb-1.5 text-sm">Vapaaehtoinen tili (Supabase)</h3>
                <p className="text-xs text-[#9a8a6a] leading-relaxed">
                  Jos luot tilin edistymisen synkronointia varten, sähköpostiosoitteesi ja salattu tunnistautumistieto käsitellään{" "}
                  <a href="https://supabase.com/privacy" target="_blank" rel="noopener noreferrer" className="text-[#d4a853] underline">
                    Supabasen
                  </a>{" "}
                  kautta, ja harjoitustuloksesi tallennetaan tilillesi (<code className="text-[#d4a853]">user_progress</code>) laitteiden välistä synkronointia varten. Tietoja ei myydä tai luovuteta markkinointiin.
                </p>
              </div>

              <div className="rounded-lg border border-[#3a3228] bg-[#15130f] p-4">
                <h3 className="font-semibold text-[#e8dcc4] mb-1.5 text-sm">AI-valmentaja (Groq API)</h3>
                <p className="text-xs text-[#9a8a6a] leading-relaxed">
                  Kun lähetät viestin AI-valmentajalle, viestisi sekä opiskelutilastojen yhteenveto (ja pyydettäessä väärin menneet koekysymykset) välitetään palvelimen kautta{" "}
                  <a href="https://groq.com/privacy-policy/" target="_blank" rel="noopener noreferrer" className="text-[#d4a853] underline">
                    Groqin
                  </a>{" "}
                  rajapintaan vastauksen tuottamiseksi. Keskusteluja ei tallenneta tietokantaan istunnon jälkeen. Älä kirjoita chattiin arkaluonteisia henkilötietoja.
                </p>
              </div>

              <div className="rounded-lg border border-[#3a3228] bg-[#15130f] p-4">
                <h3 className="font-semibold text-[#e8dcc4] mb-1.5 text-sm">Hosting ja tekniset lokit (Vercel)</h3>
                <p className="text-xs text-[#9a8a6a] leading-relaxed">
                  Sivusto on julkaistu{" "}
                  <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-[#d4a853] underline">
                    Vercelissä
                  </a>
                  , joka käsittelee tavanomaisia teknisiä verkkopyyntölokeja (kuten IP-osoite ja aikaleima) palvelun toimivuuden ja tietoturvan varmistamiseksi.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Copyright & Sources */}
        <section className="rounded-xl border border-[#3a3228] bg-[#1e1b14] p-6">
          <div className="flex items-center gap-2.5 mb-3">
            <Bot className="w-5 h-5 text-[#4a9f6a] shrink-0" />
            <h2 className="text-lg font-semibold text-[#e8dcc4]">
              3. Tekijänoikeudet ja lähdemateriaalit
            </h2>
          </div>
          <div className="space-y-3 text-sm text-[#c9b99a] leading-relaxed">
            <p>
              Sivuston sovelluskoodi on julkaistu avoimena portfolioprojektina GitHubissa. Julkiset suomalaiset korkeakoulujen valintakokeet ovat julkisuuslain mukaisia julkisia asiakirjoja, ja sivuston muut harjoituskysymykset, kaavatiivistelmät ja selitykset on laadittu opiskelukäyttöön.
            </p>
            <p>
              Jos olet oikeudenhaltija ja katsot jonkin sivustolla olevan sisällön loukkaavan oikeuksiasi, ota yhteyttä alla olevan linkin kautta — poistamme tai korjaamme sisällön viipymättä.
            </p>
          </div>
        </section>

        {/* 4. User rights & Local data deletion */}
        <section className="rounded-xl border border-[#3a3228] bg-[#1e1b14] p-6">
          <div className="flex items-center gap-2.5 mb-3">
            <Trash2 className="w-5 h-5 text-[#cc5b5b] shrink-0" />
            <h2 className="text-lg font-semibold text-[#e8dcc4]">
              4. Oikeutesi ja tietojen poistaminen
            </h2>
          </div>
          <div className="space-y-3 text-sm text-[#c9b99a] leading-relaxed">
            <p>
              EU:n yleisen tietosuoja-asetuksen (GDPR) mukaisesti sinulla on oikeus tarkastaa, oikaista ja pyytää poistamaan sinua koskevat tiedot.
            </p>
            <ul className="list-disc pl-5 space-y-1 text-[#9a8a6a]">
              <li>Paikalliset selaimeen tallennetut harjoitustiedot voit poistaa heti alla olevalla painikkeella.</li>
              <li>Pilvitilin ja siihen synkronoitujen tietojen poistopyynnöt sekä muut tietosuoja- ja tekijänoikeusasiat voit lähettää projektin GitHub-sivun kautta.</li>
            </ul>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              {!confirmClear ? (
                <button
                  onClick={() => { setConfirmClear(true); setCleared(false); }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium border border-red-700/40 bg-red-900/15 text-red-300 hover:bg-red-900/30 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Tyhjennä paikalliset selaintiedot
                </button>
              ) : (
                <div className="inline-flex items-center gap-2 bg-red-900/20 border border-red-700/40 rounded-lg px-3 py-2">
                  <span className="text-xs text-red-200">Poistetaanko paikalliset tulokset tästä selaimesta?</span>
                  <button
                    onClick={handleClearLocal}
                    className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-semibold hover:bg-red-500 transition-colors"
                  >
                    Kyllä, poista
                  </button>
                  <button
                    onClick={() => setConfirmClear(false)}
                    className="px-2.5 py-1 rounded bg-[#2a2519] text-[#c9b99a] text-xs hover:text-[#e8dcc4] transition-colors"
                  >
                    Peruuta
                  </button>
                </div>
              )}

              <a
                href="https://github.com/Anderi0n/Kauppatieteen-valintakoe-F-Harjoitussivusto/issues"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium border border-[#3a3228] bg-[#15130f] text-[#d4a853] hover:border-[#d4a853]/50 transition-colors"
              >
                Ota yhteyttä / Poistopyyntö (GitHub)
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            {cleared && (
              <div className="flex items-center gap-2 text-xs text-green-300 bg-green-900/20 border border-green-700/30 rounded-lg px-3 py-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Paikalliset selaintiedot (localStorage) on tyhjennetty.
              </div>
            )}
          </div>
        </section>

        <div className="flex items-center justify-between text-xs text-[#9a8a6a] pt-2">
          <span>Päivitetty: 2026</span>
          <Link href="/" className="text-[#d4a853] hover:underline">
            ← Takaisin etusivulle
          </Link>
        </div>
      </div>
    </div>
  );
}
