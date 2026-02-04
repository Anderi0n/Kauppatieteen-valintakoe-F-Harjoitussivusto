export const EXAM_MONTH = 5; // June (0-indexed)
export const EXAM_DAY = 3;

/**
 * Returns the next upcoming exam date (June 3, local midnight).
 * Stays on June 3 for the entire exam day (daysLeft = 0), then
 * automatically rolls over to June 3 of the following year on June 4.
 */
export function getNextExamDate(now: Date = new Date()): Date {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const thisYearExam = new Date(now.getFullYear(), EXAM_MONTH, EXAM_DAY);
  if (today.getTime() > thisYearExam.getTime()) {
    return new Date(now.getFullYear() + 1, EXAM_MONTH, EXAM_DAY);
  }
  return thisYearExam;
}

/**
 * Whole calendar days remaining until the next upcoming exam date.
 * Always >= 0 (0 on exam day, then restarts to ~365 the day after).
 */
export function getDaysUntilExam(now: Date = new Date()): number {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const nextExam = getNextExamDate(now);
  return Math.max(0, Math.round((nextExam.getTime() - today.getTime()) / 86_400_000));
}

/** Formats a Date as Finnish D.M.YYYY (e.g. "3.6.2027"). */
export function formatFinnishDate(date: Date): string {
  return `${date.getDate()}.${date.getMonth() + 1}.${date.getFullYear()}`;
}

/** Formats a Date as YYYY-MM-DD in local time. */
export function formatIsoLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export const EXAM_DATE = getNextExamDate();

export const TOPIC_LABELS: Record<string, string> = {
  prosenttilasku: "Prosenttilasku",
  talousmatematiikka: "Talousmatematiikka",
  tilastot: "Tilastot",
  todennakoisyys: "Todennäköisyys",
  kombinatoriikka: "Kombinatoriikka",
  mikrotalous: "Mikrotalous",
  makrotalous: "Makrotalous",
  ulkomaankauppa: "Ulkomaankauppa",
  verotus: "Verotus",
  rahoitus: "Rahoitus",
  sijoittaminen: "Sijoittaminen",
  valuutta: "Valuutta",
  kestava_kehitys: "Kestävä kehitys",
  logiikka: "Logiikka",
  yritysmuodot: "Yritysmuodot",
  markkinointi: "Markkinointi",
  kirjanpito: "Kirjanpito",
  tyomarkkinat: "Työmarkkinat",
};

export const DIFFICULTY_LABELS: Record<string, string> = {
  easy: "Helppo",
  medium: "Keskitaso",
  hard: "Vaikea",
};

export const DIFFICULTY_COLORS: Record<string, string> = {
  easy: "text-green-400",
  medium: "text-yellow-400",
  hard: "text-red-400",
};

export const TOPIC_COLORS: Record<string, string> = {
  prosenttilasku: "#d4a853",
  talousmatematiikka: "#e8c87a",
  tilastot: "#5b8fcc",
  todennakoisyys: "#4a9f6a",
  kombinatoriikka: "#9a6aaf",
  mikrotalous: "#cc5b5b",
  makrotalous: "#cc8b5b",
  ulkomaankauppa: "#5bccb8",
  verotus: "#cc5b8b",
  rahoitus: "#8bcc5b",
  sijoittaminen: "#5b8bcc",
  valuutta: "#cc5bcc",
  kestava_kehitys: "#5bcc5b",
  logiikka: "#cccc5b",
  yritysmuodot: "#af8b5b",
  markkinointi: "#5bafcc",
  kirjanpito: "#cc9a5b",
  tyomarkkinat: "#7a9a6a",
};

export const SCORING = { correct: 1, wrong: -0.5, blank: 0 };
