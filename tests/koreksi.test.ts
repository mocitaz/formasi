import { describe, expect, it } from "vitest";
import type { Dataset } from "@/lib/data";
import { jarakEdit, koreksiKetik } from "@/lib/koreksi";

const ds = {
  prodi: [
    { nama: "TEKNIK INFORMATIKA", totalFormasi: 100 },
    { nama: "MANAJEMEN", totalFormasi: 90 },
    { nama: "HUKUM", totalFormasi: 80 },
  ],
  jabatan: [],
  instansi: [],
  lokasi: Array.from({ length: 3 }, () => ({ nama: "UIN Hukun", tipe: "unit", totalFormasi: 1 })),
} as unknown as Dataset;

describe("koreksi salah ketik", () => {
  it("membetulkan huruf hilang, tertukar, dan salah", () => {
    expect(koreksiKetik(ds, "teknik infomatika")).toBe("teknik informatika");
    expect(koreksiKetik(ds, "tehnik infromatika")).toBe("teknik informatika");
    expect(koreksiKetik(ds, "menejemen")).toBe("manajemen");
    expect(koreksiKetik(ds, "hukm")).toBe("hukum");
  });

  it("tidak mengubah kata yang benar, belum selesai, dikenal di nama unit, atau terlalu jauh", () => {
    for (const q of ["teknik", "manaj", "hukun", "kedokteran", "it"]) expect(koreksiKetik(ds, q), q).toBeNull();
  });

  it("menghitung huruf tertukar sebagai satu kesalahan", () => {
    expect(jarakEdit("hukmu", "hukum", 2)).toBe(1);
    expect(jarakEdit("abcd", "wxyz", 1)).toBeGreaterThan(1);
  });
});
