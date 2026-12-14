import type { AttemptRecord } from "./runtime";
import type { BankQuestion } from "./taxonomy";

/** Di bawah jumlah ini persentase terlalu goyah untuk dijadikan kesimpulan. */
export const MIN_SAMPLE = 10;

export type ItemVerdict = "KEY_SUSPECT" | "TOO_HARD" | "TOO_EASY" | "WEAK";
export type ItemStat = {
  questionId: string;
  sample: number;
  /** Persen peserta yang memilih opsi bernilai 5. */
  correctPct: number;
  /** Selisih persen benar antara 27% peserta skor tertinggi dan 27% terendah. Null bila sampel belum cukup. */
  discrimination: number | null;
  choices: { key: string; pct: number; best: boolean }[];
  emptyPct: number;
  verdicts: ItemVerdict[];
};
export type ItemAnalysis = { items: ItemStat[]; attempts: number };

const pct = (n: number, of: number) => (of ? Math.round((n / of) * 100) : 0);

/**
 * Hanya sesi Ujian yang dihitung, karena Mode Belajar memperlihatkan kunci. Jawaban dinilai dengan kunci yang berlaku
 * sekarang, jadi hasilnya ikut berubah setelah kunci diperbaiki.
 */
export function analyzeItems(questions: BankQuestion[], attempts: Pick<AttemptRecord, "mode" | "scoreTotal" | "answers">[]): ItemAnalysis {
  const exams = attempts.filter((a) => a.mode === "EXAM" && Object.keys(a.answers).length > 0);
  const byQuestion = new Map<string, { selected: string | null; total: number }[]>();
  for (const a of exams) {
    // Skor paket berbeda ukuran disetarakan per soal
    const total = a.scoreTotal / Object.keys(a.answers).length;
    for (const [id, ans] of Object.entries(a.answers)) {
      const list = byQuestion.get(id);
      if (list) list.push({ selected: ans.selected, total });
      else byQuestion.set(id, [{ selected: ans.selected, total }]);
    }
  }

  const items: ItemStat[] = [];
  for (const q of questions) {
    const rows = byQuestion.get(q.id);
    if (!rows) continue;
    const best = q.options.find((o) => o.score === 5)?.key;
    const share = (list: typeof rows, key: string | null) => pct(list.filter((r) => r.selected === key).length, list.length);
    const sorted = [...rows].sort((a, b) => b.total - a.total);
    const n = Math.max(1, Math.round(rows.length * 0.27));
    const top = sorted.slice(0, n);
    const bottom = sorted.slice(-n);
    const enough = rows.length >= MIN_SAMPLE;
    const correctPct = best ? share(rows, best) : 0;
    const discrimination = enough && best ? share(top, best) - share(bottom, best) : null;
    const choices = q.options.map((o) => ({ key: o.key, pct: share(rows, o.key), best: o.key === best }));

    const verdicts: ItemVerdict[] = [];
    if (enough) {
      const rival = choices.filter((c) => !c.best).sort((a, b) => b.pct - a.pct)[0];
      // Peserta terbaik pun lebih memilih opsi lain: tanda paling kuat bahwa kuncinya keliru
      if (rival && rival.pct > correctPct && share(top, rival.key) > share(top, best ?? "")) verdicts.push("KEY_SUSPECT");
      if (correctPct < 10) verdicts.push("TOO_HARD");
      if (correctPct > 95) verdicts.push("TOO_EASY");
      if (verdicts.length === 0 && discrimination !== null && discrimination < 0) verdicts.push("WEAK");
    }
    items.push({ questionId: q.id, sample: rows.length, correctPct, discrimination, choices, emptyPct: share(rows, null), verdicts });
  }
  return { items, attempts: exams.length };
}
