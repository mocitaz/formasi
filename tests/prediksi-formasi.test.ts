import { describe, expect, it } from "vitest";
import { getPrediksiFormasi } from "@/lib/prediksi-formasi";
import type { Dataset } from "@/lib/data";
import type { Formasi, ProdiRef } from "@/lib/types";

function makeProdi(label: string, slug: string): ProdiRef {
  return { raw: label.toUpperCase(), label, nama: label, slug, jenjang: "S-1", rawLain: [] };
}

function makeFormasi(overrides: Partial<Formasi> & { id: string }): Formasi {
  return {
    event: { id: "ev-1", nama: "Seleksi CASN Nasional 2026", slug: "seleksi-casn-nasional-2026" },
    rekrutmenId: "rek-1",
    instansi: {
      nama: "Kementerian Kehutanan",
      slug: "kementerian-kehutanan",
      singkatan: "Kemenhut",
      logo: null,
    },
    jenisPengadaan: "CPNS",
    jenisFormasi: "UMUM",
    periode: 2026,
    jabatan: { kode: "J01", nama: "Pranata Komputer Ahli Pertama", slug: "pranata-komputer-ahli-pertama" },
    lokasi: {
      nama: "Kementerian Kehutanan | Biro Perencanaan",
      raw: "Kementerian Kehutanan | Biro Perencanaan",
      slug: "biro-perencanaan",
      tipe: "unit",
      provinsi: null,
      provinsiList: [],
      regional: null,
    },
    jumlah: 4,
    usia: { min: 18, max: 35 },
    gaji: { min: 6_000_000, max: 8_000_000 },
    jobdesc: null,
    butuhStr: false,
    disabilitas: false,
    groupPendidikan: ["S-1"],
    pendidikanRaw: "S-1 INFORMATIKA",
    prodi: [makeProdi("S-1 Informatika", "s1-informatika")],
    terbukaSemuaJurusan: [],
    mapel: null,
    persyaratan: [],
    firstSeen: "2026-11-29T00:00:00Z",
    lastChanged: "2026-12-15T00:00:00Z",
    riwayatKuota: [],
    ...overrides,
  };
}

function makeDataset(list: Formasi[], hash = "test-hash"): Dataset {
  return {
    hash,
    list,
    byId: new Map(list.map((f) => [f.id, f])),
    prodi: [],
    prodiBySlug: new Map(),
    wildcard: [],
    jabatan: [],
    jabatanBySlug: new Map(),
    instansi: [],
    instansiBySlug: new Map(),
    lokasi: [],
    lokasiBySlug: new Map(),
  };
}

