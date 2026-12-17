import pelamarData from "@/data/pelamar.json";
import pelamarHistory from "@/data/pelamar-history.json";
import type { Dataset } from "./data";
import { PENDAFTARAN_WINDOW } from "./jadwal";
import { lokasiLabel } from "./card";
import { extractAngkaSyarat, extractSyaratRec } from "./syarat";
import type { Formasi } from "./types";

export type ZonaPersaingan = "LONGGAR" | "SEDANG" | "KETAT" | "SANGAT_KETAT";
export type TingkatKeyakinan = "TINGGI" | "SEDANG" | "LUAS";
export type ArahFaktor = "meringankan" | "memperketat" | "netral";
export type MomentumTren = "LONJAKAN_CEPAT" | "STABIL" | "MELANDAI";
export type StabilitasFormasi = "STABIL" | "SEDANG" | "RAWAN_LONJAKAN";

export type FaktorPersaingan = {
  id: string;
  label: string;
  alasan: string;
  arah: ArahFaktor;
  pengali: number;
};

export type TrenPoint = {
  date: string;
  shortLabel: string;
  pelamar: number;
  submit: number;
  ratio: number;
};

export type AlternatifFormasi = {
  id: string;
  jabatan: string;
  instansi: string;
  instansiSingkatan: string | null;
  instansiLogo: string | null;
  lokasi: string;
  kuota: number;
  estPelamarMin: number;
  estPelamarMax: number;
  estRasioMin: number;
  estRasioMax: number;
  estRasioMid: number;
  zona: ZonaPersaingan;
};

export type PrediksiPersaingan = {
  /** True bila instansi memiliki data resmi BKN di pelamar.json */
  hasBknData: boolean;
  updatedLabel: string;
  updatedAt: string;

  /** Fakta resmi BKN tingkat instansi */
  instansi: {
    nama: string;
    singkatan: string | null;
    logo: string | null;
    totalKuota: number;
    pelamar: number | null;
    submit: number | null;
    persenSubmit: number | null;
    rasio: number | null;
    rasioSubmit: number | null;
    deltaPelamar: number | null;
    deltaRatio: number | null;
    prevLabel: string | null;
    velocityHarian: number | null;
    momentum: MomentumTren;
    proyeksiRasioTutup: number | null;
    sisaHariTutup: number;
    pendaftaranTutup: boolean;
    tren: TrenPoint[];
  };

  /** Estimasi Gravity Allocation khusus formasi ini */
  estimasi: {
    rasioMin: number | null;
    rasioMax: number | null;
    rasioMid: number | null;
    rasioSubmitMid: number | null;
    pelamarMin: number | null;
    pelamarMax: number | null;
    pelamarMid: number | null;
    pelamarSubmitMid: number | null;
    proyeksiPelamarTutupMid: number | null;
    proyeksiRasioTutupMid: number | null;
    /** 0..100: lebih longgar dari X% formasi lain di instansi yang sama */
    lebihLonggarDariPersen: number;
    jumlahFormasiSeinstansi: number;
    indeksStruktural: number;
    zona: ZonaPersaingan;
    stabilitas: StabilitasFormasi;
    keyakinan: TingkatKeyakinan;
    marginPersen: number;
  };

  /** Peluang matematis masuk Top 3× kuota SKB & target SKD */
  skb: {
    slotSkb: number;
    peluangLolosSkbPct: number | null;
    targetSkdMin: number;
    targetSkdMax: number;
  };

  /** Breakdown faktor pembentuk estimasi (transparan) */
  faktor: FaktorPersaingan[];

  /** 1 kalimat kesimpulan lugas yang mudah dipahami user */
  ringkasan: string;

  /** Maks 3 formasi alternatif lintas instansi di prodi & jenjang yang cocok */
  alternatif: AlternatifFormasi[];
};

const MASS_PRODI_PATTERNS = [
  /\bmanajemen\b/i,
  /\bakuntansi\b/i,
  /\bilmu hukum\b|\bhukum\b/i,
  /\bilmu komunikasi\b|\bkomunikasi\b/i,
  /\bpsikologi\b/i,
  /\binformatika\b|\bilmu komputer\b|\bsistem informasi\b|\bteknologi informasi\b/i,
  /\badministrasi publik\b|\badministrasi negara\b|\badministrasi bisnis\b/i,
  /\bilmu pemerintahan\b/i,
  /\bekonomi pembangunan\b|\bilmu ekonomi\b/i,
  /\bkeperawatan\b|\bkesehatan masyarakat\b|\bkebidanan\b/i,
  /\bpgsd\b|\bpendidikan guru sekolah dasar\b|\bpendidikan bahasa inggris\b|\bpendidikan agama islam\b/i,
  /\bteknik sipil\b|\bteknik industri\b|\bteknik elektro\b|\bteknik mesin\b/i,
  /\bagroteknologi\b|\bagribisnis\b/i,
];

const FISIK_JABATAN_RE = /\b(polisi kehutanan|manggala agni|penjaga tahanan|pengaman pemasyarakatan|pemeriksa keimigrasian|pemadam kebakaran|rescuer|pranata pencarian)\b/i;
const GENERIK_JABATAN_RE = /\b(penelaah teknis|pengadministrasi|pengelola layanan|analis kebijakan|analis sumber daya manusia|analis sdm|perencana|arsiparis|auditor|operator layanan)\b/i;
const TEKNIS_SPESIFIK_JABATAN_RE = /\b(pranata komputer|pranata laboratorium|manggala informatika|penerjemah|penguji mutu|statistisi|sandiman|pustakawan|surveyor|inspektur mutu|penata kelola sistem)\b/i;

