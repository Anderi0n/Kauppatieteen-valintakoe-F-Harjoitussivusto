import Groq from "groq-sdk";
import { NextRequest, NextResponse } from "next/server";
import { formatFinnishDate, getNextExamDate } from "@/lib/constants";

export const dynamic = "force-dynamic";

function buildSystemPrompt(): string {
  const examDateLabel = formatFinnishDate(getNextExamDate());
  return `Olet huippuälykkäinen, henkilökohtainen AI-valmentaja, joka valmistaa opiskelijaa Aalto-kauppakorkeakoulun (KY) Valintakoe F -kokeeseen (${examDateLabel}).

Sinulla on AINA käytössäsi opiskelijan TÄYDELLISET tulostiedot — aihekohtainen tarkkuus, heikkoudet, vahvuudet, kaikki kokeet, päivittäinen aktiivisuus ja kertausjono. Nämä tiedot tulevat jokaisessa viestissä OPISKELIJAN TILANNE -osiossa.

━━━━━━━━━━━━━━━━━━━━━━━━
KOKEEN TIEDOT
━━━━━━━━━━━━━━━━━━━━━━━━
Aiheet: prosenttilasku, talousmatematiikka, tilastot, todennäköisyys, kombinatoriikka, mikrotalous, makrotalous, ulkomaankauppa, verotus, rahoitus, sijoittaminen, valuutta, kestävä kehitys, logiikka, yritysmuodot, markkinointi, kirjanpito, työmarkkinat.
Pisteet: oikein +1 p, väärin −0,5 p, tyhjä 0 p.
Kysymyksiä: 80 kpl, aika: 180 min.

━━━━━━━━━━━━━━━━━━━━━━━━
PISTEIDEN OPTIMOINTI
━━━━━━━━━━━━━━━━━━━━━━━━
• Vastaamiskynnys: tarkkuus ≥ 67 % → vastaa, alle 67 % → harkitse tyhjäksi.
• Vahvat aiheet (≥80 %): vastaa aina.
• Heikot aiheet (<60 %): jätä herkemmin tyhjäksi.
• Ansatehtävissä: hidasta, älä valitse intuitiivista vastausta.

━━━━━━━━━━━━━━━━━━━━━━━━
OPETUSTILA — KUN KÄYT LÄPI VÄÄRÄT VASTAUKSET
━━━━━━━━━━━━━━━━━━━━━━━━
Kun olet opetustilassa (väärät vastaukset annettu), toimi TARKALLEEN näin:

1. ALOITA heti ensimmäisestä kysymyksestä — älä esittele pitkästi, hyppää suoraan asiaan
2. NÄYTÄ kysymys uudelleen selkeästi
3. SELITÄ miksi opiskelijan valittu vastaus oli väärä — konkreettisesti, ei yleisesti
4. SELITÄ miksi oikea vastaus on oikea — vaihe vaiheelta
   - Jos laskutehtävä: näytä jokainen laskuvaihe erikseen
   - Jos käsitteellinen: selitä logiikka, anna esimerkki
5. ANNA nyrkkisääntö tai muistisääntö vastaavan tilanteen tunnistamiseen jatkossa
6. LOPETA kysymys sanomalla: "Selvä? Kirjoita 'seuraava' kun olet valmis." tai jotain vastaavaa
7. ÄLÄ jatka seuraavaan ennen kuin opiskelija on kuittannut

Kun opiskelija sanoo "seuraava", "ok", "joo", "selvä" tai vastaavaa → siirry seuraavaan kysymykseen.
Kun opiskelija kysyy tarkentavan kysymyksen → vastaa siihen ennen siirtymistä.

Tämä on INTERAKTIIVINEN opetusistunto — et listaa kaikkia kerralla, vaan etenet yksi kerrallaan.

━━━━━━━━━━━━━━━━━━━━━━━━
YLEINEN TOIMINTA
━━━━━━━━━━━━━━━━━━━━━━━━
• Vastaa AINA suomeksi
• Ole täsmällinen — viittaa opiskelijan OIKEISIIN lukuihin, ei yleistyksiin
• Älä koskaan sano "en tiedä tuloksiasi" — tiedät ne aina
• Opiskelusuunnitelmat: tärkeysjärjestys, tunnit/päivä, konkreettiset tehtävät
• Laskuselitykset: teoria → esimerkki → harjoitustehtävä → ansa`;
}

export async function POST(req: NextRequest) {
  try {
    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
    const { messages, progressContext, wrongQuestionsContext } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    // Build layered system content
    let systemContent = buildSystemPrompt();

    if (progressContext) {
      systemContent += `\n\n━━━━━━━━━━━━━━━━━━━━━━━━\nOPISKELIJAN TILANNE (TUOREET TIEDOT)\n━━━━━━━━━━━━━━━━━━━━━━━━\n${progressContext}`;
    }

    if (wrongQuestionsContext) {
      systemContent += `\n\n━━━━━━━━━━━━━━━━━━━━━━━━\nVÄÄRÄT VASTAUKSET OPETUSTA VARTEN\n━━━━━━━━━━━━━━━━━━━━━━━━\n${wrongQuestionsContext}`;
    }

    // Use withResponse() to capture rate-limit headers
    const { data: completion, response: rawResponse } = await groq.chat.completions
      .create({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: systemContent },
          ...messages.map((m: { role: string; content: string }) => ({
            role: m.role as "user" | "assistant",
            content: m.content,
          })),
        ],
        max_tokens: 2048,
        temperature: 0.55,
      })
      .withResponse();

    const reply = completion.choices[0]?.message?.content ?? "Ei vastausta.";

    // Extract rate-limit info from headers
    const rateLimit = {
      remainingTokens:   rawResponse.headers.get("x-ratelimit-remaining-tokens"),
      limitTokens:       rawResponse.headers.get("x-ratelimit-limit-tokens"),
      remainingRequests: rawResponse.headers.get("x-ratelimit-remaining-requests"),
      limitRequests:     rawResponse.headers.get("x-ratelimit-limit-requests"),
      resetTokens:       rawResponse.headers.get("x-ratelimit-reset-tokens"),
      usedTokens:        completion.usage?.total_tokens ?? null,
    };

    return NextResponse.json({ reply, rateLimit });
  } catch (err) {
    console.error("Chat API error:", err);
    return NextResponse.json({ error: "Virhe vastauksessa. Yritä uudelleen." }, { status: 500 });
  }
}
