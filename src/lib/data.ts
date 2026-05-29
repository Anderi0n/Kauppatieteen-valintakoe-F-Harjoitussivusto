import formulasJson from "../../public/data/formulas.json";
import materialsJson from "../../public/data/materials.json";
import topicsJson from "../../public/data/topics.json";
import trapsJson from "../../public/data/traps.json";
import type { FormulasData, MaterialsData, QuestionsData, TopicsData, TrapsData } from "./types";

// Small files bundled at build time
export const materialsData = materialsJson as MaterialsData;
export const formulasData = formulasJson as FormulasData;
export const topicsData = topicsJson as TopicsData;
export const trapsData = trapsJson as TrapsData;

let _questionsCache: QuestionsData | null = null;

export async function loadQuestionsData(): Promise<QuestionsData> {
  if (_questionsCache) return _questionsCache;
  let res = await fetch("/data/questions.json");
  if (!res.ok) {
    res = await fetch("/data/questions.sample.json");
  }
  if (!res.ok) throw new Error(`Failed to load questions: ${res.status}`);
  _questionsCache = await res.json();
  return _questionsCache!;
}
