import { describe, expect, it } from "vitest";
import {
  buildSinonimIndex,
  extractMapel,
  mapLokasi,
  normalizeFormasi,
  normalizeProdiText,
  parsePendidikan,
  parseProdi,
  prodiSlug,
  splitPendidikan,
  titleCase,
  prettyJabatan,
} from "@/lib/normalize";
import { FormasiRawSchema } from "@/lib/schema";

describe("splitPendidikan", () => {
  it('memecah dengan " | "', () => {
    expect(splitPendidikan("S-1 AKUNTANSI | S-1 MANAJEMEN | D-IV AKUNTANSI")).toEqual([
      "S-1 AKUNTANSI",
      "S-1 MANAJEMEN",
      "D-IV AKUNTANSI",
    ]);
  });

  it('tidak memecah nama yang mengandung "/"', () => {
    const raw = "SLTA/SMA SEDERAJAT | S-1 SYAR’IYAH (AHWAL SYAKHSIYAH/JINAYAH/SIYASAH SYAR’IYAH/MUAMALAH)";
    const parts = splitPendidikan(raw);
    expect(parts).toHaveLength(2);
    expect(parts[0]).toBe("SLTA/SMA SEDERAJAT");
    expect(parts[1]).toBe("S-1 SYAR’IYAH (AHWAL SYAKHSIYAH/JINAYAH/SIYASAH SYAR’IYAH/MUAMALAH)");
  });

  it("membuang potongan kosong dan null", () => {
    expect(splitPendidikan(" | S-1 HUKUM |  ")).toEqual(["S-1 HUKUM"]);
    expect(splitPendidikan(null)).toEqual([]);
  });
});

describe("normalizeProdiText", () => {
  it("uppercase, trim, rapikan spasi, seragamkan kutip", () => {
    expect(normalizeProdiText("  s-1   syar’iyah  ")).toBe("S-1 SYAR'IYAH");
    expect(normalizeProdiText("S-1 HUKUM EKONOMI SYARIAH (MU`AMALAH)")).toBe("S-1 HUKUM EKONOMI SYARIAH (MU'AMALAH)");
  });

  it("menyeragamkan penulisan jenjang", () => {
    expect(normalizeProdiText("S1 Akuntansi")).toBe("S-1 AKUNTANSI");
    expect(normalizeProdiText("S 1 Akuntansi")).toBe("S-1 AKUNTANSI");
    expect(normalizeProdiText("D3 Akuntansi")).toBe("D-III AKUNTANSI");
    expect(normalizeProdiText("D4 Akuntansi")).toBe("D-IV AKUNTANSI");
    expect(normalizeProdiText("D-III AKUNTANSI")).toBe("D-III AKUNTANSI");
  });
});

describe("parseProdi", () => {
  it("mengekstrak jenjang", () => {
    expect(parseProdi("S-1 AKUNTANSI")).toMatchObject({ jenjang: "S-1", nama: "AKUNTANSI" });
    expect(parseProdi("D-III AKUNTANSI")).toMatchObject({ jenjang: "D-III", nama: "AKUNTANSI" });
    expect(parseProdi("D-IV TEKNIK SIPIL")).toMatchObject({ jenjang: "D-IV", nama: "TEKNIK SIPIL" });
    expect(parseProdi("PROFESI DOKTER")).toMatchObject({ jenjang: "PROFESI", nama: "DOKTER" });
  });

  it("SMA/SMK masuk jenjang SLTA dan nama tetap utuh", () => {
    expect(parseProdi("SMK KOMPUTER")).toMatchObject({ jenjang: "SLTA", nama: "SMK KOMPUTER" });
    expect(parseProdi("SLTA/SMA SEDERAJAT")).toMatchObject({ jenjang: "SLTA", nama: "SLTA/SMA SEDERAJAT" });
  });

  it("jenjang tak dikenal -> LAINNYA", () => {
    expect(parseProdi("MADRASAH ALIYAH IPA")).toMatchObject({ jenjang: "LAINNYA", nama: "MADRASAH ALIYAH IPA" });
  });

  it("SEMUA JURUSAN ditandai wildcard", () => {
    expect(parseProdi("S-1 SEMUA JURUSAN")).toMatchObject({ jenjang: "S-1", wildcard: true });
  });
});

