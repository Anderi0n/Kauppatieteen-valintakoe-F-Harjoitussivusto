export type Difficulty = "easy" | "medium" | "hard";
export type TopicStatus = "completed" | "partial" | "missing";

export interface QuestionSource {
  book: string;
  chapter?: string;
  example?: string;
  year?: number;
  questionNumber?: string | number;
}

export interface Question {
  id: string;
  topic: string;
  subtopic: string;
  difficulty: Difficulty;
  isTrap: boolean;
  source: QuestionSource;
  context: string | null;
  missingContext?: boolean;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  calculation: string | null;
}

export interface QuestionsData {
  metadata: {
    version: string;
    totalQuestions: number;
    examDate: string;
    scoring: { correct: number; wrong: number; blank: number };
    topics: string[];
  };
  questions: Question[];
}

export interface MaterialQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface MaterialSet {
  id: string;
  title: string;
  topic: string;
  source: string;
  intro: string;
  chart?: {
    type: "line" | "bar" | "scatter";
    title: string;
    xKey: string;
    yKeys: string[];
    data: Record<string, string | number>[];
  };
  table: {
    columns: string[];
    rows: string[][];
  };
  questions: MaterialQuestion[];
}

export interface MaterialsData {
  metadata: {
    version: string;
    totalSets: number;
    totalQuestions: number;
    source: string;
  };
  sets: MaterialSet[];
}

export interface Formula {
  id: string;
  category: string;
  name: string;
  formula: string;
  description: string;
  example: string;
  trap: string;
}

export interface FormulasData {
  metadata: { version: string; totalFormulas: number; categories: string[] };
  formulas: Formula[];
}

export interface Trap {
  id: string;
  category: string;
  title: string;
  description: string;
  example: string;
  avoidTip: string;
}

export interface TrapsData {
  metadata: { version: string; totalTraps: number; categories: string[] };
  traps: Trap[];
}

export interface Topic {
  id: string;
  category: string;
  name: string;
  status: TopicStatus;
  source: string;
  summary: string;
  theory: string[];
  example: {
    prompt: string;
    solution: string;
  };
  howToPractice: string[];
  commonTrap: string;
  keyTerms: string[];
}

export interface TopicsData {
  metadata: {
    version: string;
    totalTopics: number;
    completionPercentage: number;
    examDate: string;
    phases: Array<{ phase: string; name: string; duration: string; status: string }>;
  };
  topics: Topic[];
}

// localStorage data structures
export interface QuizAttempt {
  id: string;
  date: string;
  mode: "normaali" | "ansat" | "heikot" | "simulaatio" | "aineisto" | "kertaus";
  topic: string | null;
  difficulty: Difficulty | null;
  totalQuestions: number;
  correct: number;
  wrong: number;
  blank: number;
  score: number;
  maxScore: number;
  percentage: number;
  answers: Record<string, number | null>; // questionId → chosen index or null
  confidence?: Record<string, "sure" | "maybe" | "guess" | "blank">;
}

export interface TopicProgress {
  [topic: string]: {
    attempted: number;
    correct: number;
    lastAttempted: string;
  };
}

export interface AppState {
  attempts: QuizAttempt[];
  topicProgress: TopicProgress;
  questionStats: Record<string, {
    attempted: number;
    correct: number;
    wrong: number;
    blank: number;
    streak: number;
    lastSeen: string;
    due: string;
  }>;
  studiedFormulas: string[];
  studiedTraps: string[];
  studiedTopics: string[];
  dailyLog: Record<string, { questions: number; score: number }>;
}