const JAWA_NON_DKI = new Set(["JAWA BARAT", "JAWA TENGAH", "JAWA TIMUR", "BANTEN", "DI YOGYAKARTA", "DAERAH ISTIMEWA YOGYAKARTA"]);
const WILAYAH_3T = new Set([
  "PAPUA",
  "PAPUA BARAT",
  "PAPUA BARAT DAYA",
  "PAPUA TENGAH",
  "PAPUA PEGUNUNGAN",
  "PAPUA SELATAN",
  "MALUKU",
  "MALUKU UTARA",
  "NUSA TENGGARA TIMUR",
]);

function normName(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}

function round1(v: number) {
  return Math.round(v * 10) / 10;
}

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function formasiGajiMid(f: Formasi): number | null {
  if (f.gaji.min && f.gaji.max) return (f.gaji.min + f.gaji.max) / 2;
  return f.gaji.max ?? f.gaji.min ?? null;
}

export function classifyZona(ratio: number | null, indeksStruktural: number): ZonaPersaingan {
  if (ratio !== null) {
    if (ratio < 10) return "LONGGAR";
    if (ratio < 25) return "SEDANG";
    if (ratio < 60) return "KETAT";
    return "SANGAT_KETAT";
  }
  if (indeksStruktural < 0.78) return "LONGGAR";
  if (indeksStruktural < 1.1) return "SEDANG";
  if (indeksStruktural < 1.45) return "KETAT";
  return "SANGAT_KETAT";
}

function targetSkdFromRatio(ratio: number | null): { min: number; max: number } {
  if (ratio === null) return { min: 395, max: 415 };
  if (ratio >= 80) return { min: 435, max: 455 };
  if (ratio >= 40) return { min: 415, max: 435 };
  if (ratio >= 15) return { min: 395, max: 415 };
  return { min: 370, max: 390 };
}

function detectJenjangMultiplier(f: Formasi): { mult: number; label: string | null; alasan: string | null; isPascasarjana: boolean } {
  const groups = new Set(f.groupPendidikan.map((g) => g.toUpperCase()));
  const raw = (f.pendidikanRaw ?? "").toUpperCase();

  // Gunakan jenjang berpopulasi terluas yang diterima oleh formasi
  if (groups.has("SLTA") || groups.has("SMA") || groups.has("SMK") || /\b(SLTA|SMA|SMK)\b/.test(raw)) {
    return {
      mult: 1.32,
      label: "Jenjang SMA / SLTA",
      alasan: "Kolam lulusan tingkat SLTA sangat besar secara nasional sehingga potensi pelamar lebih tinggi",
      isPascasarjana: false,
    };
  }
  if (groups.has("S-1") || groups.has("D-IV") || groups.has("D-III") || groups.has("D-II") || groups.has("D-I")) {
    return { mult: 1.0, label: null, alasan: null, isPascasarjana: false };
  }
  if (groups.has("PROFESI") || groups.has("SPESIALIS") || /\b(PROFESI|DOKTER|APOTEKER|NERS|SPESIALIS)\b/.test(raw)) {
    return {
      mult: 0.62,
      label: "Jenjang Profesi / Spesialis",
      alasan: "Jumlah lulusan berizin profesi jauh lebih terbatas dibanding lulusan S-1 umum",
      isPascasarjana: true,
    };
  }
  if (groups.has("S-2") || /\bS-?2\b/.test(raw)) {
    return {
      mult: 0.58,
      label: "Jenjang S-2 (Magister)",
      alasan: "Populasi pelamar lulusan S-2 jauh lebih kecil dibanding formasi S-1 di instansi yang sama",
      isPascasarjana: true,
    };
  }
  if (groups.has("S-3") || /\bS-?3\b/.test(raw)) {
    return {
      mult: 0.38,
      label: "Jenjang S-3 (Doktor)",
      alasan: "Kualifikasi doktoral memiliki kolam kandidat yang sangat terbatas",
      isPascasarjana: true,
    };
  }
  return { mult: 1.0, label: null, alasan: null, isPascasarjana: false };
}

type StructuralEval = {
  indeks: number;
  gravityWeight: number;
  faktor: FaktorPersaingan[];
  stabilitas: StabilitasFormasi;
  hasFisikRequirement: boolean;
  hasHardBarrier: boolean;
};

