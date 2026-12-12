import type { BankQuestion } from "./taxonomy";
import type { AttemptRecord } from "./runtime";

export type SubTopicStat = {
  category: BankQuestion["category"];
  subTopic: string;
  total: number;
  maxScore: number;
  earnedScore: number;
  accuracyPct: number;
  avgTimeSec: number;
};

export type MatrixQuadrant = "fast_correct" | "slow_correct" | "fast_wrong" | "slow_wrong";

export type MatrixItem = {
  questionId: string;
  index: number;
  category: BankQuestion["category"];
  subTopic: string;
  timeSpentSec: number;
  score: number;
  quadrant: MatrixQuadrant;
};

export type QualityFlag = {
  questionId: string;
  category: BankQuestion["category"];
  subTopic: string;
  sampleSize: number;
  perfectRatePct: number;
  unresolvedReports: number;
  reason: string;
};

const PACE_THRESHOLD_SEC = 60;

/** Hitung akurasi & rata-rata waktu per sub-topik untuk Radar Kelemahan. */
export function computeSubTopicRadar(attempt: AttemptRecord, questions: BankQuestion[]): SubTopicStat[] {
  const map = new Map<
    string,
    { category: BankQuestion["category"]; subTopic: string; total: number; maxScore: number; earnedScore: number; totalSec: number }
  >();

  for (const q of questions) {
    const ans = attempt.answers[q.id];
    const key = `${q.category}::${q.subTopic}`;
    const cur = map.get(key) ?? {
      category: q.category,
      subTopic: q.subTopic,
      total: 0,
      maxScore: 0,
      earnedScore: 0,
      totalSec: 0,
    };
    cur.total += 1;
    cur.maxScore += 5;
    cur.earnedScore += ans?.score ?? 0;
    cur.totalSec += ans?.timeSpentSec ?? 0;
    map.set(key, cur);
  }

  return [...map.values()]
    .map((v) => ({
      category: v.category,
      subTopic: v.subTopic,
      total: v.total,
      maxScore: v.maxScore,
      earnedScore: v.earnedScore,
      accuracyPct: v.maxScore > 0 ? Math.round((v.earnedScore / v.maxScore) * 100) : 0,
      avgTimeSec: v.total > 0 ? Math.round(v.totalSec / v.total) : 0,
    }))
    .sort((a, b) => a.accuracyPct - b.accuracyPct || b.avgTimeSec - a.avgTimeSec);
}

/** Klasifikasikan tiap soal ke 4 kuadran Time vs Accuracy Matrix. */
export function computeTimeAccuracyMatrix(attempt: AttemptRecord, questions: BankQuestion[]) {
  const items: MatrixItem[] = questions.map((q, idx) => {
    const ans = attempt.answers[q.id];
    const score = ans?.score ?? 0;
    const timeSpentSec = ans?.timeSpentSec ?? 0;
    const isGood = score >= 5;
    const isFast = timeSpentSec <= PACE_THRESHOLD_SEC;
    const quadrant: MatrixQuadrant = isGood
      ? isFast
        ? "fast_correct"
        : "slow_correct"
      : isFast
        ? "fast_wrong"
        : "slow_wrong";
    return {
      questionId: q.id,
      index: idx + 1,
      category: q.category,
      subTopic: q.subTopic,
      timeSpentSec,
      score,
      quadrant,
    };
  });

  const counts = {
    fast_correct: items.filter((i) => i.quadrant === "fast_correct").length,
    slow_correct: items.filter((i) => i.quadrant === "slow_correct").length,
    fast_wrong: items.filter((i) => i.quadrant === "fast_wrong").length,
    slow_wrong: items.filter((i) => i.quadrant === "slow_wrong").length,
  };

  const slowest = [...items].sort((a, b) => b.timeSpentSec - a.timeSpentSec).slice(0, 5);
  return { items, counts, slowest };
}

/** Deteksi otomatis soal bermasalah (terlalu sulit <10%, terlalu mudah >95%, atau banyak laporan). */
export function detectQuestionQualityFlags(
  questions: BankQuestion[],
  attempts: AttemptRecord[],
  reports: { questionId: string; resolved: boolean }[],
): QualityFlag[] {
  const flags: QualityFlag[] = [];
  const repCount = new Map<string, number>();
  for (const r of reports) {
    if (!r.resolved) repCount.set(r.questionId, (repCount.get(r.questionId) ?? 0) + 1);
  }

  for (const q of questions) {
    let sample = 0;
    let perfect = 0;
    for (const a of attempts) {
      const ans = a.answers[q.id];
      if (!ans) continue;
      sample += 1;
      if (ans.score === 5) perfect += 1;
    }
    const unresolvedReports = repCount.get(q.id) ?? 0;
    const rate = sample > 0 ? Math.round((perfect / sample) * 100) : 0;

    const reasons: string[] = [];
    if (unresolvedReports >= 1) reasons.push(`${unresolvedReports} laporan user belum ditinjau`);
    if (sample >= 3 && rate < 10) reasons.push(`Tingkat benar sangat rendah (${rate}%)`);
    if (sample >= 3 && rate > 95) reasons.push(`Terlalu mudah (${rate}% sempurna)`);

    if (reasons.length > 0) {
      flags.push({
        questionId: q.id,
        category: q.category,
        subTopic: q.subTopic,
        sampleSize: sample,
        perfectRatePct: rate,
        unresolvedReports,
        reason: reasons.join(" · "),
      });
    }
  }
  return flags;
}

export function calculateVoucherDiscount(
  voucher: { discountType: "PERCENT" | "FIXED"; value: number; minOrderIdr: number; maxUses: number; usedCount: number; isActive: boolean },
  amountIdr: number,
): { ok: true; discountIdr: number; finalIdr: number } | { ok: false; error: string } {
  if (!voucher.isActive) return { ok: false, error: "Kode voucher sudah tidak aktif." };
  if (voucher.maxUses > 0 && voucher.usedCount >= voucher.maxUses) {
    return { ok: false, error: "Kuota pemakaian kode voucher sudah habis." };
  }
  if (amountIdr < voucher.minOrderIdr) {
    return { ok: false, error: `Minimal transaksi Rp${voucher.minOrderIdr.toLocaleString("id-ID")} untuk voucher ini.` };
  }
  const rawDiscount =
    voucher.discountType === "PERCENT" ? Math.round((amountIdr * voucher.value) / 100) : voucher.value;
  const discountIdr = Math.min(amountIdr, Math.max(0, rawDiscount));
  return { ok: true, discountIdr, finalIdr: Math.max(0, amountIdr - discountIdr) };
}
