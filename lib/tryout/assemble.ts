import { SKD_COMPOSITION, type BankQuestion, type TryoutPackage } from "./taxonomy";

const CATS = ["TWK", "TIU", "TKP"] as const;

/**
 * Rakit isi paket SKD 30 TWK + 35 TIU + 45 TKP dari soal tayang. Soal yang paling jarang dipakai paket lain didahulukan,
 * lalu subtopik disebar merata. Soal latihan publik tidak ikut, karena kuncinya sudah terbuka. Hasilnya tetap untuk data yang sama, jadi pratinjau di admin sama dengan yang dibuat server.
 */
export function assembleSkd(questions: BankQuestion[], packages: TryoutPackage[], locked: string[] = []) {
  const usage = new Map<string, number>();
  for (const id of [...packages.flatMap((p) => p.questionIds), ...locked]) usage.set(id, (usage.get(id) ?? 0) + 1);
  const used = (q: BankQuestion) => usage.get(q.id) ?? 0;

  const picks = CATS.map((category) => {
    const need = SKD_COMPOSITION[category].count;
    const pool = questions.filter((q) => q.category === category && q.status === "PUBLISHED" && !q.practice);
    const bySub = new Map<string, BankQuestion[]>();
    for (const q of pool) bySub.set(q.subTopic, [...(bySub.get(q.subTopic) ?? []), q]);
    const subs = [...bySub.values()].map((list) => ({ list: list.sort((a, b) => used(a) - used(b) || a.id.localeCompare(b.id)), taken: 0 }));

    const chosen: BankQuestion[] = [];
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

  const questionIds = picks.flatMap((p) => p.ids);
  return { picks, questionIds, reused: questionIds.filter((id) => (usage.get(id) ?? 0) > 0).length };
}
