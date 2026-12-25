import type { BankQuestion, Difficulty } from "@/lib/tryout/taxonomy";
import { EMPTY_FILTER, type QuestionFilter } from "./question-filter";
import { pageInfo, PAGE_SIZE } from "./page";
import { duplicateCount } from "./similar";

export function filterQuestions(questions: BankQuestion[], f: QuestionFilter): BankQuestion[] {
  const s = f.search.trim().toLowerCase();
  return questions.filter(
    (q) =>
      (f.category === "ALL" || q.category === f.category) &&
      (!f.subTopic || q.subTopic === f.subTopic) &&
      (!f.difficulty || q.difficulty === f.difficulty) &&
      (!f.status || q.status === f.status) &&
      (!f.practice || (f.practice === "YES") === Boolean(q.practice)) &&
      (!s || q.stem.toLowerCase().includes(s) || q.subTopic.toLowerCase().includes(s) || q.id.toLowerCase().includes(s)),
  );
}

export function questionPage(questions: BankQuestion[], params: URLSearchParams) {
  const filter = { ...EMPTY_FILTER };
  for (const key of ["category", "difficulty", "practice", "status", "subTopic", "search"] as const) {
    if (params.has(key)) Object.assign(filter, { [key]: params.get(key) });
  }
  const filtered = filterQuestions(questions, filter);
  const info = pageInfo(filtered.length, Number(params.get("page")));
  const byCat: Record<string, number> = {};
  for (const q of questions) byCat[q.category] = (byCat[q.category] ?? 0) + 1;
  const levels: Record<string, Record<Difficulty, number>> = {};
  for (const q of questions) (levels[q.category] ??= { EASY: 0, MEDIUM: 0, HOTS: 0 })[q.difficulty] += 1;
  const counts = {
    levels, duplicates: duplicateCount(questions.filter(q => q.status !== "ARCHIVED")),
    byCat, all: questions.length, published: questions.filter(q => q.status === "PUBLISHED").length,
    draft: questions.filter(q => q.status === "DRAFT").length, review: questions.filter(q => q.status === "REVIEW").length,
    practice: questions.filter(q => q.practice).length,
  };
  const id = params.get("id");
  const list = id && !filtered.some(q => q.id === id) ? questions : filtered;
  const i = list.findIndex(q => q.id === id);
  const siblings = i < 0 ? null : { prev: list[i - 1]?.id, next: list[i + 1]?.id, position: `${i + 1} dari ${list.length}` };
  const rows = id ? list.filter(q => q.id === id) : filtered.slice(info.offset, info.offset + PAGE_SIZE);
  return { ...info, counts, siblings, rows };
}
