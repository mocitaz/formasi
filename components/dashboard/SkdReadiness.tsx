import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { JALUR_META } from "@/components/exam/rules";
import type { useDashboardProgress } from "./useDashboardProgress";

type Progress = ReturnType<typeof useDashboardProgress>;
type Check = Progress["subtestChecks"][number];

export function Gauge({ check, measured }: { check: Check; measured: boolean }) {
  const { code, score, max, pg, ok } = check;
  const delta = score - pg;
  const fraction = Math.max(0, Math.min(1, score / max));
  // Three quarters of the circle represent the full score scale. The marker uses the same scale.
  const angle = 135 + 270 * pg / max;
  return (
    <div className="flex min-w-0 flex-col items-center text-center tabular-nums">
      <div className="relative grid aspect-square w-full max-w-[clamp(86px,15cqi,128px)] lg:max-w-[clamp(100px,8vw,124px)] place-items-center">
        <svg viewBox="0 0 120 120" className="absolute inset-0 size-full" aria-hidden>
          <g transform="rotate(135 60 60)" fill="none" strokeWidth="10" strokeLinecap="round">
            <circle cx="60" cy="60" r="51" pathLength="100" stroke="#f1eded" strokeDasharray="75 100" />
            {measured && fraction > 0 && (
              <circle cx="60" cy="60" r="51" pathLength="100" stroke={ok ? "#218875" : "#bb5057"}
                strokeDasharray={`${75 * fraction} 100`} />
            )}
          </g>
          <circle cx="111" cy="60" r="4.5" transform={`rotate(${angle} 60 60)`} fill="#443b3c" stroke="white" strokeWidth="2" />
        </svg>
        <div className="flex flex-col items-center">
          <strong className="text-[clamp(18px,3.3cqi,26px)] leading-none font-semibold tracking-tight">
            {measured ? score : "—"}
          </strong>
          <span className="mt-0.5 sm:mt-1 text-[11px] leading-none text-slate-500 sm:text-xs">/ {max}</span>
        </div>
        <span className="absolute bottom-[4%] text-xs font-semibold sm:text-sm">{code}</span>
      </div>
      <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-600 sm:text-xs">
        <span aria-hidden className="size-1.5 rounded-full bg-[#443b3c]" />Ambang {pg}
      </p>
      {measured && (
        <p className={`mt-1 text-xs font-medium sm:text-[13px] ${ok ? "text-emerald-700" : "text-amber-800"}`}>
          {delta === 0 ? "Tercapai" : `${ok ? "+" : "−"}${Math.abs(delta)} poin`}
        </p>
      )}
    </div>
  );
}

export function SkdReadiness({ progress, className }: { progress: Progress; className: string }) {
  const { latestSkd, examTrack, subtestChecks, subtestPassedCount } = progress;
  return (
    <section className={`@container flex flex-col ${className}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-1">
        <h2 className="text-base font-semibold tracking-tight sm:text-lg">Kesiapan SKD</h2>
        <span className="text-xs text-slate-500">{JALUR_META[examTrack].label}</span>
      </div>
      <div className="mt-3 sm:mt-4 flex flex-1 flex-col items-center gap-3 sm:gap-4 @lg:flex-row @lg:gap-5">
        <div className="flex w-full items-center justify-between gap-3 rounded-xl bg-surface px-3 py-2 sm:py-2.5 @lg:block @lg:w-[25%] @lg:bg-transparent @lg:p-0">
          {latestSkd ? <>
            <div>
              <p className="text-xs text-slate-500 @lg:text-sm">Skor terakhir</p>
              <p className="flex items-baseline gap-1.5 text-[24px] leading-tight font-semibold tracking-tight tabular-nums @lg:my-1 @lg:text-[clamp(30px,5cqi,38px)]">
                {latestSkd.scoreTotal}<span className="text-sm font-normal tracking-normal text-slate-500 @lg:text-base">/ 550</span>
              </p>
            </div>
            <p className="text-right text-xs leading-5 text-slate-600 @lg:text-left @lg:text-[13px]">
              <strong className="font-semibold text-slate-900">{subtestPassedCount} dari {subtestChecks.length}</strong> ambang<span className="block">terpenuhi</span>
            </p>
          </> : <>
            <p className="text-[13px] leading-5 text-slate-600">Belum ada skor SKD 110 soal.</p>
            <Link href="/dashboard?tab=tryout" className="inline-flex min-h-11 shrink-0 items-center gap-1 text-[13px] font-medium text-maroon-600 hover:underline">
              Pilih tryout <ArrowRight size={15} />
            </Link>
          </>}
        </div>
        <div className="grid w-full flex-1 auto-cols-fr grid-flow-col gap-1 @lg:border-l @lg:border-slate-100 @lg:pl-3">
          {subtestChecks.map(check => <Gauge key={check.code} check={check} measured={!!latestSkd} />)}
        </div>
      </div>
    </section>
  );
}