describe("parsePendidikan", () => {
  it("SEMUA JURUSAN masuk terbukaSemuaJurusan, bukan prodi", () => {
    const r = parsePendidikan("S-1 SEMUA JURUSAN | D-IV SEMUA JURUSAN | S-1 AKUNTANSI");
    expect(r.terbukaSemuaJurusan.sort()).toEqual(["D-IV", "S-1"]);
    expect(r.prodi.map((p) => p.slug)).toEqual(["s1-akuntansi"]);
  });

  it("memisahkan prodi berbeda persis sesuai teks SSCASN (tidak menyatukan S-1 HUKUM dan S-1 ILMU HUKUM)", () => {
    const r = parsePendidikan("S-1 HUKUM | S-1 ILMU HUKUM | S-1 SYAR’IYAH (AHWAL SYAKHSIYAH/JINAYAH/SIYASAH SYAR’IYAH/MUAMALAH)");
    expect(r.prodi.map((p) => p.slug)).toEqual([
      "s1-hukum",
      "s1-ilmu-hukum",
      "s1-syariyah-ahwal-syakhsiyah-jinayah-siyasah-syariyah-muamalah",
    ]);
    expect(r.prodi[0]).toMatchObject({ raw: "S-1 HUKUM", label: "S-1 HUKUM", rawLain: [] });
    expect(r.prodi[1]).toMatchObject({ raw: "S-1 ILMU HUKUM", label: "S-1 ILMU HUKUM", rawLain: [] });
    expect(r.prodi[2].raw).toContain("’");
  });

  it("sinonim kustom", () => {
    const idx = buildSinonimIndex({ "s1-ti": ["S-1 TEKNIK INFORMATIKA", "S-1 INFORMATIKA"] });
    const r = parsePendidikan("S-1 INFORMATIKA", idx);
    expect(r.prodi[0]).toMatchObject({ slug: "s1-ti", label: "S-1 TEKNIK INFORMATIKA", nama: "TEKNIK INFORMATIKA", raw: "S-1 INFORMATIKA" });
  });

  it("SLTA SEDERAJAT terbuka bagi semua lulusan SLTA", () => {
    const r = parsePendidikan("SLTA/SMA SEDERAJAT");
    expect(r.prodi[0].slug).toBe("slta-sma-sederajat");
    expect(r.terbukaSemuaJurusan).toEqual(["SLTA"]);
  });
});

describe("prodiSlug", () => {
  it("kebab-case dengan jenjang dirapatkan", () => {
    expect(prodiSlug("S-1 AKUNTANSI")).toBe("s1-akuntansi");
    expect(prodiSlug("D-III MANAJEMEN INFORMATIKA")).toBe("d3-manajemen-informatika");
    expect(prodiSlug("SLTA/SMA SEDERAJAT")).toBe("slta-sma-sederajat");
  });
});

describe("titleCase", () => {
  it("mempertahankan jenjang & singkatan", () => {
    expect(titleCase("D-IV AKUNTANSI SEKTOR PUBLIK")).toBe("D-IV Akuntansi Sektor Publik");
    expect(titleCase("D-III MANAJEMEN INFORMATIKA")).toBe("D-III Manajemen Informatika");
    expect(titleCase("S-1 MANAJEMEN SDM")).toBe("S-1 Manajemen SDM");
  });
});

describe("prettyJabatan", () => {
  it("merapikan bagian kapital", () => {
    expect(prettyJabatan("PENATA LAYANAN OPERASIONAL (Wali Asuh)")).toBe("Penata Layanan Operasional (Wali Asuh)");
    expect(prettyJabatan("ANALIS PERKARA PERADILAN")).toBe("Analis Perkara Peradilan");
    expect(prettyJabatan("Guru Ahli Pertama - GURU MATEMATIKA")).toBe("Guru Ahli Pertama - Guru Matematika");
    expect(prettyJabatan("Guru Ahli Pertama - GURU KELAS-SD")).toBe("Guru Ahli Pertama - Guru Kelas-SD");
    expect(prettyJabatan("Pranata Komputer Ahli Pertama")).toBe("Pranata Komputer Ahli Pertama");
  });
});

describe("extractMapel", () => {
  it("mengambil teks setelah ' - '", () => {
    expect(extractMapel("Guru Ahli Pertama - GURU AGAMA BUDHA DAN BUDI PEKERTI")).toBe("GURU AGAMA BUDHA DAN BUDI PEKERTI");
    expect(extractMapel("Pranata Komputer Ahli Pertama")).toBeNull();
  });
});

