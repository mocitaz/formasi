import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { catalogPath, checkExisting, generatePackages, loadQuestions, validateBank } from "../scripts/bank-catalog";

describe("Bank soal bawaan", () => {
  it("menghasilkan katalog yang sama dan mempertahankan 32 paket pertama termasuk urutan soal", async () => {
    const packages = await generatePackages();
    expect(JSON.stringify(packages, null, 2) + "\n").toBe(await readFile(catalogPath, "utf8"));
    const original = JSON.stringify(packages.slice(0, 32), null, 2) + "\n";
    expect(createHash("sha256").update(original).digest("hex")).toBe("9d5db9611f66da6e0901daffe672cfe3d5a2c2b8c31d64f833e269807711e354");
  });

  it("membaca seluruh modul termasuk SKB tambahan dan mengecek gambar opsi", async () => {
    const questions = await loadQuestions();
    const result = await validateBank(questions, await generatePackages());
    expect(questions.length).toBeGreaterThanOrEqual(3360);
    expect(result.used).toBeGreaterThanOrEqual(3240);
    expect(result.images).toBeGreaterThanOrEqual(932);
    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([]);
  });

  it("menolak penghapusan, perubahan metadata, dan pengacakan paket lama", async () => {
    const packages = await generatePackages();
    expect(() => checkExisting(packages, packages.slice(1))).toThrow();
    expect(() => checkExisting(packages, packages.slice(0, -1))).toThrow();
    expect(() => checkExisting(packages, [{ ...packages[0], isFree: !packages[0].isFree }, ...packages.slice(1)])).toThrow();
    expect(() => checkExisting(packages.slice(0, -1), packages)).not.toThrow();
  });

  it("menolak referensi rusak, bentrok ID, paket terpotong, dan durasi salah", async () => {
    const packages = await generatePackages();
    packages[0].questionIds[0] = "tidak-ada";
    packages[1].questionIds[0] = packages[2].questionIds[0];
    packages[3].questionIds.pop();
    packages[4].durationMinutes = 1;
    packages[5].slug = packages[6].slug;
    packages.pop();
    const { errors } = await validateBank(await loadQuestions(), packages);
    for (const issue of ["tidak ditemukan", "dipakai berulang", "Jumlah soal", "durasi", "slug", "minimal 32"]) {
      expect(errors.some(message => message.includes(issue))).toBe(true);
    }
  });

  it("membedakan opsi bergambar, opsi kosong, duplikasi konten, dan konflik skor", async () => {
    const questions = await loadQuestions();
    const figural = questions.find(q => q.options.every(o => o.imageUrl))!;
    const first = questions[0];
    const copy = { ...first, id: "salinan" };
    const pkg = (await generatePackages())[0];
    pkg.questionIds = [first.id, copy.id, ...pkg.questionIds.slice(2)];
    const { warnings } = await validateBank([first, copy], [pkg]);
    expect(warnings.some(w => w.includes("salinan"))).toBe(true);
    figural.options[0].imageUrl = "/images/tidak-ada.svg";
    figural.options[1].imageUrl = null;
    const correct = first.options.find(o => o.score === 5)!;
    correct.text = first.options.find(o => o.score === 0)!.text;
    const { errors } = await validateBank([figural, first], []);
    expect(errors.join("\n")).toMatch(/SVG hilang/);
    expect(errors.join("\n")).toMatch(/Opsi kosong/);
    expect(errors.join("\n")).toMatch(/skor berbeda/);
  });
});
