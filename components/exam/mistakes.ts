import type { BankQuestion } from "@/lib/tryout/taxonomy";

export type MistakeItem = {
  question: BankQuestion;
  lastSelected: string | null;
  savedAt: string;
};

const MISTAKE_KEY_PREFIX = "formasi_mistake_book_v1";

function mistakeKey(scope: string) {
  return `${MISTAKE_KEY_PREFIX}:${scope || "guest"}`;
}

/** `mastered`: ID soal yang kini dijawab benar, dibuang dari salinan perangkat. Soal tambahan sendiri tetap ada di akun. */
export function saveMistakesToLocal(items: MistakeItem[], scope: string, mastered: string[] = []) {
  try {
    const key = mistakeKey(scope);
    const raw = localStorage.getItem(key);
    const existing: MistakeItem[] = raw ? JSON.parse(raw) : [];
    const map = new Map(existing.map((m) => [m.question.id, m]));
    for (const id of mastered) map.delete(id);
    for (const item of items) map.set(item.question.id, item);
    localStorage.setItem(key, JSON.stringify([...map.values()]));
  } catch {
    /* abaikan */
  }
}

/** Simpan pilihan peserta (buang atau tambahkan) ke akun. Gagal tidak mengganggu: salinan browser tetap ada. */
export function markMistake(id: string, hidden: boolean) {
  void fetch("/api/mistakes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, hidden }),
    keepalive: true,
  }).catch(() => {});
}
