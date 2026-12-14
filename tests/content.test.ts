import { describe, expect, it } from "vitest";
import { assembleSkd } from "@/lib/tryout/assemble";
import { readBankStore } from "@/lib/tryout/bank";
import { analyzeItems } from "@/lib/tryout/item-analysis";
import { expiriesWithout } from "@/lib/tryout/orders";
import { hideReporter } from "@/lib/tryout/roles";
import { selectQuestionsForSession } from "@/lib/tryout/selector";
import { publicPackages, type BankQuestion } from "@/lib/tryout/taxonomy";

describe("rakit paket", () => {
  it("mendahulukan soal yang belum dipakai dan memenuhi komposisi", async () => {
    const bank = await readBankStore();
    const { packages } = bank;
    const questions = bank.questions.map((q) => ({ ...q, practice: false }));
    const plan = assembleSkd(questions, packages);
    expect(plan.picks.map((p) => p.ids.length)).toEqual([30, 35, 45]);
    expect(new Set(plan.questionIds).size).toBe(110);
    const used = new Set(packages.flatMap((p) => p.questionIds));
    for (const p of plan.picks) expect(p.ids.filter((id) => !used.has(id)).length).toBe(Math.min(p.need, p.unused));
    expect(assembleSkd(questions, packages).questionIds).toEqual(plan.questionIds);
  });
  it("tidak mengambil soal latihan publik", async () => {
    const { questions, packages } = await readBankStore();
    const open = new Set(questions.filter((q) => q.practice).map((q) => q.id));
    expect(open.size).toBeGreaterThan(100);
    const plan = assembleSkd(questions, packages);
    expect(plan.questionIds).toHaveLength(110);
    expect(plan.questionIds.some((id) => open.has(id))).toBe(false);
  });
});

describe("soal yang ditarik", () => {
  it("tidak diberikan ke sesi baru dan tidak dihitung di halaman peserta", async () => {
    const bank = await readBankStore();
    const pkg = bank.packages.find((p) => p.slug === "skd-2026-akbar-nasional-1")!;
    const gone = pkg.questionIds[0];
    const questions = bank.questions.map((q) => (q.id === gone ? { ...q, status: "DRAFT" as const } : q));
    const { questions: given } = selectQuestionsForSession({ pkg, allQuestions: questions, priorAttemptsOnPkg: 0, seenQuestionCounts: new Map() });
    expect(given.some((q) => q.id === gone)).toBe(false);
    expect(given).toHaveLength(109);
    expect(publicPackages({ packages: [pkg], questions })[0].questionIds).toHaveLength(109);
  });
});

describe("analisis soal", () => {
  const q = (id: string): BankQuestion => ({
    id, examType: "SKD", category: "TIU", subTopic: "x", difficulty: "MEDIUM", stem: "soal", explanation: "bahas", status: "PUBLISHED",
    options: (["A", "B", "C", "D", "E"] as const).map((key) => ({ key, text: key, score: key === "A" ? 5 : 0 })),
  });
  const attempt = (i: number, selected: string, mode: "EXAM" | "STUDY" = "EXAM") => ({ mode, scoreTotal: i, answers: { s: { selected, score: 0, timeSpentSec: 1 } } });
  const run = (list: ReturnType<typeof attempt>[]) => analyzeItems([q("s")], list).items[0];

  it("mencurigai kunci bila peserta terbaik memilih opsi lain", () => {
    expect(run(Array.from({ length: 20 }, (_, i) => attempt(i, i >= 8 ? "C" : "A"))).verdicts).toContain("KEY_SUSPECT");
  });
  it("tidak menyimpulkan apa pun dari sampel kecil, dan mengabaikan Mode Belajar", () => {
    expect(run(Array.from({ length: 9 }, (_, i) => attempt(i, "C"))).verdicts).toEqual([]);
    expect(run([attempt(1, "A"), ...Array.from({ length: 30 }, (_, i) => attempt(i, "C", "STUDY"))]).sample).toBe(1);
  });
});

describe("pencabutan akses", () => {
  const day = (n: number) => new Date(Date.UTC(2026, 0, 1 + n));
  const e = (id: string, tier: "ECERAN" | "SKD_INTENSIF" | "ALL_ACCESS", from: number, to: number) => ({ id, tier, createdAt: day(from), expiresAt: day(to) });
  it("memajukan pembelian yang disambung di belakangnya", () => {
    expect(expiriesWithout([e("a", "SKD_INTENSIF", 0, 180), e("b", "SKD_INTENSIF", 10, 360)], "a")).toEqual([{ id: "b", expiresAt: day(190) }]);
  });
  it("tidak mengubah pembelian yang tidak bergantung padanya", () => {
    expect(expiriesWithout([e("a", "SKD_INTENSIF", 0, 180), e("b", "ALL_ACCESS", 10, 375)], "a")).toEqual([]);
    expect(expiriesWithout([e("a", "SKD_INTENSIF", 0, 180), e("b", "SKD_INTENSIF", 10, 360)], "b")).toEqual([]);
  });
});

it("email pelapor disembunyikan dari editor", () => {
  expect(hideReporter([{ reason: "[a@b.id] kunci salah" }, { reason: "tanpa email" }]).map((r) => r.reason)).toEqual(["kunci salah", "tanpa email"]);
});
