import { describe, expect, it } from "vitest";
import { cekKesiapan, JAWABAN_KOSONG, namaProdi, ringkasKesiapan, usiaPada, type JawabanPelamar, type SyaratFormasi } from "@/lib/kesiapan";
import { bandingkanJejak, jejak } from "@/lib/radar";
import { ALASAN_TMS, susunSanggah } from "@/lib/sanggah";
import type { Formasi } from "@/lib/types";

const syarat = (p: Partial<SyaratFormasi> = {}): SyaratFormasi => ({
  prodi: [{ jenjang: "S-1", nama: ["TEKNIK INFORMATIKA"] }], semuaJurusan: [], usiaMin: 18, usiaMax: 35, butuhStr: false, jenisFormasi: "UMUM", khusus: [], ...p,
});
const status = (s: SyaratFormasi, j: Partial<JawabanPelamar>, id: string) =>
  cekKesiapan(s, { ...JAWABAN_KOSONG, ...j }, "2026-12-13").find((h) => h.id === id)?.status;

describe("Cek siap daftar", () => {
  it("menerima nama prodi yang persis, apa pun kapital dan awalan jenjangnya", () => {
    expect(status(syarat(), { jenjang: "S-1", prodi: "s1  teknik informatika" }, "prodi")).toBe("COCOK");
    expect(namaProdi("D-III Teknik Sipil")).toBe("TEKNIK SIPIL");
    expect(namaProdi("SMK")).toBe("SMK");
  });
  it("tidak menyebut cocok untuk nama yang hanya mirip", () => {
    expect(status(syarat(), { jenjang: "S-1", prodi: "Informatika" }, "prodi")).toBe("CEK");
    expect(status(syarat(), { jenjang: "S-1", prodi: "Hukum" }, "prodi")).toBe("TIDAK");
    expect(status(syarat(), { jenjang: "D-IV", prodi: "Teknik Informatika" }, "prodi")).toBe("TIDAK");
  });
  it("menerima semua jurusan hanya di jenjang yang dibuka", () => {
    const s = syarat({ semuaJurusan: ["SLTA"] });
    expect(status(s, { jenjang: "SLTA" }, "prodi")).toBe("COCOK");
    expect(status(s, { jenjang: "D-III" }, "prodi")).toBe("TIDAK");
  });
  it("menghitung usia di sekitar batas", () => {
    expect(usiaPada("2000-12-14", "2026-12-13")).toEqual({ tahun: 25, lewatUltah: true });
    expect(status(syarat(), { lahir: "1991-12-13" }, "usia")).toBe("COCOK");
    expect(status(syarat(), { lahir: "1991-12-12" }, "usia")).toBe("CEK");
    expect(status(syarat(), { lahir: "1990-12-13" }, "usia")).toBe("TIDAK");
    expect(status(syarat(), { lahir: "2008-12-14" }, "usia")).toBe("TIDAK");
    expect(status(syarat(), { lahir: "" }, "usia")).toBe("CEK");
  });
  it("tidak pernah menyimpulkan IPK dan tidak menyebut siap bila ada yang gagal", () => {
    const s = syarat({ butuhStr: true });
    const h = cekKesiapan(s, { ...JAWABAN_KOSONG, jenjang: "S-1", prodi: "Teknik Informatika", lahir: "2000-01-01", str: false }, "2026-12-13");
    expect(h.find((x) => x.id === "ipk")?.status).toBe("CEK");
    expect(ringkasKesiapan(h)).toEqual({ nada: "TIDAK", teks: "1 syarat tidak cocok" });
  });
});

describe("Radar", () => {
  const f = (p: object = {}) =>
    ({ jumlah: 5, usia: { min: 18, max: 35 }, butuhStr: false, prodi: [{ slug: "a" }, { slug: "b" }], terbukaSemuaJurusan: [], persyaratan: [{ nama: "KTP", wajib: true, khusus: null }], ...p }) as unknown as Formasi;
  it("diam bila hanya urutan yang berubah", () => {
    expect(bandingkanJejak(jejak(f()), jejak(f({ prodi: [{ slug: "b" }, { slug: "a" }] })))).toEqual([]);
  });
  it("menyebut setiap perubahan yang berarti", () => {
    const kini = jejak(f({ jumlah: 3, usia: { min: 18, max: 40 }, butuhStr: true, prodi: [{ slug: "a" }], persyaratan: [] }));
    expect(bandingkanJejak(jejak(f()), kini)).toEqual([
      "Kuota 5 → 3", "Batas usia 18–35 tahun → 18–40 tahun", "Sekarang wajib STR", "Daftar prodi yang diterima berubah", "Dokumen persyaratan berubah",
    ]);
  });
});

describe("Draf sanggah", () => {
  it("menandai isian kosong, bukan mengarangnya", () => {
    const t = susunSanggah({ alasanId: "ipk", alasanPanitia: "IPK kurang.", jabatan: "Analis", instansi: "", dokumen: "" });
    expect(t).toContain("[nama instansi]");
    expect(t).toContain("[sebutkan dokumen dan halamannya]");
    expect(t).toContain("“IPK kurang”");
  });
  it("setiap alasan punya tempat dokumen", () => {
    for (const a of ALASAN_TMS) expect(a.inti).toContain("{dokumen}");
  });
});
