import type { Formasi } from "@/lib/types";
import type { FaktorPersaingan, StabilitasFormasi } from "@/lib/prediksi/types";
import { clamp, formasiGajiMid } from "@/lib/prediksi/metrics";
import { extractAngkaSyarat, extractSyaratRec } from "@/lib/syarat";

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

export type StructuralEval = {
  indeks: number;
  gravityWeight: number;
  faktor: FaktorPersaingan[];
  stabilitas: StabilitasFormasi;
  hasFisikRequirement: boolean;
  hasHardBarrier: boolean;
};

export function evaluateStructural(f: Formasi, instansiGajiMedian: number): StructuralEval {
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
