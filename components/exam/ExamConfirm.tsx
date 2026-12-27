"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { PackageIcon, briefingHeading, briefingPanel, briefingSection } from "@/components/exam/briefing";
import { DeviceCheck, useDeviceCheck } from "@/components/exam/DeviceCheck";
import { Logo } from "@/components/Logo";
import type { ExamQuota } from "@/components/exam/types";

type Props = {
  slug: string;
  isSkb: boolean;
  /** Simulasi Ketat mencatat pelanggaran. */
  strict: boolean;
  title: string;
  minutes: number;
  quota: ExamQuota;
  starting: boolean;
  error: string | null;
  /** Pilihan peserta yang ditampilkan ulang untuk diperiksa. */
  choices: { label: string; value: string; note?: string; icon?: ReactNode }[];
  /** Tabel komposisi soal, sama dengan halaman sebelumnya. */
  composition: ReactNode;
  onBack: () => void;
  onConfirm: () => void;
};

/** Halaman konfirmasi terakhir sebelum waktu ujian berjalan. */
export function ExamConfirm({ slug, isSkb, strict, title, minutes, quota, starting, error, choices, composition, onBack, onConfirm }: Props) {
  const check = useDeviceCheck();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, []);

  const action = (
    <>
      {error && <p role="alert" className="mb-2.5 text-center text-[12.5px] leading-relaxed text-maroon-700">{error}</p>}
      <p className="mb-2.5 text-center text-[12px] text-slate-500">{check.checking ? "Tunggu pengecekan selesai" : check.blocked ? "Koneksi ke server bermasalah" : "Hanya 1 kali kesempatan"}</p>
      <button type="button" onClick={check.blocked ? () => void check.run() : onConfirm} disabled={starting || check.checking}
        className="flex h-12 w-full items-center justify-center rounded-full bg-maroon-600 text-[14px] font-semibold text-white transition-colors hover:bg-maroon-700 disabled:opacity-60 lg:h-11">
        {starting ? "Menyiapkan soal…" : check.checking ? "Memeriksa kesiapan…" : check.blocked ? "Cek ulang" : "Ya, mulai sekarang"}
      </button>
    </>
  );

  return (
    <div className="flex min-h-dvh select-none flex-col bg-white text-slate-900 [overflow-wrap:anywhere] print:hidden">
      <header className="border-b border-slate-200/80">
        <div className="mx-auto flex h-14 max-w-[1040px] items-center justify-between gap-3 px-4 sm:px-6">
          <button type="button" onClick={onBack} disabled={starting}
            className="-ml-2.5 inline-flex min-h-10 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-ink disabled:opacity-60">
            <ArrowLeft aria-hidden className="size-3.5" /> Ubah pilihan
          </button>
          <Logo size="sm" />
        </div>
      </header>

      <div className="mx-auto w-full max-w-[1040px] flex-1 px-4 pt-7 pb-36 sm:px-6 sm:pt-12 lg:pb-14">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[auto_auto_1fr] lg:gap-x-16">
          <div className="flex items-center gap-4">
            <PackageIcon slug={slug} isSkb={isSkb} />
            <div className="min-w-0">
              <h1 ref={heading} tabIndex={-1} className="text-[19px] leading-snug font-semibold tracking-tight focus:outline-none sm:text-[22px]">Persiapan ujian</h1>
              <p className="mt-1 text-[13px] leading-snug text-slate-500">{title.replace(/\s*\(Gratis\)$/, "")}</p>
            </div>
          </div>

          <div className="min-w-0 lg:col-start-1 lg:row-start-2"><DeviceCheck {...check} /></div>

          <aside className={`min-w-0 lg:sticky lg:top-8 lg:col-start-2 lg:row-start-1 lg:row-span-3 ${briefingPanel}`}>
            <h2 className={briefingHeading}>Ringkasan pilihanmu</h2>
            <dl className="mt-3 divide-y divide-slate-100 text-[13.5px]">
              {[{ label: "Waktu", value: `${minutes} menit` } as (typeof choices)[number], ...choices].map((c) => (
                <div key={c.label} className="flex min-h-12 items-center gap-4 py-2.5">
                  <dt className="w-16 shrink-0 text-slate-500">{c.label}</dt>
                  <dd className="flex min-w-0 flex-1 items-center justify-end gap-3 text-right">
                    <span className="min-w-0">
                      <span className="block leading-snug font-medium tabular-nums">{c.value}</span>
                      {c.note && <span className="block text-[12px] leading-snug text-slate-500">{c.note}</span>}
                    </span>
                    {c.icon}
                  </dd>
                </div>
              ))}
            </dl>
            {/* Di HP dan tablet tombolnya menempel di bawah layar */}
            <div className="mt-4 max-lg:hidden">{action}</div>
          </aside>

          <div className="min-w-0 space-y-8 lg:col-start-1">
            {composition}
            <section className={briefingSection}>
              <h2 className={briefingHeading}>Sebelum mulai</h2>
              <ul className="mt-3 list-disc space-y-2 pl-4 text-[13.5px] leading-relaxed text-slate-600 marker:text-slate-300">
                <li>Siapkan {minutes} menit tanpa gangguan, koneksi stabil, dan baterai yang cukup.</li>
                <li>Waktu tetap berjalan walau halaman ditutup. Kamu bisa masuk lagi untuk melanjutkan.</li>
                <li>Jawaban tersimpan otomatis dan terkumpul saat waktu habis.</li>
                <li>{strict ? "Pindah tab atau aplikasi, menyalin, dan tangkapan layar dicatat sebagai pelanggaran." : "Pembahasan bisa dibuka di tiap soal."}</li>
                {quota && <li>Memakai 1 jatah {quota.type}, sisa {Math.max(0, quota.left - 1)} dari {quota.total}.</li>}
              </ul>
            </section>
          </div>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/95 px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden">
        <div className="mx-auto max-w-[560px]">{action}</div>
      </div>
    </div>
  );
}
