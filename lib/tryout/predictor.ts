import pelamarData from "@/data/pelamar.json";

export type SafeZonePrediction = {
  instansiNama: string;
  pelamar: number | null;
  submit: number | null;
  kuota: number | null;
  ratio: number | null;
  updatedLabel: string;
  projectedSkd550: number;
  isProjected: boolean;
  safeScoreMin: number;
  safeScoreMax: number;
  status: "ZONA_AMAN" | "PERBATASAN" | "RAWAN";
  summary: string;
};

function normName(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function findPelamarStats(instansiNama: string | null | undefined) {
  if (!instansiNama) return null;
  const target = normName(instansiNama);
  const found = pelamarData.instansi.find((item) => {
    const n = normName(item.nama);
    return n === target || n.includes(target) || target.includes(n);
  });
  return found ?? null;
}

/**
 * Menghitung estimasi zona aman Top 3× kuota SKB berdasarkan rasio pelamar vs kuota resmi BKN.
 * Bila paket diagnostik starter (< 110 soal), skor diproyeksikan proporsional ke skala 550.
 */
export function predictBknSafeZone(input: {
  scoreTotal: number;
  maxPossibleScore: number;
  passedPg: boolean;
  instansiNama: string | null;
  kuotaInstansi: number | null;
}): SafeZonePrediction {
  const pel = findPelamarStats(input.instansiNama);
  const kuota = input.kuotaInstansi && input.kuotaInstansi > 0 ? input.kuotaInstansi : null;
  const pelamar = pel?.pelamar ?? null;
  const submit = pel?.submit ?? null;
  const exactRatio = pelamar && kuota ? Math.max(1, pelamar / kuota) : null;
  const ratio = exactRatio === null ? null : Math.round(exactRatio);

  // Proyeksi ke skala 550 jika paket diagnostik mini
  const isProjected = input.maxPossibleScore > 0 && input.maxPossibleScore < 550;
  const projectedSkd550 =
    input.maxPossibleScore > 0
      ? Math.min(550, Math.round((input.scoreTotal / input.maxPossibleScore) * 550))
      : input.scoreTotal;

  // Ambang estimasi Top 3× kuota berdasar keketatan persaingan instansi
  let safeScoreMin = 395;
  let safeScoreMax = 415;
  if (ratio !== null) {
    if (ratio >= 80) {
      safeScoreMin = 435;
      safeScoreMax = 455;
    } else if (ratio >= 40) {
      safeScoreMin = 415;
      safeScoreMax = 435;
    } else if (ratio >= 15) {
      safeScoreMin = 395;
      safeScoreMax = 415;
    } else {
      safeScoreMin = 370;
      safeScoreMax = 390;
    }
  } else if (pelamar !== null) {
    if (pelamar >= 80000) {
      safeScoreMin = 420;
      safeScoreMax = 440;
    } else if (pelamar >= 30000) {
      safeScoreMin = 405;
      safeScoreMax = 425;
    }
  }

  let status: SafeZonePrediction["status"] = "RAWAN";
  let summary = "";
  if (!input.passedPg) {
    status = "RAWAN";
    summary = `Belum memenuhi ambang batas (Passing Grade). Fokus amankan PG sub-tes yang kurang terlebih dahulu sebelum mengejar zona aman Top 3× kuota (${safeScoreMin}–${safeScoreMax}).`;
  } else if (projectedSkd550 >= safeScoreMin) {
    status = "ZONA_AMAN";
    summary = `Skormu berada di zona kompetitif Top 3× kuota SKB untuk ${input.instansiNama ?? "target nasional"} (estimasi aman ${safeScoreMin}–${safeScoreMax}). Pertahankan konsistensi & mulai cicil SKB!`;
  } else if (projectedSkd550 >= safeScoreMin - 25) {
    status = "PERBATASAN";
    summary = `Sudah lolos Passing Grade, namun masih di zona perbatasan. Butuh tambahan ~${safeScoreMin - projectedSkd550} poin agar lebih aman masuk peringkat Top 3× kuota SKB.`;
  } else {
    status = "RAWAN";
    summary = `Lolos Passing Grade, tetapi persaingan instansi ini ketat. Gunakan Radar Kelemahan & Buku Salah untuk menaikkan skor menuju target aman ${safeScoreMin}+.`;
  }

  return {
    instansiNama: input.instansiNama ?? "Nasional (Umum)",
    pelamar,
    submit,
    kuota,
    ratio: exactRatio,
    updatedLabel: pelamarData.updatedLabel,
    projectedSkd550,
    isProjected,
    safeScoreMin,
    safeScoreMax,
    status,
    summary,
  };
}
