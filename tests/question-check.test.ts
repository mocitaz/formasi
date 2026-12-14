import { describe, expect, it } from "vitest";
import tkp from "@/data/bank-soal/tkp-1.json";
import twk from "@/data/bank-soal/twk.json";
import { assignScore, checkQuestion, convertScores, firstError } from "@/lib/tryout/question-check";
import type { BankQuestion } from "@/lib/tryout/taxonomy";

const twkQ = (twk as BankQuestion[])[0];
const tkpQ = (tkp as BankQuestion[])[0];
const scores = (q: { options: { score: number }[] }) => q.options.map((o) => o.score);

describe("aturan soal", () => {
  it("meloloskan seluruh soal bawaan", () => {
    for (const q of [...twk, ...tkp] as BankQuestion[]) expect(checkQuestion(q), q.id).toEqual([]);
  });
  it("menolak dua kunci, tanpa kunci, dan poin TKP ganda", () => {
    expect(firstError({ ...twkQ, options: twkQ.options.map((o) => ({ ...o, score: 5 })) })).toMatch(/satu kunci/);
    expect(firstError({ ...twkQ, options: twkQ.options.map((o) => ({ ...o, score: 0 })) })).toMatch(/satu kunci/);
    expect(firstError({ ...tkpQ, options: tkpQ.options.map((o) => ({ ...o, score: 3 })) })).toMatch(/Poin TKP/);
  });
  it("rumus yang belum ditutup hanya peringatan", () => {
    const issues = checkQuestion({ ...twkQ, stem: "Nilai dari $\\frac{1}{2} adalah" });
    expect(issues).toEqual([expect.objectContaining({ field: "stem", level: "warning" })]);
  });
});

describe("poin opsi", () => {
  it("ganti kategori mempertahankan jawaban terbaik", () => {
    const toTkp = convertScores(twkQ.options, "TKP");
    expect([...scores({ options: toTkp })].sort()).toEqual([1, 2, 3, 4, 5]);
    expect(toTkp.find((o) => o.score === 5)?.key).toBe(twkQ.options.find((o) => o.score === 5)?.key);
    expect(convertScores(toTkp, "TWK")).toEqual(twkQ.options);
  });
  it("TKP menukar poin, kategori lain memindahkan kunci", () => {
    const low = tkpQ.options.find((o) => o.score === 1)!;
    const next = assignScore(tkpQ.options, low.key, 5, "TKP");
    expect(next.find((o) => o.key === low.key)?.score).toBe(5);
    expect([...scores({ options: next })].sort()).toEqual([1, 2, 3, 4, 5]);
    expect(scores({ options: assignScore(twkQ.options, "E", 5, "TWK") })).toEqual([0, 0, 0, 0, 5]);
  });
});
