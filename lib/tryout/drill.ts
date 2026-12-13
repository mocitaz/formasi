import type { LocalBankStore } from "./bank";
import type { BankQuestion } from "./taxonomy";

export const DRILL_SIZE = 10;

/**
 * Soal latihan publik. Soal yang dipakai paket tryout mana pun (gratis maupun premium) dikeluarkan, karena
 * latihan mengirim kunci dan pembahasannya ke siapa saja.
 */
export function drillPool(bank: Pick<LocalBankStore, "questions" | "packages">): BankQuestion[] {
  const reserved = new Set(bank.packages.flatMap((p) => p.questionIds));
  return bank.questions.filter((q) => q.status === "PUBLISHED" && q.category !== "SKB" && !reserved.has(q.id));
}

export function pickDrillQuestions(
  bank: Pick<LocalBankStore, "questions" | "packages">,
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
