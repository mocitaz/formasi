"use client";

import type { ReactNode } from "react";
import { skdChecks } from "@/components/dashboard/useDashboardProgress";
import { isStandardSkd } from "@/components/dashboard/recommendation";
import { PackageIcon, briefingPanel } from "@/components/exam/briefing";
import { summarizeAttempt } from "@/lib/tryout/attempt-summary";
import type { AttemptRecord } from "@/lib/tryout/runtime";

const SUBTESTS = [["TWK", "Wawasan Kebangsaan"], ["TIU", "Intelegensia Umum"], ["TKP", "Karakteristik Pribadi"]] as const;

function durationLabel(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  return [s >= 60 && `${Math.floor(s / 60)} menit`, (s < 60 || s % 60 > 0) && `${s % 60} detik`].filter(Boolean).join(" ");
}

/** Skor, status ambang batas, dan rincian subtes. Dipakai layar hasil, rapor di dashboard, dan paket yang sudah dikerjakan. */
export function ResultSummary({ attempt, title, rank = null, ajakan, children }: {
  attempt: AttemptRecord;
  title: string;
  rank?: { position: number; total: number } | null;
  /** Ajakan setelah skor: tepat di bawah kartu skor di HP, selebar halaman di desktop. */
  ajakan?: ReactNode;
  /** Tombol di bawah skor. */
  children: ReactNode;
}) {
  const summary = summarizeAttempt(attempt);
  const isSkb = attempt.examType === "SKB" || (attempt.scoreSkb ?? 0) > 0;
  const standard = isStandardSkd(summary);
  const count = summary.questionCount;
  const max = count ? count * 5 : isSkb ? 500 : 550;
  const total = isSkb ? (attempt.scoreSkb ?? attempt.scoreTotal) : attempt.scoreTotal;
  const correct = Object.values(attempt.answers).filter((a) => a?.score === 5).length;
  const blank = count - summary.answeredCount;
  const scale = (to: number) => ((total / max) * to).toFixed(1).replace(".", ",");
  const date = new Date(attempt.submittedAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });

  const scores: Record<string, number> = { TWK: attempt.scoreTwk, TIU: attempt.scoreTiu, TKP: attempt.scoreTkp };
  const checks = standard ? skdChecks(summary, attempt.jalurKebutuhan) : [];
  const rows: { code: string; name: string; value: string | number; of?: number; ok?: boolean; note?: string; pct?: number }[] = isSkb
    ? [
        { code: "Skala 100", name: "Nilai konversi", value: scale(100), of: 100, pct: total / max },
        { code: "Bobot 60%", name: "Sumbangan ke nilai akhir", value: scale(60), of: 60, pct: total / max },
      ]
    : standard
      ? [
          ...checks.map((c) => ({
            code: c.code === "TOTAL" ? "Total" : c.code, name: c.label, value: c.score, of: c.pg, ok: c.ok,
            note: c.ok ? "Lolos" : `Kurang ${c.pg - c.score}`, pct: c.score / c.pg,
          })),
          // Jalur khusus tidak punya ambang di semua subtes, tetapi skornya tetap ditampilkan
          ...SUBTESTS.filter(([code]) => !checks.some((c) => c.code === code)).map(([code, name]) => ({ code, name, value: scores[code] })),
        ]
      : SUBTESTS.map(([code, name]) => ({ code, name, value: scores[code] }));

  return (
    <div className="@container">
      <div className="grid grid-cols-1 items-start gap-8 @4xl:grid-cols-[minmax(0,1fr)_320px] @4xl:grid-rows-[auto_1fr] @4xl:gap-x-16">
        <div className="flex items-center gap-4">
          <PackageIcon slug={attempt.packageSlug} isSkb={isSkb} />
          <div className="min-w-0">
            <h1 className="text-[19px] leading-snug font-semibold tracking-tight [overflow-wrap:anywhere] sm:text-[22px]">{title.replace(/\s*\(Gratis\)$/, "")}</h1>
            <p className="mt-1 text-[13px] leading-snug text-slate-500">{date} · {durationLabel(attempt.durationSec)}</p>
          </div>
        </div>

        <section aria-label="Skor" className={`min-w-0 @4xl:col-start-2 @4xl:row-start-1 @4xl:row-span-2 ${briefingPanel}`}>
          <p className="flex items-baseline justify-between gap-3 text-[13px] text-slate-500">
            Skor total
            {standard && <span className={`font-semibold ${attempt.passedPg ? "text-emerald-700" : "text-maroon-700"}`}>{attempt.passedPg ? "Lolos ambang batas" : "Belum lolos"}</span>}
          </p>
          <p className="mt-2 text-[52px] leading-none font-semibold tracking-tight tabular-nums">
            {total}<span className="ml-1.5 text-[15px] font-normal tracking-normal text-slate-500">/ {max}</span>
          </p>
          {count > 0 && (
            <dl className="mt-5 flex justify-between gap-2 border-t border-slate-100 pt-4 tabular-nums">
              {([["Tepat", correct, "bg-emerald-600"], ["Belum tepat", count - correct - blank, "bg-maroon-600"], ["Kosong", blank, "bg-slate-300"]] as const).map(([label, value, dot]) => (
                <div key={label} className="flex flex-col-reverse">
                  <dt className="flex items-center gap-1.5 whitespace-nowrap text-[12px] text-slate-500"><span aria-hidden className={`size-2 shrink-0 rounded-full ${dot}`} />{label}</dt>
                  <dd className="text-[18px] leading-snug font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          {rank && <p className="mt-4 text-[13px] text-slate-500">Peringkat <strong className="font-semibold text-ink tabular-nums">{rank.position}</strong> dari {rank.total} peserta</p>}
          <div className="mt-5">{children}</div>
        </section>

        {ajakan && <div className="min-w-0 @4xl:order-last @4xl:col-span-2">{ajakan}</div>}

        <ul className="min-w-0 divide-y divide-slate-100 border-y border-slate-200 @4xl:col-start-1">
          {rows.map((r) => (
            <li key={r.code} className="flex items-center gap-4 py-4 sm:gap-6">
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] leading-snug font-semibold">{r.code}</p>
                <p className="text-[12.5px] leading-snug text-slate-500">{r.name}</p>
              </div>
              {r.pct !== undefined && (
                <div aria-hidden className="h-1 w-28 shrink-0 overflow-hidden rounded-full bg-slate-100 max-sm:hidden @4xl:w-36">
                  <div className={`h-full rounded-full ${r.ok ? "bg-emerald-600" : "bg-maroon-600"}`} style={{ width: `${Math.min(100, r.pct * 100)}%` }} />
                </div>
              )}
              <div className="w-24 shrink-0 text-right tabular-nums">
                <p className="text-[17px] leading-snug font-semibold">{r.value}{r.of !== undefined && <span className="text-[12.5px] font-normal text-slate-500"> / {r.of}</span>}</p>
                {r.note && <p className={`text-[12px] leading-snug font-medium ${r.ok ? "text-emerald-700" : "text-maroon-700"}`}>{r.note}</p>}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Tab bergaris bawah untuk memilih bagian hasil. */
export function ResultTabs<T extends string>({ tabs, active, onPick }: { tabs: readonly (readonly [T, string])[]; active: T; onPick: (tab: T) => void }) {
  return (
    <div role="group" aria-label="Bagian hasil" className="flex gap-6 border-b border-slate-200 sm:gap-8">
      {tabs.map(([key, label]) => (
        <button key={key} type="button" aria-pressed={active === key} onClick={() => onPick(key)}
          className={`-mb-px min-h-11 border-b-2 text-[14px] font-semibold transition-colors ${active === key ? "border-maroon-600 text-maroon-700" : "border-transparent text-slate-500 hover:text-ink"}`}>
          {label}
        </button>
      ))}
    </div>
  );
}
