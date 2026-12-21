import type { AttemptRecord } from "./runtime";

export type ComputedStreak = {
  lastDate: string;
  streakDays: number;
  todayAnswered: number;
  dailyGoal: number;
};

function toWibDateKey(input: Date | string): string {
  const d = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(d);
}

function prevDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d - 1));
  return dt.toISOString().slice(0, 10);
}

/**
 * Menghitung Daily Streak & jumlah soal dikerjakan hari ini (WIB) dari riwayat Tryout CAT nyata
 * digabung dengan data localStorage lama (jika ada), sehingga streak tidak lagi macet di 0.
 */
export function computeDailyStreak(
  attempts: AttemptRecord[],
  local?: { lastDate?: string; streakDays?: number; todayAnswered?: number; dailyGoal?: number } | null,
): ComputedStreak {
  const today = toWibDateKey(new Date());
  const yesterday = prevDateKey(today);
  const dailyGoal = local?.dailyGoal && local.dailyGoal > 0 ? local.dailyGoal : 10;

  const activeDays = new Set<string>();
  let todayFromAttempts = 0;

  for (const a of attempts) {
    const day = toWibDateKey(a.submittedAt);
    if (!day) continue;
    activeDays.add(day);
    if (day === today) {
      const answeredCount = Object.values(a.answers ?? {}).filter((v) => v && v.selected).length;
      todayFromAttempts += answeredCount > 0 ? answeredCount : Object.keys(a.answers ?? {}).length;
    }
  }

  if (local?.lastDate && (local.todayAnswered ?? 0) > 0) {
    activeDays.add(local.lastDate);
  }

  let streakDays = 0;
  let cursor = activeDays.has(today) ? today : activeDays.has(yesterday) ? yesterday : "";
  while (cursor && activeDays.has(cursor)) {
    streakDays += 1;
    cursor = prevDateKey(cursor);
  }

  const localActive = local?.lastDate === today || local?.lastDate === yesterday;
  if (localActive && (local?.streakDays ?? 0) > streakDays) {
    streakDays = local!.streakDays!;
  }

  const todayFromLocal = local?.lastDate === today ? (local.todayAnswered ?? 0) : 0;
  const todayAnswered = todayFromAttempts + todayFromLocal;

  const lastDate =
    activeDays.size > 0
      ? [...activeDays].sort().at(-1) ?? ""
      : local?.lastDate ?? "";

  return { lastDate, streakDays, todayAnswered, dailyGoal };
}
