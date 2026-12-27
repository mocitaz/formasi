import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

/** Cari soal yang teksnya sama atau hampir sama, supaya bank tidak berisi duplikat. */
type Item = { id: string; category: string; stem: string };
export type SimilarPair = { a: Item; b: Item; score: number };

const words = (stem: string) => new Set(stem.toLowerCase().replace(/[^a-z0-9\u00c0-\u024f]+/g, " ").split(" ").filter(Boolean));

const hasPicture = (q: Partial<Twin>) => Boolean(q.imageUrl || q.options?.some((o) => o.imageUrl));

export function similarQuestions(questions: (Item & Partial<Twin>)[], threshold = 0.85, limit = 100): SimilarPair[] {
  const rows = questions.map((q) => ({ id: q.id, category: q.category, stem: q.stem, words: words(q.stem),
    // Kalimat soal gambar sering sama, jadi yang menentukan adalah gambarnya
    picture: hasPicture(q) ? twinKey(q) : null }));
  const frequency = new Map<string, number>();
  for (const r of rows) for (const w of r.words) frequency.set(w, (frequency.get(w) ?? 0) + 1);

  // Hanya bandingkan soal yang berbagi kata langka, supaya ribuan soal tidak dibandingkan satu per satu
  const buckets = new Map<string, number[]>();
  rows.forEach((r, i) => {
    const rare = [...r.words].sort((x, y) => frequency.get(x)! - frequency.get(y)! || x.localeCompare(y)).slice(0, 5);
    for (const w of rare) {
      const key = `${r.category}:${w}`;
      const bucket = buckets.get(key);
      if (bucket) bucket.push(i);
      else buckets.set(key, [i]);
    }
  });

  const seen = new Set<string>();
  const pairs: SimilarPair[] = [];
  for (const bucket of buckets.values()) {
    if (bucket.length > 200) continue;
    for (let i = 0; i < bucket.length; i++) {
      for (let j = i + 1; j < bucket.length; j++) {
        const a = rows[bucket[i]];
        const b = rows[bucket[j]];
        const key = `${a.id}|${b.id}`;
        if (seen.has(key)) continue;
        seen.add(key);
        let shared = 0;
        for (const w of a.words) if (b.words.has(w)) shared++;
        const score = shared / (a.words.size + b.words.size - shared || 1);
        if (score < threshold || a.picture !== b.picture) continue;
        const item = ({ id, category, stem }: typeof a) => ({ id, category, stem: stem.slice(0, 200) });
        pairs.push({ a: item(a), b: item(b), score: Math.round(score * 100) });
      }
    }
  }
  return pairs.sort((x, y) => y.score - x.score).slice(0, limit);
}

type Twin = { category: string; stem: string; imageUrl?: string | null; options?: { text: string; imageUrl?: string | null; score?: number }[] };

const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

// Gambar yang isinya sama sering tersimpan dengan nama berbeda, jadi yang dibandingkan isi berkasnya
const prints = new Map<string, string>();
function imagePrint(url?: string | null): string {
  if (!url) return "";
  const known = prints.get(url);
  if (known) return known;
  let print = url;
  if (/^\/images\/soal\/[\w/-]+\.svg$/.test(url)) {
    try {
      print = createHash("md5").update(readFileSync(path.join(process.cwd(), "public", url), "utf8").replace(/\s+/g, " ")).digest("hex");
    } catch {
      // Berkas tidak ada: alamatnya sendiri yang dibandingkan
    }
  }
  prints.set(url, print);
  return print;
}

/**
 * Kunci soal kembar. Urutan opsi diabaikan. Di luar TIU, soal dengan kelima opsi yang sama tetap kembar walau nama
 * instansi di ceritanya diganti, kecuali opsinya terlalu pendek untuk jadi penanda (misalnya hanya angka kalimat).
 * Skor tiap opsi ikut dibandingkan, karena pilihan yang sama dengan jawaban berbeda berarti pertanyaannya berbeda.
 */
export const twinKey = (q: Twin) => {
  const options = (q.options ?? []).map((o) => `${o.text.trim()}~${imagePrint(o.imageUrl)}~${o.score ?? ""}`).sort().join("|");
  const byOptions = q.category !== "TIU" && options.length > 80;
  return `${q.category}|${byOptions ? "" : plain(q.stem ?? "")}|${byOptions ? "" : imagePrint(q.imageUrl)}|${options}`;
};

export const duplicateCount = (questions: Twin[]) => questions.length - new Set(questions.map(twinKey)).size;

type Bank<T> = { questions: T[]; packages: { questionIds: string[] }[]; lockedQuestionIds?: string[] };

/**
 * Soal yang diperiksa kembarnya. Arsip dan soal lama yang sudah diganti (terkunci dan tidak dipakai paket) dilewati:
 * soal itu hanya disimpan untuk riwayat peserta dan tidak pernah tampil lagi.
 */
export function activeQuestions<T extends { id: string; status?: string }>({ questions, packages, lockedQuestionIds = [] }: Bank<T>): T[] {
  const used = new Set(packages.flatMap((p) => p.questionIds));
  const locked = new Set(lockedQuestionIds);
  return questions.filter((q) => q.status !== "ARCHIVED" && (used.has(q.id) || !locked.has(q.id)));
}
