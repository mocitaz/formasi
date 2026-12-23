"use client";

import { useEffect, useRef } from "react";
import { Play } from "lucide-react";
import type { ExamMode, ExamQuota } from "@/components/exam/types";

type Props = {
  title: string;
  questionCount: number;
  minutes: number;
  mode: ExamMode;
  quota: ExamQuota;
  starting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
};

/** Konfirmasi terakhir sebelum waktu ujian berjalan. Memakai <dialog> agar fokus dan tombol Esc ditangani browser. */
export function StartExamDialog({ title, questionCount, minutes, mode, quota, starting, error, onCancel, onConfirm }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="mulai-ujian-judul"
      onCancel={(e) => {
        e.preventDefault();
        if (!starting) onCancel();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-[420px] rounded-[24px] bg-white p-6 text-ink shadow-2xl backdrop:bg-ink/45"
    >
      <h2 id="mulai-ujian-judul" className="text-[18px] font-semibold tracking-[-0.02em]">Mulai ujian sekarang?</h2>
      <p className="mt-1 text-[13px] text-muted">{title}</p>
      <ul className="mt-4 space-y-2 rounded-2xl bg-slate-50 px-4 py-3.5 text-[13px] leading-relaxed">
        <li><strong className="font-semibold">1 kesempatan.</strong> Paket ini tidak bisa diulang.</li>
        <li><strong className="font-semibold">{minutes} menit</strong> untuk {questionCount} soal. Waktu tetap berjalan walau halaman ditutup.</li>
        <li>Mode <strong className="font-semibold">{mode === "EXAM" ? "Simulasi Ketat" : "Belajar Santai"}</strong> tidak bisa diganti setelah mulai.</li>
        {quota && (
          <li>
            Memakai <strong className="font-semibold">1 jatah {quota.type}</strong>. Setelah ini sisa {Math.max(0, quota.left - 1)} dari {quota.total}.
          </li>
        )}
      </ul>
      {error && (
        <p role="alert" className="mt-3 rounded-xl border border-maroon-200 bg-maroon-50 px-3 py-2 text-[12.5px] text-maroon-700">{error}</p>
      )}
      <div className="mt-5 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          disabled={starting}
          className="h-11 rounded-full border border-slate-200 bg-white text-[13.5px] font-semibold transition-colors hover:bg-slate-50 disabled:opacity-60"
        >
          Nanti dulu
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={starting}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-maroon-600 text-[13.5px] font-semibold text-white transition-colors hover:bg-maroon-700 disabled:opacity-60"
        >
          <Play aria-hidden className="size-3.5 fill-current" />
          {starting ? "Menyiapkan…" : "Ya, mulai"}
        </button>
      </div>
    </dialog>
  );
}
