import { twinKey } from "../lib/admin/similar";
import type { BankQuestion, TryoutPackage } from "../lib/tryout/taxonomy";

export type BankNote = { rule: string; count: number; examples: string[] };

const plain = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
const text = (q: BankQuestion) => [q.stem, ...q.options.map((o) => o.text), q.explanation, q.quickTip, q.reference].join("\n");

/** Dasar hukum yang sudah diganti. Aman bila penggantinya ikut disebut. */
const REPLACED: { old: RegExp; by: RegExp; label: string }[] = [
  { old: /\b8 Tahun 1981\b|\b8\/1981\b/, by: /\b20 Tahun 2025\b|\b20\/2025\b/, label: "KUHAP lama, diganti UU 20/2025" },
  { old: /\b12 Tahun 2021\b|\b12\/2021\b/, by: /\b46 Tahun 2025\b|\b46\/2025\b/, label: "Perpres 12/2021, diubah Perpres 46/2025" },
  { old: /\b34 Tahun 2004\b|\b34\/2004\b/, by: /\b3 Tahun 2025\b|\b3\/2025\b/, label: "UU 34/2004, diubah UU 3/2025" },
  { old: /\bUU (Nomor|No\.?) 5 Tahun 2014\b|\bUU 5\/2014\b/, by: /\b20 Tahun 2023\b|\b20\/2023\b/, label: "UU ASN lama, diganti UU 20/2023" },
];

/** Peluang acaknya 20%. Di atas ini peserta bisa menebak kunci dari panjangnya saja. */
const LONGEST_LIMIT = 0.4;
const longestIsKey = (q: BankQuestion) => {
  const key = q.options.find((o) => o.score === 5);
  return Boolean(key) && q.options.every((o) => o === key || o.text.length < key!.text.length);
};

/** Mutu isi yang perlu dibereskan penulis soal. Belum menggagalkan validasi; naikkan jadi error setelah banknya bersih. */
export function bankNotes(questions: BankQuestion[], packages: TryoutPackage[]): BankNote[] {
  const found = new Map<string, string[]>();
  const note = (rule: string, example: string) => found.set(rule, [...(found.get(rule) ?? []), example]);
  const groups = (key: (q: BankQuestion) => string | null) => {
    const map = new Map<string, BankQuestion[]>();
    for (const q of questions) {
      const k = key(q);
      if (k) map.set(k, [...(map.get(k) ?? []), q]);
    }
    return [...map.values()].filter((g) => g.length > 1);
  };
  const ids = (group: BankQuestion[]) => group.map((q) => q.id).join(", ");

  // Opsi dan pembahasannya sama persis, yang berbeda hanya latar di soalnya
  const reskinned = groups((q) => q.imageUrl || q.options.some((o) => o.imageUrl) ? null
    : JSON.stringify([q.category, q.options.map((o) => plain(o.text)).sort(), plain(q.explanation)]));
  for (const g of reskinned) if (new Set(g.map((q) => plain(q.stem))).size > 1) note("Kembar yang hanya berganti latar", ids(g));
  for (const g of groups(twinKey)) if (new Set(g.map((q) => q.difficulty)).size > 1) {
    note("Soal sama, label kesulitan berbeda", g.map((q) => `${q.id} ${q.difficulty}`).join(", "));
  }
  for (const q of questions) {
    if (/\$[^$]*\\\\[a-zA-Z][^$]*\$/.test(text(q))) note("Garis miring ganda di rumus", q.id);
    for (const r of REPLACED) if (r.old.test(text(q)) && !r.by.test(text(q))) note("Dasar hukum yang sudah diganti", `${q.id} (${r.label})`);
  }

  const byId = new Map(questions.map((q) => [q.id, q]));
  for (const p of packages) {
    for (const category of ["TWK", "TKP", "SKB"] as const) {
      const list = p.questionIds.flatMap((id) => byId.get(id) ?? []).filter((q) => q.category === category);
      const share = list.filter(longestIsKey).length / (list.length || 1);
      if (list.length >= 10 && share > LONGEST_LIMIT) note("Kunci terlalu sering jadi opsi terpanjang", `${p.slug} ${category} ${Math.round(share * 100)}%`);
    }
  }
  return [...found].map(([rule, examples]) => ({ rule, count: examples.length, examples }));
}
