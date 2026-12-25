"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ArrowLeft, Play } from "lucide-react";
import { PACKAGE_COLOR, artOf } from "@/components/dashboard/PackageCard";
import { Logo } from "@/components/Logo";
import type { ExamQuota } from "@/components/exam/types";

type Props = {
  slug: string;
  isSkb: boolean;
  /** Simulasi Ketat mencatat pindah tab. */
  strict: boolean;
  title: string;
  questionCount: number;
  minutes: number;
  quota: ExamQuota;
  starting: boolean;
  error: string | null;
  /** Pilihan peserta yang ditampilkan ulang untuk diperiksa. */
  choices: { label: string; value: string; note?: string; icon?: ReactNode }[];
  onBack: () => void;
  onConfirm: () => void;
};

/** Halaman konfirmasi terakhir sebelum waktu ujian berjalan. */
export function ExamConfirm({ slug, isSkb, strict, title, questionCount, minutes, quota, starting, error, choices, onBack, onConfirm }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, []);
  const type = isSkb ? "SKB" : "SKD";

  return (
    <div className="flex min-h-dvh select-none flex-col bg-[#F7F9FC] text-slate-900 [overflow-wrap:anywhere] print:hidden">
      <header className="mx-auto flex w-full max-w-[520px] items-center justify-between gap-3 px-3 pt-3 sm:px-0 sm:pt-5">
        <button type="button" onClick={onBack} disabled={starting} className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-slate-600 hover:bg-white disabled:opacity-60">
          <ArrowLeft aria-hidden className="size-4" /> Kembali
        </button>
        <Logo size="sm" />
      </header>

      <main className="m-auto w-full max-w-[520px] px-3 py-5 sm:px-0">
        <div className="text-center">
          <span className={`mx-auto grid size-20 place-items-center rounded-3xl bg-linear-to-br ${PACKAGE_COLOR[type]}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/tryout/art/${artOf({ slug, examType: type })}.svg`} alt="" className="size-16" />
          </span>
          <h1 ref={heading} tabIndex={-1} className="mt-4 text-3xl font-bold tracking-tight focus:outline-none">Siap mulai?</h1>
          <p className="mx-auto mt-1.5 max-w-sm text-sm leading-snug text-slate-500">{title.replace(/\s*\(Gratis\)$/, "")}</p>
          <p className="mt-3 text-[13px] font-semibold text-slate-700 tabular-nums">{questionCount} soal · {minutes} menit · 1× kesempatan</p>
        </div>

        <ul className="mt-5 divide-y divide-slate-100 rounded-[20px] bg-white px-4 shadow-[0_3px_18px_#401a2008]">
          {choices.map((c) => (
            <li key={c.label} className="flex items-center gap-3 py-3">
              <span className="w-20 shrink-0 text-[12.5px] text-slate-500">{c.label}</span>
              <span className="min-w-0 flex-1 text-right">
                <span className="block text-sm leading-snug font-semibold">{c.value}</span>
                {c.note && <span className="block text-xs leading-snug text-slate-500">{c.note}</span>}
              </span>
              {c.icon}
            </li>
          ))}
        </ul>

        <p className="mt-3 text-center text-[12.5px] leading-relaxed text-slate-500">
          Waktu tetap berjalan walau halaman ditutup.{strict && " Pindah tab akan dicatat."}
          {quota && <> Memakai 1 jatah {quota.type}, sisa {Math.max(0, quota.left - 1)} dari {quota.total}.</>}
        </p>
        {error && <p role="alert" className="mt-3 rounded-2xl border border-maroon-200 bg-maroon-50 px-4 py-2.5 text-center text-[13px] text-maroon-700">{error}</p>}

        <div className="mt-5 space-y-2">
          <button type="button" onClick={onConfirm} disabled={starting} className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-full bg-maroon-600 text-[15px] font-bold text-white hover:bg-maroon-700 disabled:opacity-60">
            <Play aria-hidden className="size-4 fill-current" />
            {starting ? "Menyiapkan…" : "Ya, mulai"}
          </button>
          <button type="button" onClick={onBack} disabled={starting} className="h-11 w-full rounded-full text-sm font-semibold text-slate-600 hover:bg-white disabled:opacity-60">
            Ubah pilihan
          </button>
        </div>
      </main>
    </div>
  );
}
