import {
  SKD_COMPOSITION,
  SUBTOPICS_BY_CATEGORY,
  type BankQuestion,
  type Difficulty,
  type QuestionCategory,
  type TryoutPackage,
} from "./taxonomy";

export type PackageQuestion = Pick<BankQuestion, "id" | "category" | "subTopic" | "difficulty" | "status" | "practice" | "stem"> & { twin?: number };

const CATS = ["TWK", "TIU", "TKP"] as const;

const CATEGORY_ORDER: Record<QuestionCategory, number> = {
  TWK: 0,
  TIU: 1,
  TKP: 2,
  SKB: 3,
};

const DIFFICULTY_ORDER: Record<Difficulty, number> = {
  EASY: 0,
  MEDIUM: 1,
  HOTS: 2,
};

export type PackageSortMode = "bkn_progressive" | "bkn_subtopic" | "bkn_difficulty";

function subtopicRank(q: PackageQuestion): number {
  const list = SUBTOPICS_BY_CATEGORY[q.category] ?? [];
  const idx = list.indexOf(q.subTopic);
  return idx >= 0 ? idx : 999;
}

/**
 * Merapikan susunan ID soal dalam sebuah paket agar sesuai standar CAT BKN (TWK → TIU → TKP → SKB),
 * bebas duplikat, dan otomatis membuang soal latihan publik (`practice: true`) agar kunci tidak bocor.
 */
export function sortPackageQuestionIds(
  questionIds: string[],
  byId: Map<string, PackageQuestion>,
  mode: PackageSortMode = "bkn_progressive",
): { questionIds: string[]; removedPractice: number; removedMissing: number } {
  const seen = new Set<string>();
  const valid: PackageQuestion[] = [];
  let removedPractice = 0;
  let removedMissing = 0;

  for (const id of questionIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    const q = byId.get(id);
    if (!q) {
      removedMissing += 1;
      continue;
    }
    if (q.practice === true) {
      removedPractice += 1;
      continue;
    }
    valid.push(q);
  }

  valid.sort((a, b) => {
    const catDiff = (CATEGORY_ORDER[a.category] ?? 9) - (CATEGORY_ORDER[b.category] ?? 9);
    if (catDiff !== 0) return catDiff;

    if (mode === "bkn_difficulty") {
      const dDiff = (DIFFICULTY_ORDER[a.difficulty] ?? 1) - (DIFFICULTY_ORDER[b.difficulty] ?? 1);
      if (dDiff !== 0) return dDiff;
      const sDiff = subtopicRank(a) - subtopicRank(b);
      if (sDiff !== 0) return sDiff;
      return a.id.localeCompare(b.id);
    }

    if (mode === "bkn_subtopic") {
      const sDiff = subtopicRank(a) - subtopicRank(b);
      if (sDiff !== 0) return sDiff;
      return a.id.localeCompare(b.id);
    }

    // Default "bkn_progressive": urut subtopik resmi (Verbal → Numerik → Figural untuk TIU), lalu Mudah → Sedang → HOTS
    const sDiff = subtopicRank(a) - subtopicRank(b);
    if (sDiff !== 0) return sDiff;
    const dDiff = (DIFFICULTY_ORDER[a.difficulty] ?? 1) - (DIFFICULTY_ORDER[b.difficulty] ?? 1);
    if (dDiff !== 0) return dDiff;
    return a.id.localeCompare(b.id);
  });

  return {
    questionIds: valid.map((q) => q.id),
    removedPractice,
    removedMissing,
  };
}

/**
 * Rakit isi paket SKD 30 TWK + 35 TIU + 45 TKP dari soal tayang. Soal yang paling jarang dipakai paket lain didahulukan,
 * lalu subtopik disebar merata. Soal latihan publik tidak ikut, karena kuncinya sudah terbuka. Hasilnya tetap untuk data yang sama, jadi pratinjau di admin sama dengan yang dibuat server.
 */
export function assembleSkd(questions: PackageQuestion[], packages: TryoutPackage[], locked: string[] = []) {
  const usage = new Map<string, number>();
  for (const id of [...packages.flatMap((p) => p.questionIds), ...locked]) usage.set(id, (usage.get(id) ?? 0) + 1);
  const used = (q: PackageQuestion) => usage.get(q.id) ?? 0;

  const picks = CATS.map((category) => {
    const need = SKD_COMPOSITION[category].count;
    const pool = questions.filter((q) => q.category === category && q.status === "PUBLISHED" && !q.practice);
    const bySub = new Map<string, PackageQuestion[]>();
    for (const q of pool) bySub.set(q.subTopic, [...(bySub.get(q.subTopic) ?? []), q]);
    const subs = [...bySub.values()].map((list) => ({ list: list.sort((a, b) => used(a) - used(b) || a.id.localeCompare(b.id)), taken: 0 }));

    const chosen: PackageQuestion[] = [];
    while (chosen.length < need) {
      const next = subs
        .filter((s) => s.taken < s.list.length)
        .sort((a, b) => used(a.list[a.taken]) - used(b.list[b.taken]) || a.taken - b.taken)[0];
      if (!next) break;
      chosen.push(next.list[next.taken]);
      next.taken += 1;
    }
    return { category, need, available: pool.length, unused: pool.filter((q) => used(q) === 0).length, ids: chosen.map((q) => q.id) };
  });

  const byId = new Map(questions.map((q) => [q.id, q]));
  const rawIds = picks.flatMap((p) => p.ids);
  const { questionIds } = sortPackageQuestionIds(rawIds, byId, "bkn_progressive");
  return { picks, questionIds, reused: questionIds.filter((id) => (usage.get(id) ?? 0) > 0).length };
}