function evaluateStructural(f: Formasi, instansiGajiMedian: number): StructuralEval {
  const faktor: FaktorPersaingan[] = [];

  // 1. Faktor Jenjang Pendidikan (SMA/SLTA vs S-1/D-IV vs Profesi/S-2/S-3)
  const jenjangInfo = detectJenjangMultiplier(f);
  const mJenjang = jenjangInfo.mult;
  if (jenjangInfo.label && jenjangInfo.alasan) {
    faktor.push({
      id: "jenjang",
      label: jenjangInfo.label,
      alasan: jenjangInfo.alasan,
      arah: mJenjang > 1 ? "memperketat" : "meringankan",
      pengali: mJenjang,
    });
  }

  // 2. Lebar pintu prodi (kurva progresif / logaritmik agar tidak datar)
  const prodiCount = f.terbukaSemuaJurusan.includes("SLTA")
    ? f.prodi.filter((p) => !/sederajat/.test(p.slug)).length
    : f.prodi.length;

  let mProdi = 1.0;
  if (f.terbukaSemuaJurusan.length > 0) {
    mProdi = 3.1;
    faktor.push({
      id: "prodi",
      label: "Terbuka semua jurusan",
      alasan: "Pintu pendaftar sangat lebar karena menerima lintas semua jurusan",
      arah: "memperketat",
      pengali: mProdi,
    });
  } else if (prodiCount >= 1) {
    mProdi = clamp(0.42 * Math.pow(prodiCount, 0.44), 0.42, 2.75);
    if (prodiCount === 1) {
      faktor.push({
        id: "prodi",
        label: "Eksklusif 1 prodi",
        alasan: "Persaingan terfokus hanya dari 1 jurusan, tidak rebutan lintas prodi",
        arah: "meringankan",
        pengali: mProdi,
      });
    } else if (prodiCount <= 3) {
      faktor.push({
        id: "prodi",
        label: `Ketat di ${prodiCount} prodi`,
        alasan: `Hanya menerima ${prodiCount} prodi sehingga kolam kompetitor jauh lebih sempit`,
        arah: "meringankan",
        pengali: mProdi,
      });
    } else if (prodiCount >= 9) {
      faktor.push({
        id: "prodi",
        label: `Rebutan ${prodiCount} prodi`,
        alasan:
          prodiCount >= 16
            ? `Pintu prodi sangat lebar (${prodiCount} jurusan), menyerap porsi pelamar jauh lebih besar`
            : `${prodiCount} jurusan dapat melamar formasi yang sama`,
        arah: "memperketat",
        pengali: mProdi,
      });
    }
  }

  // 3. Ukuran kolam prodi (prodi massal vs spesifik)
  let mPopProdi = 1.0;
  if (f.terbukaSemuaJurusan.length === 0 && f.prodi.length > 0) {
    const hasMassProdi = f.prodi.some((p) => MASS_PRODI_PATTERNS.some((re) => re.test(p.label) || re.test(p.raw)));
    if (hasMassProdi) {
      mPopProdi = 1.14;
      if (prodiCount <= 5) {
        faktor.push({
          id: "pop-prodi",
          label: "Prodi berpopulasi besar",
          alasan: "Menerima prodi umum berjumlah lulusan besar (mis. Manajemen/Hukum/TI/dll.)",
          arah: "memperketat",
          pengali: mPopProdi,
        });
      }
    } else if (prodiCount <= 3) {
      mPopProdi = 0.86;
      faktor.push({
        id: "pop-prodi",
        label: "Prodi spesifik / niche",
        alasan: "Kualifikasi prodi relatif spesifik sehingga jumlah lulusannya lebih terbatas",
        arah: "meringankan",
        pengali: mPopProdi,
      });
    }
  }

  // 4. Penghalang masuk presisi (seluruh dokumen wajib dari extractSyaratRec + extractAngkaSyarat)
  const angka = extractAngkaSyarat(f.persyaratan, f.jenisFormasi);
  const recSyarat = extractSyaratRec(f.persyaratan, f.jenisFormasi);
  const wajibSet = new Set(recSyarat.wajib);
  let mSyarat = 1.0;
  const barrierLabels: string[] = [];

  const hasToefl550 = wajibSet.has("toefl-550");
  const hasToefl500 = wajibSet.has("toefl-500");
  const hasToeflGeneric = wajibSet.has("bahasa-inggris");
  const hasToefl = hasToefl550 || hasToefl500 || hasToeflGeneric;

  if (hasToefl550) {
    mSyarat *= 0.48;
    barrierLabels.push("TOEFL ≥ 550 / IELTS ≥ 6");
  } else if (hasToefl500) {
    mSyarat *= 0.56;
    barrierLabels.push("TOEFL ≥ 500 / IELTS ≥ 5,5");
  } else if (hasToeflGeneric) {
    mSyarat *= 0.62;
    barrierLabels.push("Wajib TOEFL / IELTS");
  }

  if (wajibSet.has("bahasa-spanyol") || wajibSet.has("bahasa-prancis")) {
    mSyarat *= 0.45;
    barrierLabels.push("Sertifikat bahasa asing khusus");
  }

  if (
    wajibSet.has("pelaut-keterampilan") ||
    wajibSet.has("bst") ||
    wajibSet.has("ankapin") ||
    wajibSet.has("atkapin")
  ) {
    mSyarat *= 0.42;
    barrierLabels.push("Sertifikat kepelautan (BST/ANKAPIN)");
  }

  if (wajibSet.has("kompetensi-kehutanan")) {
    mSyarat *= 0.48;
    barrierLabels.push("Sertifikat kompetensi karhutla");
  }

  if (f.butuhStr) {
    mSyarat *= 0.68;
    barrierLabels.push("Wajib STR");
  }

  const hasFisik =
    angka.tinggiPria !== null ||
    angka.tinggiWanita !== null ||
    angka.tinggiUmum !== null ||
    wajibSet.has("tinggi-badan") ||
    wajibSet.has("buta-warna") ||
    FISIK_JABATAN_RE.test(f.jabatan.nama);
  if (hasFisik) {
    mSyarat *= 0.52;
    barrierLabels.push("Syarat fisik / tinggi badan");
  }

  if (wajibSet.has("bela-diri")) {
    mSyarat *= 0.65;
    barrierLabels.push("Sertifikat bela diri");
  }

  if (wajibSet.has("belum-menikah")) {
    mSyarat *= 0.8;
    barrierLabels.push("Belum menikah");
  }

  if (angka.ipkMin !== null && angka.ipkMin >= 3.25) {
    mSyarat *= 0.8;
    barrierLabels.push(`IPK ≥ ${angka.ipkMin.toFixed(2).replace(".", ",")}`);
  } else if (angka.ipkMin !== null && angka.ipkMin >= 3.0) {
    mSyarat *= 0.92;
  }

  mSyarat = Math.max(0.28, mSyarat);

  if (barrierLabels.length > 0) {
    faktor.push({
      id: "syarat",
      label: `Syarat penyaring (${barrierLabels.slice(0, 2).join(", ")})`,
      alasan: "Syarat khusus menyaring sebagian besar pelamar di tahap administrasi/fisik",
      arah: "meringankan",
      pengali: mSyarat,
    });
  }

  // 5. Jalur formasi
  let mJalur = 1.0;
  const jf = f.jenisFormasi.toUpperCase();
  const isJalurKhusus = jf !== "UMUM" && jf.length > 0;
  if (jf.includes("DISABILITAS")) {
    mJalur = 0.35;
    faktor.push({
      id: "jalur",
      label: "Jalur Khusus Disabilitas",
      alasan: "Formasi jalur khusus memiliki kolam pelamar yang jauh lebih kecil dari jalur Umum",
      arah: "meringankan",
      pengali: mJalur,
    });
  } else if (jf.includes("CUMLAUDE") || jf.includes("LULUSAN TERBAIK")) {
    mJalur = 0.55;
    faktor.push({
      id: "jalur",
      label: "Jalur Lulusan Terbaik (Cumlaude)",
      alasan: "Menyaring pelamar hanya dari lulusan predikat pujian & kampus/prodi terakreditasi A/Unggul",
      arah: "meringankan",
      pengali: mJalur,
    });
  } else if (isJalurKhusus) {
    mJalur = 0.42;
    faktor.push({
      id: "jalur",
      label: `Jalur Khusus (${f.jenisFormasi})`,
      alasan: "Formasi khusus menyaring peserta sesuai kriteria afirmasi tertentu",
      arah: "meringankan",
      pengali: mJalur,
    });
  }

  // 6. Magnet lokasi
  let mLokasi = 1.0;
  const prov = (f.lokasi.provinsi ?? f.lokasi.provinsiList[0] ?? "").toUpperCase();
  const isPusat =
    prov === "DKI JAKARTA" ||
    (f.lokasi.tipe === "unit" && !prov && /sekretariat|biro|direktorat|pusat|inspektorat|deputi|unit utama/i.test(f.lokasi.nama));

  if (isPusat) {
    mLokasi = 1.15;
    faktor.push({
      id: "lokasi",
      label: "Penempatan Pusat / DKI Jakarta",
      alasan: "Lokasi pusat/Jakarta cenderung menjadi magnet peminat lebih tinggi",
      arah: "memperketat",
      pengali: mLokasi,
    });
  } else if (prov && WILAYAH_3T.has(prov)) {
    mLokasi = 0.78;
    faktor.push({
      id: "lokasi",
      label: "Penempatan Wilayah Timur / 3T",
      alasan: "Penempatan di wilayah Papua/Maluku/NTT umumnya punya rasio pendaftar lebih rendah",
      arah: "meringankan",
      pengali: mLokasi,
    });
  } else if (prov && JAWA_NON_DKI.has(prov)) {
    mLokasi = 1.05;
  } else if (prov) {
    mLokasi = 0.92;
  }

  // 7. Daya tarik gaji relatif terhadap median instansi
  let mGaji = 1.0;
  const gMid = formasiGajiMid(f);
  if (gMid && instansiGajiMedian > 0) {
    const ratioGaji = gMid / instansiGajiMedian;
    if (ratioGaji >= 1.15) {
      mGaji = 1.08;
      faktor.push({
        id: "gaji",
        label: "Rentang gaji di atas rata-rata instansi",
        alasan: "Penghasilan lebih tinggi cenderung menarik minat pendaftar lebih banyak",
        arah: "memperketat",
        pengali: mGaji,
      });
    } else if (ratioGaji <= 0.85) {
      mGaji = 0.92;
    }
  }

  // 8. Tipe jabatan (generik/administrasi vs fungsional teknis spesifik)
  let mJabatan = 1.0;
  if (TEKNIS_SPESIFIK_JABATAN_RE.test(f.jabatan.nama)) {
    mJabatan = 0.85;
    faktor.push({
      id: "jabatan",
      label: "Jabatan fungsional teknis spesifik",
      alasan: "SKB bersifat teknis khusus sehingga pelamar lebih terseleksi dibanding jabatan administrasi umum",
      arah: "meringankan",
      pengali: mJabatan,
    });
  } else if (GENERIK_JABATAN_RE.test(f.jabatan.nama)) {
    mJabatan = 1.22;
    faktor.push({
      id: "jabatan",
      label: "Jabatan administrasi / kebijakan umum",
      alasan: "Jabatan generik cenderung diminati lebih banyak pelamar lintas prodi",
      arah: "memperketat",
      pengali: mJabatan,
    });
  }

  // 9. Efek psikologis kuota (tanpa double-counting dengan elastisitas kuota^0.94)
  let mKuota = 1.0;
  if (f.jumlah === 1) {
    mKuota = 0.88;
    faktor.push({
      id: "kuota",
      label: "Kuota tunggal (1 kursi)",
      alasan: "Sebagian pelamar menghindari kuota 1 sehingga kepadatan per kursi sering sedikit lebih rendah",
      arah: "meringankan",
      pengali: mKuota,
    });
  }

  const rawIndeks = mJenjang * mProdi * mPopProdi * mSyarat * mJalur * mLokasi * mGaji * mJabatan * mKuota;
  const indeks = clamp(rawIndeks, 0.15, 4.5);
  const gravityWeight = Math.pow(Math.max(1, f.jumlah), 0.94) * indeks;

  // Stabilitas jelang penutupan (last-minute surge risk)
  const hasHardBarrier = hasToefl || f.butuhStr || hasFisik || mSyarat <= 0.65;
  const isWideProdi = f.terbukaSemuaJurusan.length > 0 || prodiCount >= 10;
  let stabilitas: StabilitasFormasi = "SEDANG";
  if (isJalurKhusus || jenjangInfo.isPascasarjana) {
    stabilitas = "STABIL";
  } else if (isWideProdi) {
    stabilitas = hasHardBarrier ? "SEDANG" : "RAWAN_LONJAKAN";
  } else if ((prodiCount >= 1 && prodiCount <= 3) || hasHardBarrier) {
    stabilitas = "STABIL";
  }

  faktor.sort((a, b) => Math.abs(Math.log(b.pengali)) - Math.abs(Math.log(a.pengali)));

  return { indeks, gravityWeight, faktor, stabilitas, hasFisikRequirement: hasFisik, hasHardBarrier };
}