describe("getPrediksiFormasi (Gravity Allocation Model)", () => {
  it("menjaga konservasi zero-sum total pelamar instansi sesuai BKN", () => {
    const f1 = makeFormasi({ id: "f1", jumlah: 10 });
    const f2 = makeFormasi({
      id: "f2",
      jumlah: 20,
      prodi: Array.from({ length: 16 }, (_, i) => makeProdi(`S-1 Prodi ${i}`, `s1-prodi-${i}`)),
    });
    const f3 = makeFormasi({ id: "f3", jumlah: 5, jenisFormasi: "PENYANDANG DISABILITAS", disabilitas: true });

    const ds = makeDataset([f1, f2, f3], "zero-sum-test");
    const p1 = getPrediksiFormasi(ds, f1);
    const p2 = getPrediksiFormasi(ds, f2);
    const p3 = getPrediksiFormasi(ds, f3);

    expect(p1.hasBknData).toBe(true);
    const totalBkn = p1.instansi.pelamar!;
    const sumEst = (p1.estimasi.pelamarMid ?? 0) + (p2.estimasi.pelamarMid ?? 0) + (p3.estimasi.pelamarMid ?? 0);
    // Toleransi pembulatan <= 3 pelamar
    expect(Math.abs(sumEst - totalBkn)).toBeLessThanOrEqual(3);
  });

  it("formasi 1 prodi spesifik + TOEFL memiliki rasio estimasi jauh lebih longgar dibanding 16 prodi tanpa TOEFL", () => {
    const eksklusif = makeFormasi({
      id: "eksklusif",
      jumlah: 4,
      prodi: [makeProdi("S-1 Oseanografi", "s1-oseanografi")],
      persyaratan: [{ nama: "Sertifikat TOEFL ITP minimal skor 500", wajib: true, khusus: null }],
    });
    const ramai = makeFormasi({
      id: "ramai",
      jumlah: 4,
      prodi: Array.from({ length: 16 }, (_, i) =>
        i === 0 ? makeProdi("S-1 Manajemen", "s1-manajemen") : makeProdi(`S-1 Prodi ${i}`, `s1-prodi-${i}`),
      ),
    });

    const ds = makeDataset([eksklusif, ramai], "compare-test");
    const pEks = getPrediksiFormasi(ds, eksklusif);
    const pRamai = getPrediksiFormasi(ds, ramai);

    expect(pEks.estimasi.rasioMid!).toBeLessThan(pRamai.estimasi.rasioMid!);
    expect(pEks.estimasi.lebihLonggarDariPersen).toBeGreaterThan(pRamai.estimasi.lebihLonggarDariPersen);
    expect(pEks.faktor.some((x) => x.arah === "meringankan")).toBe(true);
    expect(pRamai.faktor.some((x) => x.arah === "memperketat")).toBe(true);
  });

  it("menghitung slot SKB (3× kuota), tren BKN, dan fallback elegan jika instansi tidak ada di pelamar.json", () => {
    const unknownInst = makeFormasi({
      id: "daerah-1",
      jumlah: 3,
      instansi: { nama: "Pemerintah Kabupaten Contoh", slug: "pemkab-contoh", singkatan: "Pemkab", logo: null },
    });
    const ds = makeDataset([unknownInst], "fallback-test");
    const res = getPrediksiFormasi(ds, unknownInst);

    expect(res.hasBknData).toBe(false);
    expect(res.estimasi.rasioMid).toBeNull();
    expect(res.skb.slotSkb).toBe(9);
    expect(res.ringkasan.length).toBeGreaterThan(20);
  });

  it("membedakan bobot jenjang S-2 vs S-1 dan menyaring Polhut/STR dari alternatif formasi non-fisik", () => {
    const s1Target = makeFormasi({
      id: "s1-target",
      jumlah: 2,
      instansi: { nama: "Badan Gizi Nasional", slug: "bgn", singkatan: "BGN", logo: null },
      prodi: Array.from({ length: 12 }, (_, i) =>
        i === 0 ? makeProdi("S-1 Informatika", "s1-informatika") : makeProdi(`S-1 Prodi ${i}`, `s1-prodi-${i}`),
      ),
    });
    const s2Dosen = makeFormasi({
      id: "s2-dosen",
      jumlah: 2,
      instansi: { nama: "Badan Gizi Nasional", slug: "bgn", singkatan: "BGN", logo: null },
      groupPendidikan: ["S-2"],
      pendidikanRaw: "S-2 INFORMATIKA",
      prodi: [makeProdi("S-2 Informatika", "s2-informatika")],
    });
    const polhut = makeFormasi({
      id: "polhut-1",
      jumlah: 100,
      jabatan: { kode: "P01", nama: "Polisi Kehutanan Ahli Pertama", slug: "polisi-kehutanan-ahli-pertama" },
      prodi: [makeProdi("S-1 Informatika", "s1-informatika")],
    });
    const nonFisikKemenhut = makeFormasi({
      id: "sdm-kemenhut",
      jumlah: 4,
      jabatan: { kode: "A01", nama: "Analis SDM Aparatur Ahli Pertama", slug: "analis-sdm-aparatur" },
      prodi: [makeProdi("S-1 Informatika", "s1-informatika")],
    });

    const ds = makeDataset([s1Target, s2Dosen, polhut, nonFisikKemenhut], "v2-upgrades-test");
    const pS1 = getPrediksiFormasi(ds, s1Target);
    const pS2 = getPrediksiFormasi(ds, s2Dosen);

    expect(pS2.estimasi.rasioMid!).toBeLessThan(pS1.estimasi.rasioMid!);
    expect(pS1.estimasi.stabilitas).toBe("RAWAN_LONJAKAN");
    expect(pS2.estimasi.stabilitas).toBe("STABIL");
    // Polhut (tes fisik) tidak boleh masuk alternatif untuk formasi non-fisik
    expect(pS1.alternatif.some((a) => a.id === "polhut-1")).toBe(false);
    expect(pS1.alternatif.some((a) => a.id === "sdm-kemenhut")).toBe(true);
  });

  it("kurva prodi progresif/logaritmik memisahkan 1 prodi, 9 prodi, 30 prodi, dan Semua Jurusan secara tajam", () => {
    const p1 = makeFormasi({ id: "p1", jumlah: 4, prodi: [makeProdi("S-1 Informatika", "s1-informatika")] });
    const p9 = makeFormasi({
      id: "p9",
      jumlah: 4,
      prodi: Array.from({ length: 9 }, (_, i) => makeProdi(`S-1 Prodi ${i}`, `s1-prodi-${i}`)),
    });
    const p30 = makeFormasi({
      id: "p30",
      jumlah: 4,
      prodi: Array.from({ length: 30 }, (_, i) => makeProdi(`S-1 Prodi ${i}`, `s1-prodi-${i}`)),
    });
    const pAll = makeFormasi({
      id: "pAll",
      jumlah: 4,
      terbukaSemuaJurusan: ["S-1"],
      prodi: [],
    });

    const ds = makeDataset([p1, p9, p30, pAll], "prodi-curve-test");
    const r1 = getPrediksiFormasi(ds, p1).estimasi.rasioMid!;
    const r9 = getPrediksiFormasi(ds, p9).estimasi.rasioMid!;
    const r30 = getPrediksiFormasi(ds, p30).estimasi.rasioMid!;
    const rAll = getPrediksiFormasi(ds, pAll).estimasi.rasioMid!;

    expect(r1).toBeLessThan(r9);
    expect(r9).toBeLessThan(r30);
    expect(r30).toBeLessThan(rAll);
    // Semua jurusan harus minimal 3× lebih padat daripada 1 prodi (tidak datar)
    expect(rAll / r1).toBeGreaterThan(3);
  });

  it("bobot penyaring presisi (TOEFL 550, fisik/tinggi badan, sertifikat pelaut) dan estimasi submit aktif berjalan akurat", () => {
    const base = makeFormasi({ id: "base", jumlah: 5 });
    const toefl550 = makeFormasi({
      id: "toefl550",
      jumlah: 5,
      persyaratan: [{ nama: "Sertifikat TOEFL ITP minimal 550 yang masih berlaku", wajib: true, khusus: null }],
    });
    const pelautFisik = makeFormasi({
      id: "pelaut",
      jumlah: 5,
      persyaratan: [
        { nama: "Sertifikat BST / ANKAPIN II wajib", wajib: true, khusus: null },
        { nama: "Surat keterangan tinggi badan minimal pria 165 cm dan tidak buta warna", wajib: true, khusus: null },
      ],
    });

    const ds = makeDataset([base, toefl550, pelautFisik], "barriers-test");
    const rBase = getPrediksiFormasi(ds, base);
    const rToefl = getPrediksiFormasi(ds, toefl550);
    const rPelaut = getPrediksiFormasi(ds, pelautFisik);

    expect(rToefl.estimasi.rasioMid!).toBeLessThan(rBase.estimasi.rasioMid! * 0.65);
    expect(rPelaut.estimasi.rasioMid!).toBeLessThan(rToefl.estimasi.rasioMid!);
    expect(rBase.estimasi.pelamarSubmitMid!).toBeGreaterThan(0);
    expect(rBase.estimasi.pelamarSubmitMid!).toBeLessThanOrEqual(rBase.estimasi.pelamarMid!);
  });
});
