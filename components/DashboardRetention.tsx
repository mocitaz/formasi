"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarClock, Flame, Megaphone, TrendingUp } from "lucide-react";
import type { AttemptRecord, DashboardAnnouncement } from "@/lib/tryout/runtime";
import type { DailyStreakData } from "./InteractiveDrill";

const STREAK_KEY_PREFIX = "formasi_daily_streak_v1";

// Estimasi jadwal SKD & SKB CASN 2026 untuk countdown retensi
const SKD_TARGET_DATE = new Date("2027-01-18T08:00:00+07:00");
const SKB_TARGET_DATE = new Date("2027-02-22T08:00:00+07:00");

function daysUntil(target: Date): number {
  return Math.max(0, Math.ceil((target.getTime() - Date.now()) / 86400_000));
}

export function DashboardRetention({
  announcement,
  attempts,
  storageScope = "guest",
}: {
  announcement: DashboardAnnouncement;
  attempts: AttemptRecord[];
  storageScope?: string;
}) {
  const [streak, setStreak] = useState<DailyStreakData>({
    lastDate: "",
    streakDays: 0,
    todayAnswered: 0,
    dailyGoal: 10,
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(`${STREAK_KEY_PREFIX}:${storageScope}`);
      if (raw) {
        const parsed = JSON.parse(raw) as DailyStreakData;
        const today = new Date().toISOString().slice(0, 10);
        setStreak({
          ...parsed,
          todayAnswered: parsed.lastDate === today ? parsed.todayAnswered : 0,
        });
      }
    } catch {
      /* abaikan */
    }
  }, [storageScope]);

  const skdDays = useMemo(() => daysUntil(SKD_TARGET_DATE), []);
  const skbDays = useMemo(() => daysUntil(SKB_TARGET_DATE), []);

  const trendPoints = useMemo(() => [...attempts].slice(0, 8).reverse(), [attempts]);
  const maxScore = Math.max(550, ...trendPoints.map((a) => a.scoreTotal));
  const avgScore = trendPoints.length
    ? Math.round(trendPoints.reduce((acc, a) => acc + a.scoreTotal, 0) / trendPoints.length)
    : 0;
  const dailyPct = Math.min(100, Math.round((streak.todayAnswered / Math.max(1, streak.dailyGoal)) * 100));

  return (
    <div className="space-y-5">
      {/* Banner Pengumuman dari Admin Panel */}
      {announcement.isActive && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-red-200/80 bg-gradient-to-r from-red-50 via-white to-amber-50/70 px-5 py-4">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#DC2626] text-white">
              <Megaphone aria-hidden className="size-4" />
            </span>
            <div>
              <p className="text-[14px] font-semibold text-ink">{announcement.title}</p>
              <p className="mt-0.5 text-[12.5px] text-muted">{announcement.message}</p>
            </div>
          </div>
          <Link
            href={announcement.ctaHref}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-ink px-4 text-[12.5px] font-semibold text-white hover:bg-ink/85"
          >
            {announcement.ctaLabel} <ArrowRight aria-hidden className="size-3.5" />
          </Link>
        </div>
      )}

      {/* Daily Streak + Countdown SKD/SKB */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-[24px] border border-[#EDEDF0] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#DC2626]">
              <Flame aria-hidden className="size-4" /> Daily Streak
            </span>
            <span className="text-[11.5px] font-medium text-muted">Target {streak.dailyGoal} soal/hari</span>
          </div>
          <p className="mt-2 text-[28px] font-bold tracking-[-0.03em] text-ink tabular-nums">
            {streak.streakDays} <span className="text-[14px] font-medium text-muted">hari beruntun</span>
          </p>
          <div className="mt-3">
            <div className="flex justify-between text-[11.5px] text-muted tabular-nums">
              <span>Hari ini: {streak.todayAnswered}/{streak.dailyGoal} soal</span>
              <span className="font-semibold text-ink">{dailyPct}%</span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F0F0F3]">
              <div className="h-full rounded-full bg-[#DC2626] transition-all" style={{ width: `${Math.max(4, dailyPct)}%` }} />
            </div>
          </div>
          <Link href="/latihan" className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-[#DC2626] hover:underline">
            Lanjutkan Mini-Drill hari ini →
          </Link>
        </div>

        <div className="rounded-[24px] border border-[#EDEDF0] bg-white p-5">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-ink">
            <CalendarClock aria-hidden className="size-4 text-emerald-600" /> Countdown SKD 2026
          </div>
          <p className="mt-2 text-[32px] font-bold tracking-[-0.04em] text-ink tabular-nums">
            H-{skdDays}
          </p>
          <p className="mt-1 text-[12px] text-muted">Estimasi pelaksanaan SKD CAT BKN · Target 2× Tryout/minggu</p>
        </div>

        <div className="rounded-[24px] border border-[#EDEDF0] bg-white p-5">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-ink">
            <CalendarClock aria-hidden className="size-4 text-blue-600" /> Countdown SKB 2026
          </div>
          <p className="mt-2 text-[32px] font-bold tracking-[-0.04em] text-ink tabular-nums">
            H-{skbDays}
          </p>
          <p className="mt-1 text-[12px] text-muted">Bobot SKD 40% + SKB 60% · Target tembus Top 3× kuota</p>
        </div>
      </div>

      {/* Grafik Tren & Prediktor Skor */}
      <div className="rounded-[24px] border border-[#EDEDF0] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-[16px] font-semibold text-ink">
              <TrendingUp aria-hidden className="size-5 text-[#DC2626]" /> Grafik Tren &amp; Prediktor Skor SKD
            </h2>
            <p className="text-[12.5px] text-muted">
              Perbandingan skor terbaru terhadap ambang batas minimal Umum (311) &amp; target zona aman Top 3× kuota (410+).
            </p>
          </div>
          <span className="rounded-full bg-[#F5F5F7] px-3 py-1 text-[12px] font-semibold text-ink tabular-nums">
            Rata-rata: {avgScore} poin
          </span>
        </div>

        {trendPoints.length === 0 ? (
          <p className="mt-6 text-center text-[13px] text-muted">Belum ada riwayat tryout. Mulai Tryout SKD untuk melihat grafik trenmu.</p>
        ) : (
          <div className="mt-5">
            <div className="grid h-44 items-end gap-2 sm:gap-3" style={{ gridTemplateColumns: `repeat(${trendPoints.length}, minmax(0, 1fr))` }}>
              {trendPoints.map((a, idx) => {
                const hPct = Math.max(12, Math.round((a.scoreTotal / maxScore) * 100));
                return (
                  <div key={a.id} className="flex h-full flex-col items-center justify-end gap-1.5">
                    <span className="text-[11.5px] font-bold text-ink tabular-nums">{a.scoreTotal}</span>
                    <div className="relative flex w-full max-w-[48px] flex-1 items-end rounded-t-xl bg-[#F5F5F7]">
                      <div
                        className={`w-full rounded-t-xl transition-all ${
                          a.passedPg ? "bg-emerald-500" : "bg-[#DC2626]"
                        }`}
                        style={{ height: `${hPct}%` }}
                        title={`${a.userName}: ${a.scoreTotal} (TWK ${a.scoreTwk}, TIU ${a.scoreTiu}, TKP ${a.scoreTkp})`}
                      />
                    </div>
                    <span className="truncate text-[10.5px] text-muted">#{idx + 1}</span>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0F0F3] pt-3 text-[11.5px] text-muted">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <span className="size-2.5 rounded-full bg-emerald-500" /> Lolos PG
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="size-2.5 rounded-full bg-[#DC2626]" /> Belum PG
                </span>
              </div>
              <span>Prediksi kesiapan: {avgScore >= 410 ? "Zona Aman Top 3× Kuota" : avgScore >= 311 ? "Lolos PG · Tingkatkan +30 poin" : "Fokus kuasai sub-topik terlemah"}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