type InstansiModelCache = {
  totalKuota: number;
  sumWeight: number;
  pelamar: number | null;
  submit: number | null;
  rasioInstansi: number | null;
  rasioSubmitInstansi: number | null;
  persenSubmit: number | null;
  deltaPelamar: number | null;
  deltaRatio: number | null;
  prevLabel: string | null;
  velocityHarian: number | null;
  momentum: MomentumTren;
  proyeksiRasioTutup: number | null;
  tren: TrenPoint[];
  formasiCount: number;
  byFormasiId: Map<
    string,
    {
      eval: StructuralEval;
      estPelamarMid: number | null;
      estSubmitMid: number | null;
      estRasioMid: number | null;
      estSubmitRasioMid: number | null;
      lebihLonggarDariPersen: number;
    }
  >;
};

type GlobalPrediksiCache = {
  key: string;
  instansiMap: Map<string, InstansiModelCache>;
  byProdiSlug: Map<string, Formasi[]>;
};

const globalForPrediksi = globalThis as unknown as { __prediksiCache?: GlobalPrediksiCache };

function findPelamarEntry(instansiNama: string) {
  const target = normName(instansiNama);
  return (
    pelamarData.instansi.find((item) => {
      const n = normName(item.nama);
      return n === target || n.includes(target) || target.includes(n);
    }) ?? null
  );
}