describe("mapLokasi", () => {
  it("kab/kota -> provinsi", () => {
    expect(mapLokasi("Kab. Bandung")).toMatchObject({ tipe: "kabkota", provinsi: "Jawa Barat", slug: "kab-bandung" });
    expect(mapLokasi("Kab. halmahera Utara")).toMatchObject({ provinsi: "Maluku Utara", nama: "Kab. Halmahera Utara" });
  });

  it("regional -> daftar provinsi, varian ejaan disatukan", () => {
    const a = mapLokasi("Regional Sulawesi, Maluku, Papua, Bali, Nusa Tenggara ");
    const b = mapLokasi("Regional Sulawesi, Maluku, Papua, Bali, dan Nusa Tenggara");
    expect(a.slug).toBe(b.slug);
    expect(a.tipe).toBe("regional");
    expect(a.provinsiList).toContain("Bali");
    expect(mapLokasi("Regional Jawa").provinsiList).toContain("Jawa Barat");
  });

  it("unit kerja -> unit, provinsi hanya bila ada petunjuk", () => {
    expect(mapLokasi("PTK - MAHKAMAH AGUNG RI")).toMatchObject({ tipe: "unit", provinsi: null });
    expect(
      mapLokasi("Badan Pemeriksa Keuangan | Direktorat Jenderal Pemeriksaan Keuangan Negara VI | BPK Perwakilan Provinsi Kalimantan Selatan"),
    ).toMatchObject({ tipe: "unit", provinsi: "Kalimantan Selatan" });
    expect(mapLokasi("Prov. DKI Jakarta")).toMatchObject({ tipe: "provinsi", provinsi: "DKI Jakarta" });
  });
});

describe("normalizeFormasi", () => {
  const base = {
    id: "x1",
    event_id: "e1",
    nama_event: "Seleksi CASN Sekolah Rakyat 2026",
    rekrutmen_id: "r1",
    instansi: "Kementerian Sosial",
    jenis_pengadaan: "PPPK Guru",
    jenis_formasi: "UMUM",
    periode: 1,
    jabatan_kode: "JF1",
    nama_jabatan: "Guru Ahli Pertama - GURU MATEMATIKA",
    group_pendidikan: null,
    nama_pendidikan: null,
    lokasi_formasi: "Kab. Temanggung",
    is_disabilitas: null,
    jumlah: 3,
    usia_min: 20,
    usia_max: 50,
    jobdesc: null,
    penghasilan_min: null,
    penghasilan_max: null,
    is_butuh_str: null,
    persyaratan: [{ id: "p1", nama: "Pasfoto", mandatory: 1, jenis_formasi_nama: null }],
  };

  it("PPPK Guru tanpa pendidikan -> mapel dari nama jabatan", () => {
    const f = normalizeFormasi(FormasiRawSchema.parse(base), { now: "2026-11-28T00:00:00Z" });
    expect(f.mapel).toBe("GURU MATEMATIKA");
    expect(f.prodi).toEqual([]);
    expect(f.lokasi.provinsi).toBe("Jawa Tengah");
    expect(f.persyaratan[0]).toEqual({ nama: "Pasfoto", wajib: true, khusus: null, scope: null });
    expect(f.instansi.singkatan).toBe("Kemensos");
  });

  it("is_disabilitas & is_butuh_str string -> boolean", () => {
    const f = normalizeFormasi(
      FormasiRawSchema.parse({ ...base, is_disabilitas: "1", is_butuh_str: "1", nama_pendidikan: "S-1 SEMUA JURUSAN" }),
      { now: "2026-11-28T00:00:00Z" },
    );
    expect(f.disabilitas).toBe(true);
    expect(f.butuhStr).toBe(true);
    expect(f.mapel).toBeNull();
    expect(f.terbukaSemuaJurusan).toEqual(["S-1"]);
  });
});

describe("lokasiLabel", () => {
  it("meringkas lokasi unit kerja", async () => {
    const { lokasiLabel } = await import("@/lib/card");
    expect(lokasiLabel("PTP - MAHKAMAH AGUNG RI", "Mahkamah Agung RI")).toBe("Unit PTP");
    expect(lokasiLabel("Kementerian Hukum - Unit Utama", "Kementerian Hukum")).toBe("Unit Utama");
    expect(lokasiLabel("Badan Siber dan Sandi Negara (BSSN)", "Badan Siber dan Sandi Negara")).toBe("Kantor pusat");
    expect(lokasiLabel("Regional Jawa", "Badan Pemeriksa Keuangan")).toBe("Regional Jawa");
    expect(lokasiLabel("KEPOLISIAN NEGARA REPUBLIK INDONESIA | POLDA KALTARA | RUMKIT BHAYANGKARA TK IV TARAKAN", "Kepolisian Negara")).toBe(
      "POLDA KALTARA · RUMKIT BHAYANGKARA TK IV TARAKAN",
    );
    expect(lokasiLabel("Kementerian Koperasi | Biro SDM;", "Kementerian Koperasi")).toBe("Biro SDM");
  });

  it("memetakan POLDA ke provinsi", () => {
    expect(mapLokasi("KEPOLISIAN NEGARA REPUBLIK INDONESIA | POLDA KALTARA | BIDDOKKES POLDA KALTARA").provinsi).toBe("Kalimantan Utara");
    expect(mapLokasi("KEPOLISIAN NEGARA REPUBLIK INDONESIA | POLDA METRO JAYA | RUMKIT").provinsi).toBe("DKI Jakarta");
  });
});

