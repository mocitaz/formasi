import { isStandardSkd } from "@/components/dashboard/recommendation";
import { skdChecks } from "@/components/dashboard/useDashboardProgress";
import { summarizeAttempt } from "@/lib/tryout/attempt-summary";
import type { SubTopicStat } from "@/lib/tryout/analytics";
import type { SafeZonePrediction } from "@/lib/tryout/predictor";
import type { AttemptRecord } from "@/lib/tryout/runtime";
import { FAIL, INK, PASS } from "./sheet";

export type CardRank = { position: number; total: number } | null;

export type ResultInput = {
  attempt: AttemptRecord;
  title: string;
  rank?: CardRank;
  /** Hanya untuk rapor. */
  topics?: SubTopicStat[];
  prediction?: SafeZonePrediction | null;
};

export type ScoreRow = { label: string; name: string; value: string; of?: string; ratio: number; /** Skor maksimal subtes. */ full?: number; mark?: number; ok?: boolean; note?: string };

const TRACK: Record<AttemptRecord["jalurKebutuhan"], string> = {
  UMUM: "Kebutuhan Umum", CUMLAUDE: "Cumlaude", DISABILITAS: "Disabilitas", PAPUA: "Putra/Putri Papua", DIASPORA: "Diaspora",
};
const SUBTESTS = [["TWK", "Wawasan Kebangsaan", 150], ["TIU", "Intelegensia Umum", 175], ["TKP", "Karakteristik Pribadi", 225]] as const;

export function durationLabel(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  return [s >= 60 && `${Math.floor(s / 60)} menit`, (s < 60 || s % 60 > 0) && `${s % 60} detik`].filter(Boolean).join(" ");
}

const decimal = (value: number) => value.toFixed(1).replace(".", ",");

/** Semua angka dan teks hasil yang dipakai kartu skor, sertifikat, dan rapor, supaya ketiganya selalu sama. */
export function describeResult({ attempt, title, rank = null }: ResultInput) {
  const summary = summarizeAttempt(attempt);
  const isSkb = attempt.examType === "SKB" || (attempt.scoreSkb ?? 0) > 0;
  const standard = isStandardSkd(summary);
  const count = summary.questionCount;
  const max = count ? count * 5 : isSkb ? 500 : 550;
  const score = isSkb ? (attempt.scoreSkb ?? attempt.scoreTotal) : attempt.scoreTotal;
  const correct = Object.values(attempt.answers).filter((a) => a?.score === 5).length;
  const blank = count - summary.answeredCount;
  const scores: Record<string, number> = { TWK: attempt.scoreTwk, TIU: attempt.scoreTiu, TKP: attempt.scoreTkp };
  const checks = standard ? skdChecks(summary, attempt.jalurKebutuhan) : [];
  // Jalur khusus dinilai dari skor total dan TIU; ambang total ditulis di bawah skor
  const totalCheck = checks.find((c) => c.code === "TOTAL");
  const rows: ScoreRow[] = isSkb
    ? [
        { label: "Skala 100", name: "Nilai konversi", value: decimal((score / max) * 100), of: "100", ratio: score / max },
        { label: "Bobot 60%", name: "Sumbangan ke nilai akhir", value: decimal((score / max) * 60), of: "60", ratio: score / max },
        { label: "Soal tepat", name: "Jawaban bernilai penuh", value: String(correct), of: String(count), ratio: correct / Math.max(1, count) },
      ]
    : SUBTESTS.map(([code, name, full]) => {
        const check = checks.find((c) => c.code === code);
        const value = scores[code];
        return check
          ? { label: code, name, value: String(value), of: String(check.pg), ratio: value / full, full, mark: check.pg / full, ok: check.ok, note: check.ok ? "Lolos" : `Kurang ${check.pg - value}` }
          : { label: code, name, value: String(value), ratio: value / full, full };
      });
  const status = isSkb ? "Simulasi SKB selesai" : !standard ? "Latihan SKD selesai" : attempt.passedPg ? "Lolos ambang batas" : "Belum lolos ambang batas";
  const passed = isSkb || !standard ? null : attempt.passedPg;
  return {
    isSkb, standard, count, max, score, correct, blank, rows, rank, status, passed,
    wrong: count - correct - blank,
    statusColor: passed === null ? INK : passed ? PASS : FAIL,
    totalNote: totalCheck ? `Ambang total ${totalCheck.pg}` : null,
    name: attempt.userName.trim() || "Peserta",
    title: title.replace(/\s*\(Gratis\)$/, ""),
    kind: isSkb ? "Seleksi Kompetensi Bidang" : "Seleksi Kompetensi Dasar",
    date: new Date(attempt.submittedAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }),
    duration: durationLabel(attempt.durationSec),
    instansi: attempt.instansiNama?.trim() || "Nasional",
    track: TRACK[attempt.jalurKebutuhan] ?? attempt.jalurKebutuhan,
    number: `PC/${isSkb ? "SKB" : "SKD"}-2026/${attempt.id.replace(/[^a-zA-Z0-9]/g, "").slice(-8).toUpperCase()}`,
  };
}

export type Result = ReturnType<typeof describeResult>;

/** "Rapor - Tryout SKD 02 HOTS Campuran - Peserta Demo.pdf": terbaca, dan aman di semua sistem. */
export function fileName(kind: "Rapor" | "Sertifikat" | "Kartu Skor", title: string, name: string, extension: "pdf" | "png") {
  const clean = (value: string, max: number) =>
    value.replace(/\s*\(Gratis\)$/, "").replace(/&/g, "dan").replace(/[^\p{L}\p{M}\p{N}\s.'-]/gu, " ").replace(/\s+-\s+/g, " ").replace(/\s+/g, " ").trim().slice(0, max).replace(/[\s.]+$/, "");
  return `${[kind, clean(title, 70), clean(name, 40)].filter(Boolean).join(" - ")}.${extension}`;
}
