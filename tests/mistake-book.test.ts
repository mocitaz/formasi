import { describe, expect, it } from "vitest";
import { buildMistakes } from "@/lib/tryout/mistake-book";
import type { BankQuestion } from "@/lib/tryout/taxonomy";

const q = (id: string) => ({ id }) as BankQuestion;
const exam = (submittedAt: string, scores: Record<string, number>) => ({
  submittedAt,
  questions: ["a", "b", "c"].map(q),
  answers: Object.fromEntries(Object.entries(scores).map(([id, score]) => [id, { selected: "A", score }])),
});
const ids = (list: { question: BankQuestion }[]) => list.map((m) => m.question.id);

describe("Buku Salah dari hasil ujian", () => {
  const first = exam("2026-12-01T00:00:00.000Z", { a: 5, b: 0 });

  it("memuat jawaban yang tidak penuh, termasuk soal kosong", () => {
    expect(ids(buildMistakes([first], []))).toEqual(["b", "c"]);
  });
  it("menghormati soal yang dibuang dan yang ditambahkan sendiri", () => {
    const marks = [
      { questionId: "b", hidden: true, updatedAt: "2026-12-02T00:00:00.000Z" },
      { questionId: "a", hidden: false, updatedAt: "2026-12-02T00:00:00.000Z" },
    ];
    expect(ids(buildMistakes([first], marks))).toEqual(["a", "c"]);
  });
  it("memunculkan lagi soal yang dibuang bila salah lagi di ujian berikutnya", () => {
    const marks = [{ questionId: "b", hidden: true, updatedAt: "2026-12-02T00:00:00.000Z" }];
    const later = exam("2026-12-03T00:00:00.000Z", { a: 5, b: 0, c: 5 });
    expect(ids(buildMistakes([first, later], marks))).toEqual(["b"]);
  });
  it("mengeluarkan soal yang terakhir dijawab benar, dan memasukkannya lagi bila kembali salah", () => {
    const second = exam("2026-12-03T00:00:00.000Z", { a: 5, b: 5, c: 5 });
    const third = exam("2026-12-04T00:00:00.000Z", { a: 0, b: 5, c: 5 });
    expect(ids(buildMistakes([first, second], []))).toEqual([]);
    expect(ids(buildMistakes([first, second, third], []))).toEqual(["a"]);
    expect(ids(buildMistakes([first, second], [{ questionId: "b", hidden: false, updatedAt: "2026-12-02T00:00:00.000Z" }]))).toEqual(["b"]);
  });
});