describe("syarat kritis & prodi mirip", () => {
  it("membersihkan HTML dan mengekstrak syarat kritis", async () => {
    const { cleanDocText, extractSyaratKritis } = await import("@/lib/syarat");
    expect(cleanDocText("<b>Bukti akreditasi</b> BAN-PT")).toBe("Bukti akreditasi BAN-PT");
    const tags = extractSyaratKritis([
      { nama: "Surat pernyataan bermeterai bebas mutasi (tidak mengajukan mutasi)" },
      { nama: "Sertifikat asli TOEFL iBT atau IELTS yang masih berlaku" },
      { nama: "Surat keterangan sehat mencantumkan tinggi badan dan BMI" },
      { nama: "SURAT KETERANGAN CATATAN KEPOLISIAN (SKCK)" },
    ]).map((t) => t.id);
    expect(tags).toEqual(expect.arrayContaining(["e-meterai", "bebas-mutasi", "bahasa", "tinggi-badan", "surat-sehat", "skck"]));
  });

  it("menemukan prodi mirip secara terpisah", async () => {
    const { findSimilarProdi } = await import("@/lib/similar-prodi");
    const make = (slug: string, jenjang: "S-1" | "D-IV", nama: string) => ({
      slug,
      jenjang,
      nama,
      label: `${jenjang} ${nama}`,
      varian: [`${jenjang} ${nama}`],
      totalFormasi: 5,
      totalKuota: 20,
      instansi: ["BPK"],
    });
    const list = [
      make("s1-informatika", "S-1", "INFORMATIKA"),
      make("s1-teknik-informatika", "S-1", "TEKNIK INFORMATIKA"),
      make("s1-ilmu-informatika", "S-1", "ILMU INFORMATIKA"),
      make("d4-informatika", "D-IV", "INFORMATIKA"),
      make("s1-hukum", "S-1", "HUKUM"),
    ];
    const sim = findSimilarProdi(list, list[0]).map((p) => p.slug);
    expect(sim).toEqual(expect.arrayContaining(["s1-teknik-informatika", "s1-ilmu-informatika", "d4-informatika"]));
    expect(sim).not.toContain("s1-hukum");
  });

  it("memakai group_pendidikan sebagai fallback jenjang dan menandai scope persyaratan jabatan/lokasi", async () => {
    const { normalizeFormasi, parseGroupJenjang } = await import("@/lib/normalize");
    expect(parseGroupJenjang(["Diploma IV", "S-1/Sarjana"])).toEqual(["D-IV", "S-1"]);
    const f = normalizeFormasi(
      {
        id: "g1",
        event_id: "e1",
        nama_event: "Seleksi CASN Nasional 2026",
        rekrutmen_id: "r1",
        instansi: "Kementerian Hukum",
        jenis_pengadaan: "CPNS",
        jenis_formasi: "UMUM",
        periode: 1,
        jabatan_kode: "JF1",
        nama_jabatan: "Analis Hukum Ahli Pertama",
        group_pendidikan: "S-1/Sarjana",
        nama_pendidikan: "ILMU HUKUM KONVENSIONAL",
        lokasi_formasi: "Kementerian Hukum",
        is_disabilitas: false,
        jumlah: 5,
        usia_min: 18,
        usia_max: 35,
        jobdesc: null,
        penghasilan_min: 8_000_000,
        penghasilan_max: 12_000_000,
        is_butuh_str: false,
        persyaratan: [
          { nama: "KTP Elektronik", mandatory: 1, jenis_formasi_nama: null, jabatan_id: null, lokasi_formasi_id: null },
          { nama: "Sertifikat TOEFL ITP minimal 500", mandatory: 1, jenis_formasi_nama: null, jabatan_id: "jab-1", lokasi_formasi_id: null },
          { nama: "Surat keterangan domisili", mandatory: 1, jenis_formasi_nama: null, jabatan_id: null, lokasi_formasi_id: "lok-1" },
        ],
      },
      { now: "2026-12-02T00:00:00.000Z" },
    );
    expect(f.prodi[0].jenjang).toBe("S-1");
    expect(f.persyaratan.map((p) => p.scope)).toEqual([null, "jabatan", "lokasi"]);
  });
});