function buildInstansiTren(instansiNama: string, totalKuota: number): {
  tren: TrenPoint[];
  deltaPelamar: number | null;
  deltaRatio: number | null;
  prevLabel: string | null;
  velocityHarian: number | null;
  accelFactor: number;
  momentum: MomentumTren;
} {
  const target = normName(instansiNama);
  const points: (TrenPoint & { ts: number })[] = [];

  for (const snap of pelamarHistory.snapshots) {
    const row = snap.instansi.find((item) => {
      const n = normName(item.nama);
      return n === target || n.includes(target) || target.includes(n);
    });
    if (!row) continue;
    points.push({
      date: snap.date,
      shortLabel: snap.shortLabel,
      pelamar: row.pelamar,
      submit: row.submit,
      ratio: totalKuota > 0 ? round1(row.pelamar / totalKuota) : 0,
      ts: Date.parse(snap.updatedAt),
    });
  }

  let deltaPelamar: number | null = null;
  let deltaRatio: number | null = null;
  let prevLabel: string | null = null;
  let velocityHarian: number | null = null;
  let accelFactor = 1.08;
  let momentum: MomentumTren = "STABIL";

  if (points.length >= 2) {
    const last = points[points.length - 1];
    const prev = points[points.length - 2];
    deltaPelamar = last.pelamar - prev.pelamar;
    deltaRatio = totalKuota > 0 ? round1((last.pelamar - prev.pelamar) / totalKuota) : null;
    prevLabel = prev.shortLabel;

    const latestDays = Math.max(0.25, (last.ts - prev.ts) / (1000 * 60 * 60 * 24));
    const latestRate = Math.max(0, (last.pelamar - prev.pelamar) / latestDays);

    if (points.length >= 3) {
      const prev2 = points[points.length - 3];
      const prevDays = Math.max(0.25, (prev.ts - prev2.ts) / (1000 * 60 * 60 * 24));
      const prevRate = Math.max(1, (prev.pelamar - prev2.pelamar) / prevDays);

      // Laju tertimbang (bobot 2 untuk interval terbaru, 1 untuk interval sebelumnya)
      velocityHarian = Math.round((latestRate * 2 + prevRate) / 3);

      // Akselerasi nyata per instansi
      const accelRatio = clamp(latestRate / prevRate, 0.7, 1.5);
      accelFactor = clamp(0.95 + (accelRatio - 1) * 0.45, 0.88, 1.32);

      if (accelRatio >= 1.18) {
        momentum = "LONJAKAN_CEPAT";
      } else if (accelRatio <= 0.88) {
        momentum = "MELANDAI";
      } else {
        momentum = "STABIL";
      }
    } else {
      velocityHarian = Math.round(latestRate);
    }
  }

  return {
    tren: points.map(({ date, shortLabel, pelamar, submit, ratio }) => ({ date, shortLabel, pelamar, submit, ratio })),
    deltaPelamar,
    deltaRatio,
    prevLabel,
    velocityHarian,
    accelFactor,
    momentum,
  };
}

