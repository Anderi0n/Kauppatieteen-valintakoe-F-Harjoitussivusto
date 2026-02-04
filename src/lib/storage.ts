import type { AppState, Question, QuizAttempt } from "./types";

const STORAGE_KEY = "aalto-prep-v1";

const defaultState: AppState = {
  attempts: [],
  topicProgress: {},
  questionStats: {},
  studiedFormulas: [],
  studiedTraps: [],
  studiedTopics: [],
  dailyLog: {},
};

export function loadState(): AppState {
  if (typeof window === "undefined") return defaultState;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw);
    return { ...defaultState, ...parsed, questionStats: parsed.questionStats ?? {} };
  } catch {
    return defaultState;
  }
}

export function saveState(state: AppState): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function toggleStudied(collection: keyof Pick<AppState, "studiedFormulas" | "studiedTraps" | "studiedTopics">, id: string): AppState {
  const state = loadState();
  const current = new Set(state[collection]);
  if (current.has(id)) {
    current.delete(id);
  } else {
    current.add(id);
  }
  state[collection] = Array.from(current);
  saveState(state);
  return state;
}

export function saveAttempt(attempt: QuizAttempt, questions: Question[] = []): void {
  const state = loadState();
  state.attempts = [attempt, ...state.attempts].slice(0, 100);

  // Build lookup maps from the provided questions list
  const correctById = new Map(questions.map((q) => [q.id, q.correctIndex]));
  const topicById   = new Map(questions.map((q) => [q.id, q.topic]));

  // Daily log
  const day = attempt.date.slice(0, 10);
  if (!state.dailyLog[day]) state.dailyLog[day] = { questions: 0, score: 0 };
  state.dailyLog[day].questions += attempt.totalQuestions;
  state.dailyLog[day].score += attempt.score;

  Object.entries(attempt.answers).forEach(([questionId, chosen]) => {
    const correctIndex = correctById.get(questionId);
    const qTopic       = topicById.get(questionId);
    if (correctIndex === undefined) return;

    // ── per-topic progress (tracked per actual question topic, not attempt filter) ──
    if (qTopic) {
      if (!state.topicProgress[qTopic]) {
        state.topicProgress[qTopic] = { attempted: 0, correct: 0, lastAttempted: "" };
      }
      const tp = state.topicProgress[qTopic];
      tp.attempted += 1;
      if (chosen === correctIndex) tp.correct += 1;
      tp.lastAttempted = attempt.date;
    }

    // ── per-question spaced-repetition stats ──
    const stat = state.questionStats[questionId] ?? {
      attempted: 0,
      correct: 0,
      wrong: 0,
      blank: 0,
      streak: 0,
      lastSeen: "",
      due: "",
    };
    stat.attempted += 1;
    stat.lastSeen = attempt.date;
    if (chosen === null) {
      stat.blank += 1;
      stat.streak = 0;
      stat.due = nextDueDate(0);
    } else if (chosen === correctIndex) {
      stat.correct += 1;
      stat.streak += 1;
      stat.due = nextDueDate(Math.min(stat.streak, 5));
    } else {
      stat.wrong += 1;
      stat.streak = 0;
      stat.due = nextDueDate(0);
    }
    state.questionStats[questionId] = stat;
  });

  saveState(state);
}

function nextDueDate(streak: number): string {
  const days = streak === 0 ? 0 : [1, 2, 4, 7, 14][streak - 1] ?? 21;
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

export function markFormulaStudied(id: string): void {
  const state = loadState();
  if (!state.studiedFormulas.includes(id)) {
    state.studiedFormulas.push(id);
    saveState(state);
  }
}

export function toggleFormulaStudied(id: string): AppState {
  return toggleStudied("studiedFormulas", id);
}

export function markTrapStudied(id: string): void {
  const state = loadState();
  if (!state.studiedTraps.includes(id)) {
    state.studiedTraps.push(id);
    saveState(state);
  }
}

export function toggleTrapStudied(id: string): AppState {
  return toggleStudied("studiedTraps", id);
}

export function toggleTopicStudied(id: string): AppState {
  return toggleStudied("studiedTopics", id);
}

export function clearAllData(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
}

// ── Simulaatio seen-question tracker ──
const SIM_HIST_KEY = "aalto-simhistory-v1";

export function getSimSeenIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(SIM_HIST_KEY);
    if (!raw) return new Set();
    return new Set(JSON.parse(raw) as string[]);
  } catch { return new Set(); }
}

export function addSimSeenIds(ids: string[]): void {
  if (typeof window === "undefined") return;
  const seen = getSimSeenIds();
  ids.forEach((id) => seen.add(id));
  // Keep last 2000 to avoid unbounded growth
  const arr = Array.from(seen);
  localStorage.setItem(SIM_HIST_KEY, JSON.stringify(arr.slice(-2000)));
}

export function clearSimHistory(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(SIM_HIST_KEY);
}

export function getWeakTopics(state: AppState): string[] {
  return Object.entries(state.topicProgress)
    .filter(([, v]) => v.attempted > 0)
    .map(([topic, v]) => ({ topic, rate: v.correct / v.attempted }))
    .sort((a, b) => a.rate - b.rate)
    .slice(0, 5)
    .map((x) => x.topic);
}
