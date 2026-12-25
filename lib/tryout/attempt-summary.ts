import type { AttemptRecord } from "./runtime";

/** Hasil tanpa jawaban per soal, cukup untuk daftar dan grafik di dashboard. */
export type AttemptSummary = Omit<AttemptRecord, "answers"> & { questionCount: number; answeredCount: number };

export function summarizeAttempt({ answers, ...attempt }: AttemptRecord): AttemptSummary {
  const list = Object.values(answers ?? {});
  return { ...attempt, questionCount: list.length, answeredCount: list.filter((a) => a?.selected).length };
}