function getOrBuildCache(ds: Dataset): {
  instansiMap: Map<string, InstansiModelCache>;
  byProdiSlug: Map<string, Formasi[]>;
} {
  const key = `v2.3|${ds.hash ?? "none"}|${pelamarData.updatedAt}|${pelamarHistory.snapshots.length}`;
  if (globalForPrediksi.__prediksiCache?.key === key) {
    return {
      instansiMap: globalForPrediksi.__prediksiCache.instansiMap,
      byProdiSlug: globalForPrediksi.__prediksiCache.byProdiSlug,
    };
  }

  const byInstansi = new Map<string, Formasi[]>();
  const byProdiSlug = new Map<string, Formasi[]>();
  for (const f of ds.list) {
    const arr = byInstansi.get(f.instansi.slug);
    if (arr) arr.push(f);
    else byInstansi.set(f.instansi.slug, [f]);

    for (const p of f.prodi) {
      const pArr = byProdiSlug.get(p.slug);
      if (pArr) pArr.push(f);
      else byProdiSlug.set(p.slug, [f]);
    }
  }

  const updatedTs = Date.parse(pelamarData.updatedAt);
  const endTs = PENDAFTARAN_WINDOW.end.getTime();
  const sisaHari = Math.max(0, (endTs - updatedTs) / (1000 * 60 * 60 * 24));

  const instansiMap = new Map<string, InstansiModelCache>();

  for (const [slug, list] of byInstansi.entries()) {
    const instansiNama = list[0].instansi.nama;
    const totalKuota = list.reduce((s, f) => s + Math.max(0, f.jumlah), 0);
    const gajiVals = list.map(formasiGajiMid).filter((v): v is number => v !== null && v > 0);
    const gajiMed = median(gajiVals);

    const pelEntry = findPelamarEntry(instansiNama);
    const pelamar = pelEntry?.pelamar ?? null;
    const submit = pelEntry?.submit ?? null;
    const rasioInstansi = pelamar !== null && totalKuota > 0 ? pelamar / totalKuota : null;
    const rasioSubmitInstansi = submit !== null && totalKuota > 0 ? submit / totalKuota : null;
    const persenSubmit = pelamar && submit !== null ? (submit / pelamar) * 100 : null;

    const { tren, deltaPelamar, deltaRatio, prevLabel, velocityHarian, accelFactor, momentum } = buildInstansiTren(
      instansiNama,
      totalKuota,
    );

    let proyeksiRasioTutup: number | null = null;
    if (pelamar !== null && totalKuota > 0) {
      if (sisaHari <= 0 || velocityHarian === null) {
        proyeksiRasioTutup = pelamar / totalKuota;
      } else {
        const projectedPelamar = Math.min(pelamar * 1.65, pelamar + velocityHarian * sisaHari * accelFactor);
        proyeksiRasioTutup = projectedPelamar / totalKuota;
      }
    }

    const evals = list.map((f) => ({ f, ev: evaluateStructural(f, gajiMed) }));
    const sumWeight = evals.reduce((s, x) => s + x.ev.gravityWeight, 0);

    const computed = evals.map(({ f, ev }) => {
      const share = sumWeight > 0 ? ev.gravityWeight / sumWeight : 0;
      const kuota = Math.max(1, f.jumlah);
      const estPelamarMid = pelamar !== null ? pelamar * share : null;
      const estSubmitMid = submit !== null ? submit * share : null;
      const estRasioMid = estPelamarMid !== null ? estPelamarMid / kuota : null;
      const estSubmitRasioMid = estSubmitMid !== null ? estSubmitMid / kuota : null;
      return { f, ev, estPelamarMid, estSubmitMid, estRasioMid, estSubmitRasioMid };
    });

    const scoreArr = computed.map((c) => c.estRasioMid ?? c.ev.indeks).sort((a, b) => a - b);
    const byFormasiId = new Map<string, InstansiModelCache["byFormasiId"] extends Map<string, infer V> ? V : never>();

    for (const c of computed) {
      const val = c.estRasioMid ?? c.ev.indeks;
      const strictlyHigher = scoreArr.filter((x) => x > val).length;
      const lebihLonggarDariPersen = scoreArr.length > 1 ? Math.round((strictlyHigher / (scoreArr.length - 1)) * 100) : 50;
      byFormasiId.set(c.f.id, {
        eval: c.ev,
        estPelamarMid: c.estPelamarMid,
        estSubmitMid: c.estSubmitMid,
        estRasioMid: c.estRasioMid,
        estSubmitRasioMid: c.estSubmitRasioMid,
        lebihLonggarDariPersen,
      });
    }

    instansiMap.set(slug, {
      totalKuota,
      sumWeight,
      pelamar,
      submit,
      rasioInstansi,
      rasioSubmitInstansi,
      persenSubmit,
      deltaPelamar,
      deltaRatio,
      prevLabel,
      velocityHarian,
      momentum,
      proyeksiRasioTutup,
      tren,
      formasiCount: list.length,
      byFormasiId,
    });
  }

  globalForPrediksi.__prediksiCache = { key, instansiMap, byProdiSlug };
  return { instansiMap, byProdiSlug };
}

function getConfidence(formasiCount: number): { keyakinan: TingkatKeyakinan; marginPersen: number } {
  if (formasiCount <= 30) return { keyakinan: "TINGGI", marginPersen: 15 };
  if (formasiCount <= 250) return { keyakinan: "SEDANG", marginPersen: 22 };
  return { keyakinan: "LUAS", marginPersen: 28 };
}

