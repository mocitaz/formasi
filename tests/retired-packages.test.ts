import { describe, expect, it } from "vitest";
import retiredJson from "@/data/soal-pensiun.json";
import { activeQuestions, duplicateCount } from "@/lib/admin/similar";
import { mergeWithModularDefault, readBankStore } from "@/lib/tryout/bank";

// "latihan-kembar" bukan paket: isinya soal latihan yang sama dengan soal paket
const { "latihan-kembar": practiceTwins, ...retired } = retiredJson as Record<string, string[]>;

describe("paket bawaan yang isinya diganti", () => {
  it("memakai soal baru, sedangkan soal lama tetap ada, terkunci, dan bukan latihan publik", async () => {
    const def = mergeWithModularDefault(await readBankStore(), {});
    const byId = new Map(def.questions.map((q) => [q.id, q]));
    for (const [id, old] of Object.entries(retired)) {
      const pkg = def.packages.find((p) => p.id === id)!;
      // Paket yang hanya diganti sebagian mencatat soal yang keluar saja.
      expect(old.length).toBeLessThanOrEqual(pkg.questionIds.length);
      expect(pkg.questionIds.some((q) => old.includes(q))).toBe(false);
      for (const q of old) {
        expect(byId.get(q)?.practice).toBeFalsy();
        expect(byId.has(q)).toBe(true);
        expect(def.lockedQuestionIds).toContain(q);
      }
      for (const q of pkg.questionIds) expect(byId.get(q)?.practice).toBeFalsy();
    }
  });

  it("soal latihan yang kembar dengan soal paket ditarik, sehingga soal aktif bebas kembar", async () => {
    const def = mergeWithModularDefault(await readBankStore(), {});
    const byId = new Map(def.questions.map((q) => [q.id, q]));
    for (const id of practiceTwins) {
      expect(byId.get(id)?.practice).toBeFalsy();
      expect(def.lockedQuestionIds).toContain(id);
    }
    expect(duplicateCount(activeQuestions(def))).toBe(0);
  });

  it("susunan lama yang tersimpan di database tidak menimpa isi baru, tetapi pengaturan admin tetap", async () => {
    const def = await readBankStore();
    const [id, old] = Object.entries(retired)[0];
    const pkg = def.packages.find((p) => p.id === id)!;
    const saved = { ...pkg, isFree: false, status: "DRAFT" as const, questionIds: [...old].reverse() };
    const merged = mergeWithModularDefault(def, { packages: [saved] }).packages.find((p) => p.id === id)!;
    expect(merged.questionIds).toEqual(pkg.questionIds);
    expect(merged).toMatchObject({ isFree: false, status: "DRAFT" });
  });

  it("susunan baru yang dirapikan admin tetap dipakai", async () => {
    const def = await readBankStore();
    const pkg = def.packages.find((p) => p.id === Object.keys(retired)[0])!;
    const questionIds = [...pkg.questionIds].reverse();
    const merged = mergeWithModularDefault(def, { packages: [{ ...pkg, questionIds }] }).packages.find((p) => p.id === pkg.id)!;
    expect(merged.questionIds).toEqual(questionIds);
  });
});
