import type { LocalBankStore } from "./bank";
import type { BankQuestion } from "./taxonomy";

export const DRILL_SIZE = 10;

type DrillBank = Pick<LocalBankStore, "questions" | "packages" | "lockedQuestionIds">;

/**
 * Soal latihan publik, yaitu yang sengaja ditandai admin. Latihan mengirim kunci dan pembahasannya ke siapa saja, jadi soal
 * yang dipakai paket mana pun atau bekas paket yang dihapus tetap dikeluarkan walaupun bertanda.
 */
export function drillPool(bank: DrillBank): BankQuestion[] {
  const reserved = new Set([...bank.packages.flatMap((p) => p.questionIds), ...(bank.lockedQuestionIds ?? [])]);
  return bank.questions.filter((q) => q.practice === true && q.status === "PUBLISHED" && q.category !== "SKB" && !reserved.has(q.id));
}

export function pickDrillQuestions(
  bank: DrillBank,
  filter: { kategori?: string; subTopic?: string },
): BankQuestion[] {
  const needle = filter.subTopic?.toLowerCase();
  const pool = drillPool(bank).filter(
    (q) => (!filter.kategori || q.category === filter.kategori) && (!needle || q.subTopic.toLowerCase().includes(needle)),
  );
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, DRILL_SIZE);
}