function buildRingkasan(input: {
  hasBknData: boolean;
  rasioMid: number | null;
  rasioInstansi: number | null;
  instansiShort: string;
  faktor: FaktorPersaingan[];
}): string {
  const topMeringankan = input.faktor.find((x) => x.arah === "meringankan");
  const topMemperketat = input.faktor.find((x) => x.arah === "memperketat");

  if (!input.hasBknData || input.rasioMid === null || input.rasioInstansi === null) {
    if (topMeringankan) {
      return `Dari struktur formasi, peluang terbantu oleh ${topMeringankan.label.toLowerCase()}. Pantau terus pembaruan pelamar resmi BKN.`;
    }
    return "Ringkasan disusun dari profil struktural formasi sambil menunggu rilis statistik pelamar resmi BKN untuk instansi ini.";
  }

  const ratioStr = input.rasioMid.toFixed(1).replace(".", ",");
  const instStr = input.rasioInstansi.toFixed(1).replace(".", ",");

  if (input.rasioMid < input.rasioInstansi * 0.85) {
    const sebab = topMeringankan ? ` terutama karena ${topMeringankan.label.toLowerCase()}` : "";
    return `Diperkirakan lebih longgar (~${ratioStr} pelamar/kursi) dibanding rata-rata ${input.instansiShort} (${instStr}×)${sebab}.`;
  }
  if (input.rasioMid > input.rasioInstansi * 1.15) {
    const sebab = topMemperketat ? ` dipicu oleh ${topMemperketat.label.toLowerCase()}` : "";
    return `Diperkirakan lebih padat (~${ratioStr} pelamar/kursi) dibanding rata-rata ${input.instansiShort} (${instStr}×)${sebab}.`;
  }
  return `Kepadatan diperkirakan sejalan dengan rata-rata ${input.instansiShort} (~${ratioStr} vs ${instStr} pelamar/kursi).`;
}

/**
 * Menghitung analisis & informasi persaingan murni berbasis data resmi BKN
 * (Gravity Allocation Model + akselerasi tren historis + 8 faktor struktural).
 */
