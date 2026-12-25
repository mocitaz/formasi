import { describe, expect, it } from "vitest";
import { splitBlocks, unevenRows, withoutTables } from "@/lib/tryout/table";

const soal = "Perhatikan tabel berikut.\n\nTabel: Data layanan\n| Layanan | Pemohon | Catatan |\n| --- | --- | :-: |\n| KTP | 40 orang | $|x|$ |\n| Akta | 1.250 orang |\n\nRata-ratanya adalah...";

describe("tabel di teks soal", () => {
  it("membaca judul, perataan kolom, rumus bertanda |, dan sel yang kurang", () => {
    const block = splitBlocks(soal).find((b) => b.type === "table");
    expect(block?.type === "table" && block.table).toEqual({
      caption: "Data layanan", head: ["Layanan", "Pemohon", "Catatan"], align: ["left", "right", "center"],
      rows: [["KTP", "40 orang", "$|x|$"], ["Akta", "1.250 orang", ""]],
    });
    expect(unevenRows(soal)).toBe(true);
  });
  it("tidak mengubah teks biasa, termasuk nilai mutlak", () => {
    const biasa = "Jika |x| = 3\n|x| + 1 = ...";
    expect(splitBlocks(biasa).map((b) => b.type === "line" && b.value).join("\n")).toBe(biasa);
    expect(unevenRows(biasa)).toBe(false);
  });
  it("melewati tabel di potongan daftar", () => {
    expect(withoutTables(soal)).toBe("Perhatikan tabel berikut.\nRata-ratanya adalah...");
  });
});
