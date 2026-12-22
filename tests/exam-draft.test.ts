import { describe, expect, it } from "vitest";
import { mergeDraft, type ExamDraft, type LocalDraft } from "@/lib/tryout/exam-draft";

const remote: ExamDraft = {
  answers: { one: { selected: "C", timeSpentSec: 8 }, two: { selected: "A", timeSpentSec: 15 } },
  currentIdx: 1, flagged: ["one"], crossed: { two: ["B"] }, jalur: "UMUM", instansiSlug: "uji",
};
const state = { revision: 2, draft: remote };
const local: LocalDraft = {
  ...remote, revision: 1, startedAt: 10, base: { one: "B" }, currentIdx: 0,
  answers: { one: { selected: "B", timeSpentSec: 12 }, three: { selected: "E", timeSpentSec: 5 } },
};
const ids = ["one", "two", "three"];

describe("Pemulihan jawaban CAT", () => {
  it("memulihkan posisi, tanda dan pilihan dari server pada perangkat baru", () => {
    expect(mergeDraft(null, state, ids)?.draft).toEqual(remote);
  });
  it("menggabungkan jawaban offline tanpa mengganti perubahan server dengan salinan lama", () => {
    const result = mergeDraft(local, state, ids)!;
    expect(result.conflicts).toEqual([]);
    expect(result.draft.answers).toEqual({ ...remote.answers, one: { selected: "C", timeSpentSec: 12 }, three: local.answers.three });
    expect(result.draft.currentIdx).toBe(1);
  });
  it("meminta keputusan hanya ketika pilihan yang sama berubah di kedua perangkat", () => {
    const edited = { ...local, answers: { one: { selected: "D" as const, timeSpentSec: 12 } } };
    expect(mergeDraft(edited, state, ids)?.conflicts).toEqual(["one"]);
    expect(mergeDraft({ ...local, answers: remote.answers }, state, ids)?.conflicts).toEqual([]);
  });
  it("mengabaikan ID asing dan membatasi posisi draf lokal lama", () => {
    const restored = mergeDraft({ ...local, currentIdx: 90 }, { revision: 0, draft: null }, ["one"])!;
    expect(Object.keys(restored.draft.answers)).toEqual(["one"]);
    expect(restored.draft.currentIdx).toBe(0);
    expect(restored.draft.crossed).toEqual({});
  });
});