export function getPrediksiFormasi(ds: Dataset, f: Formasi): PrediksiPersaingan {
  const { instansiMap: cache, byProdiSlug } = getOrBuildCache(ds);
  const instCache = cache.get(f.instansi.slug);
  const entry = instCache?.byFormasiId.get(f.id);

  const hasBknData = Boolean(instCache && instCache.pelamar !== null && instCache.rasioInstansi !== null);
  const formasiCount = instCache?.formasiCount ?? 1;
  const { keyakinan, marginPersen } = getConfidence(formasiCount);
  const margin = marginPersen / 100;

  const estRasioMid = entry?.estRasioMid ?? null;
  const estPelamarMid = entry?.estPelamarMid ?? null;
  const estSubmitMid = entry?.estSubmitMid ?? null;
  const estSubmitRasioMid = entry?.estSubmitRasioMid ?? null;
  const indeksStruktural = entry?.eval.indeks ?? 1;
  const faktor = entry?.eval.faktor ?? [];
  const stabilitas = entry?.eval.stabilitas ?? "SEDANG";
  const lebihLonggarDariPersen = entry?.lebihLonggarDariPersen ?? 50;

  const rasioMin = estRasioMid !== null ? Math.max(0.5, round1(estRasioMid * (1 - margin))) : null;
  const rasioMax = estRasioMid !== null ? Math.max(rasioMin ?? 1, round1(estRasioMid * (1 + margin))) : null;
  const pelamarMin = estPelamarMid !== null ? Math.max(1, Math.round(estPelamarMid * (1 - margin))) : null;
  const pelamarMax = estPelamarMid !== null ? Math.max(pelamarMin ?? 1, Math.round(estPelamarMid * (1 + margin))) : null;

  const growthMultiplier =
    instCache && instCache.rasioInstansi && instCache.proyeksiRasioTutup
      ? instCache.proyeksiRasioTutup / instCache.rasioInstansi
      : 1;
  const proyeksiRasioTutupMid = estRasioMid !== null ? round1(estRasioMid * growthMultiplier) : null;
  const proyeksiPelamarTutupMid = estPelamarMid !== null ? Math.max(1, Math.round(estPelamarMid * growthMultiplier)) : null;

  const zona = classifyZona(estRasioMid, indeksStruktural);

  const slotSkb = Math.max(1, f.jumlah) * 3;
  const peluangLolosSkbPct =
    estPelamarMid !== null && estPelamarMid > 0 ? Math.min(100, round1((slotSkb / estPelamarMid) * 100)) : null;
  const skdBand = targetSkdFromRatio(estRasioMid ?? instCache?.rasioInstansi ?? null);

  const updatedTs = Date.parse(pelamarData.updatedAt);
  const endTs = PENDAFTARAN_WINDOW.end.getTime();
  const pendaftaranTutup = Date.now() > endTs;
  const sisaHariTutup = Math.max(0, Math.ceil((endTs - updatedTs) / (1000 * 60 * 60 * 24)));

  // Cari hingga 3 alternatif relevan & terdiversifikasi via index byProdiSlug (O(k) cepat di VPS)
  const alternatif: AlternatifFormasi[] = [];
  if (hasBknData && estRasioMid !== null && estRasioMid >= 6 && f.prodi.length > 0) {
    const currentGroups = new Set(f.groupPendidikan.map((g) => g.toUpperCase()));
    const currentIsUmum = f.jenisFormasi.toUpperCase() === "UMUM";
    const currentNeedsFisik = entry?.eval.hasFisikRequirement ?? false;
    const currentNeedsStr = f.butuhStr;

    const seenCandidateIds = new Set<string>([f.id]);
    const candidates: (AlternatifFormasi & { sameInstansi: boolean })[] = [];
    for (const p of f.prodi) {
      const bucket = byProdiSlug.get(p.slug);
      if (!bucket) continue;
      for (const other of bucket) {
        if (seenCandidateIds.has(other.id)) continue;
        seenCandidateIds.add(other.id);
        if (currentIsUmum && other.jenisFormasi.toUpperCase() !== "UMUM") continue;
        if (currentGroups.size > 0 && !other.groupPendidikan.some((g) => currentGroups.has(g.toUpperCase()))) continue;
        // Jangan rekomendasikan formasi wajib STR untuk formasi non-STR
        if (!currentNeedsStr && other.butuhStr) continue;

        const oInst = cache.get(other.instansi.slug);
        const oEntry = oInst?.byFormasiId.get(other.id);
        if (!oInst || !oEntry || oEntry.estRasioMid === null) continue;
        // Jangan rekomendasikan formasi tes fisik / Polhut / Manggala Agni untuk formasi non-fisik
        if (!currentNeedsFisik && oEntry.eval.hasFisikRequirement) continue;
        if (oEntry.estRasioMid >= estRasioMid * 0.85) continue;

        const oConf = getConfidence(oInst.formasiCount);
        const om = oConf.marginPersen / 100;
        const oPelMid = oEntry.estPelamarMid ?? Math.round(oEntry.estRasioMid * Math.max(1, other.jumlah));
        candidates.push({
          id: other.id,
          jabatan: other.jabatan.nama,
          instansi: other.instansi.nama,
          instansiSingkatan: other.instansi.singkatan ?? null,
          instansiLogo: other.instansi.logo ?? null,
          lokasi: lokasiLabel(other.lokasi.nama, other.instansi.nama),
          kuota: other.jumlah,
          estPelamarMin: Math.max(1, Math.round(oPelMid * (1 - om))),
          estPelamarMax: Math.max(1, Math.round(oPelMid * (1 + om))),
          estRasioMin: Math.max(0.5, round1(oEntry.estRasioMid * (1 - om))),
          estRasioMax: round1(oEntry.estRasioMid * (1 + om)),
          estRasioMid: round1(oEntry.estRasioMid),
          zona: classifyZona(oEntry.estRasioMid, oEntry.eval.indeks),
          sameInstansi: other.instansi.slug === f.instansi.slug,
        });
      }
    }

    candidates.sort((a, b) => a.estRasioMid - b.estRasioMid || b.kuota - a.kuota);

    // Diversifikasi: maksimal 1 alternatif per instansi agar user melihat opsi lintas instansi
    const usedInstansi = new Set<string>();
    for (const c of candidates) {
      if (usedInstansi.has(c.instansi)) continue;
      usedInstansi.add(c.instansi);
      alternatif.push({
        id: c.id,
        jabatan: c.jabatan,
        instansi: c.instansi,
        instansiSingkatan: c.instansiSingkatan,
        instansiLogo: c.instansiLogo,
        lokasi: c.lokasi,
        kuota: c.kuota,
        estPelamarMin: c.estPelamarMin,
        estPelamarMax: c.estPelamarMax,
        estRasioMin: c.estRasioMin,
        estRasioMax: c.estRasioMax,
        estRasioMid: c.estRasioMid,
        zona: c.zona,
      });
      if (alternatif.length >= 3) break;
    }
  }

  const ringkasan = buildRingkasan({
    hasBknData,
    rasioMid: estRasioMid,
    rasioInstansi: instCache?.rasioInstansi ?? null,
    instansiShort: f.instansi.singkatan || f.instansi.nama,
    faktor,
  });

  return {
    hasBknData,
    updatedLabel: pelamarData.updatedLabel,
    updatedAt: pelamarData.updatedAt,
    instansi: {
      nama: f.instansi.nama,
      singkatan: f.instansi.singkatan ?? null,
      logo: f.instansi.logo ?? null,
      totalKuota: instCache?.totalKuota ?? f.jumlah,
      pelamar: instCache?.pelamar ?? null,
      submit: instCache?.submit ?? null,
      persenSubmit: instCache?.persenSubmit !== null && instCache?.persenSubmit !== undefined ? round1(instCache.persenSubmit) : null,
      rasio: instCache?.rasioInstansi !== null && instCache?.rasioInstansi !== undefined ? round1(instCache.rasioInstansi) : null,
      rasioSubmit:
        instCache?.rasioSubmitInstansi !== null && instCache?.rasioSubmitInstansi !== undefined
          ? round1(instCache.rasioSubmitInstansi)
          : null,
      deltaPelamar: instCache?.deltaPelamar ?? null,
      deltaRatio: instCache?.deltaRatio ?? null,
      prevLabel: instCache?.prevLabel ?? null,
      velocityHarian: instCache?.velocityHarian ?? null,
      momentum: instCache?.momentum ?? "STABIL",
      proyeksiRasioTutup:
        instCache?.proyeksiRasioTutup !== null && instCache?.proyeksiRasioTutup !== undefined
          ? round1(instCache.proyeksiRasioTutup)
          : null,
      sisaHariTutup,
      pendaftaranTutup,
      tren: instCache?.tren ?? [],
    },
    estimasi: {
      rasioMin,
      rasioMax,
      rasioMid: estRasioMid !== null ? round1(estRasioMid) : null,
      rasioSubmitMid: estSubmitRasioMid !== null ? round1(estSubmitRasioMid) : null,
      pelamarMin,
      pelamarMax,
      pelamarMid: estPelamarMid !== null ? Math.round(estPelamarMid) : null,
      pelamarSubmitMid: estSubmitMid !== null ? Math.max(1, Math.round(estSubmitMid)) : null,
      proyeksiPelamarTutupMid,
      proyeksiRasioTutupMid,
      lebihLonggarDariPersen,
      jumlahFormasiSeinstansi: formasiCount,
      indeksStruktural: round1(indeksStruktural),
      zona,
      stabilitas,
      keyakinan,
      marginPersen,
    },
    skb: {
      slotSkb,
      peluangLolosSkbPct,
      targetSkdMin: skdBand.min,
      targetSkdMax: skdBand.max,
    },
    faktor,
    ringkasan,
    alternatif,
  };
}
