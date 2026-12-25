import type { BankQuestion, QuestionCategory, QuestionOptionItem } from "./taxonomy";
import { unevenRows } from "./table";

export type QuestionField = "stem" | "options" | "explanation";
export type QuestionIssue = { field: QuestionField; message: string; level: "error" | "warning" };

type Checkable = Pick<BankQuestion, "category" | "stem" | "options" | "explanation"> & { quickTip?: string | null };

/** Jumlah tanda $ yang ganjil berarti ada rumus yang tidak ditutup, sehingga tampil mentah ke peserta. */
function hasUnclosedMath(text: string): boolean {
  return (text.replace(/\\\$/g, "").match(/\$/g)?.length ?? 0) % 2 === 1;
}

/**
 * Aturan soal yang dipakai editor, impor, dan API. `error` menolak penyimpanan karena merusak penilaian;
 * `warning` hanya mengingatkan.
 */
export function checkQuestion(q: Checkable): QuestionIssue[] {
  const out: QuestionIssue[] = [];
  const error = (field: QuestionField, message: string) => out.push({ field, message, level: "error" });
  const warning = (field: QuestionField, message: string) => out.push({ field, message, level: "warning" });

  if (q.stem.trim().length < 5) error("stem", "Teks soal belum diisi.");
  else if (hasUnclosedMath(q.stem)) warning("stem", "Ada tanda $ yang belum ditutup di teks soal.");

  const empty = q.options.filter((o) => !o.text.trim() && !o.imageUrl?.trim()).map((o) => o.key);
  if (empty.length) error("options", `Opsi ${empty.join(", ")} belum diisi (teks atau gambar).`);
  const texts = q.options.map((o) => o.text.trim()).filter(Boolean);
  if (texts.length > 0 && new Set(texts).size !== texts.length) warning("options", "Ada dua opsi dengan teks yang sama.");
  const imgs = q.options.map((o) => o.imageUrl?.trim()).filter(Boolean);
  if (imgs.length > 0 && new Set(imgs).size !== imgs.length) warning("options", "Ada dua opsi dengan gambar yang sama.");
  const unclosed = q.options.filter((o) => hasUnclosedMath(o.text)).map((o) => o.key);
  if (unclosed.length) warning("options", `Ada tanda $ yang belum ditutup di opsi ${unclosed.join(", ")}.`);

  const scores = q.options.map((o) => o.score).sort((a, b) => a - b).join(",");
  if (q.category === "TKP") {
    if (scores !== "1,2,3,4,5") error("options", "Poin TKP harus 1, 2, 3, 4, dan 5, masing-masing satu kali.");
    const noReason = q.options.filter((o) => !o.rationale?.trim()).map((o) => o.key);
    if (noReason.length) warning("options", `Alasan poin opsi ${noReason.join(", ")} belum diisi.`);
  } else if (scores !== "0,0,0,0,5") {
    error("options", "Harus ada tepat satu kunci jawaban (5 poin), opsi lain 0.");
  }

  if (unevenRows(q.stem)) warning("stem", "Jumlah kolom tabel tidak sama di semua baris.");
  if (unevenRows(q.explanation)) warning("explanation", "Jumlah kolom tabel tidak sama di semua baris.");

  if (q.explanation.trim().length < 5) error("explanation", "Pembahasan belum diisi.");
  else if (hasUnclosedMath(q.explanation)) warning("explanation", "Ada tanda $ yang belum ditutup di pembahasan.");

  return out;
}

export function firstError(q: Checkable): string | null {
  return checkQuestion(q).find((i) => i.level === "error")?.message ?? null;
}

/** Sesuaikan poin saat kategori berganti: opsi terbaik tetap terbaik. */
export function convertScores(options: QuestionOptionItem[], to: QuestionCategory): QuestionOptionItem[] {
  const ranked = [...options].sort((a, b) => b.score - a.score).map((o) => o.key);
  return options.map((o) => {
    const rank = ranked.indexOf(o.key);
    return { ...o, score: to === "TKP" ? 5 - rank : rank === 0 ? 5 : 0 };
  });
}

/** Beri opsi `key` poin tertentu. Pada TKP, opsi yang sebelumnya memegang poin itu bertukar. */
export function assignScore(
  options: QuestionOptionItem[],
  key: QuestionOptionItem["key"],
  score: number,
  category: QuestionCategory,
): QuestionOptionItem[] {
  if (category !== "TKP") return options.map((o) => ({ ...o, score: o.key === key ? 5 : 0 }));
  const previous = options.find((o) => o.key === key)?.score ?? score;
  return options.map((o) => (o.key === key ? { ...o, score } : o.score === score ? { ...o, score: previous } : o));
}
