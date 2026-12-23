"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  Scale,
  Search,
  ShieldAlert,
  X,
} from "lucide-react";
import type { InstansiEdaranInfo, TimelineMeta, TimelinePhase, TimelineStage } from "@/lib/timeline-types";
import { InstansiLogo } from "./InstansiLogo";
import { num } from "@/lib/format";

export type TimelineInstansiEnriched = InstansiEdaranInfo & {
  logo: string | null;
  liveKuota: number | null;
  liveFormasi: number | null;
};

type StageStatus = "SELESAI" | "BERLANGSUNG" | "AKAN_DATANG";

const PHASES: ("ALL" | TimelinePhase)[] = ["ALL", "Pendaftaran", "Administrasi", "SKD", "SKB", "Kelulusan & NIP"];

function parseWibStart(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00+07:00`);
}

function parseWibEnd(dateStr: string): Date {
  return new Date(`${dateStr}T23:59:59+07:00`);
}

function getStageStatus(stage: TimelineStage, nowMs: number): StageStatus {
  const start = parseWibStart(stage.startDate).getTime();
  const end = parseWibEnd(stage.endDate).getTime();
  if (nowMs > end) return "SELESAI";
  if (nowMs >= start && nowMs <= end) return "BERLANGSUNG";
  return "AKAN_DATANG";
}

function daysUntil(targetMs: number, nowMs: number): number {
  return Math.max(0, Math.ceil((targetMs - nowMs) / 86_400_000));
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function formatCountdownToClose(endMs: number, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((endMs - nowMs) / 1000));
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;
  const clock = `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
  return days > 0 ? `${days} hari ${clock}` : clock;
}

export function TimelineHubClient({
  meta,
  stages,
  instansiList,
}: {
  meta: TimelineMeta;
  stages: TimelineStage[];
  instansiList: TimelineInstansiEnriched[];
}) {
  const router = useRouter();
  const sp = useSearchParams();
  const initialSlug = sp.get("instansi") ?? "";

  const [nowMs, setNowMs] = useState<number>(() => parseWibStart(meta.tanggalSurat || "2026-12-13").getTime());
  const [hydrated, setHydrated] = useState(false);
  const [phaseFilter, setPhaseFilter] = useState<"ALL" | TimelinePhase>("ALL");
  const [highlightOnly, setHighlightOnly] = useState(false);

  // Modal Pemilih Instansi (popup besar dengan logo & nama lengkap kementerian/badan)
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState("");
  const [selectedSlug, setSelectedSlug] = useState<string>(() =>
    instansiList.some((i) => i.slug === initialSlug) ? initialSlug : "",
  );

  useEffect(() => {
    if (!pickerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPickerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pickerOpen]);

  const filteredInstansi = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return instansiList;
    return instansiList.filter(
      (i) =>
        i.namaResmi.toLowerCase().includes(q) ||
        i.singkatan.toLowerCase().includes(q) ||
        (i.nomorPengumuman?.toLowerCase().includes(q) ?? false),
    );
  }, [instansiList, pickerQuery]);

  // Sinkronkan waktu real-time per detik di klien setelah hidrasi agar countdown akurat tanpa SSR mismatch
  useEffect(() => {
    setHydrated(true);
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 1_000);
    return () => clearInterval(id);
  }, []);

  const enrichedStages = useMemo(
    () =>
      stages.map((s) => {
        const endMs = parseWibEnd(s.endDate).getTime();
        return {
          ...s,
          status: getStageStatus(s, nowMs),
          daysToStart: daysUntil(parseWibStart(s.startDate).getTime(), nowMs),
          daysToEnd: daysUntil(endMs, nowMs),
          countdownToClose: formatCountdownToClose(endMs, nowMs),
        };
      }),
    [stages, nowMs],
  );

  const activeStages = useMemo(
    () => enrichedStages.filter((s) => s.status === "BERLANGSUNG"),
    [enrichedStages],
  );
  const nextUpcoming = useMemo(
    () => enrichedStages.find((s) => s.status === "AKAN_DATANG") ?? null,
    [enrichedStages],
  );
  const completedCount = useMemo(
    () => enrichedStages.filter((s) => s.status === "SELESAI").length,
    [enrichedStages],
  );

  const visibleStages = useMemo(
    () =>
      enrichedStages.filter((s) => {
        if (phaseFilter !== "ALL" && s.phase !== phaseFilter) return false;
        if (highlightOnly && !s.isHighlight) return false;
        return true;
      }),
    [enrichedStages, phaseFilter, highlightOnly],
  );

  const selectedInstansi = useMemo(
    () => instansiList.find((i) => i.slug === selectedSlug) ?? null,
    [instansiList, selectedSlug],
  );

  const handleSelectInstansi = (slug: string) => {
    setSelectedSlug(slug);
    setPickerOpen(false);
    setPickerQuery("");
    if (slug) {
      router.replace(`/informasi?instansi=${encodeURIComponent(slug)}`, { scroll: false });
    } else {
      router.replace("/informasi", { scroll: false });
    }
  };

  return (
    <div className="space-y-14 sm:space-y-16">
      {/* ================= BAGIAN 1: JADWAL SELEKSI CPNS 2026 (2 KOLOM RINGKAS & EFISIEN) ================= */}
      <section aria-labelledby="jadwal-utama-heading" className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="jadwal-utama-heading"
              className="text-[22px] font-semibold tracking-[-0.025em] text-ink sm:text-[26px]"
            >
              Jadwal Seleksi CPNS 2026
            </h2>
            <p className="mt-1 text-[13px] text-slate-500">
              Surat Kepala BKN Nomor {meta.nomorSurat} ({meta.tanggalSurat}) ·{" "}
              <span className="font-semibold text-ink tabular-nums">
                {completedCount}/{stages.length}
              </span>{" "}
              tahap selesai.
            </p>
          </div>
          <a
            href={meta.pdfPath}
            download
            className="inline-flex h-9 shrink-0 items-center gap-1.5 self-start rounded-xl border border-slate-200/90 bg-white px-3.5 text-[12.5px] font-semibold text-ink transition-colors hover:border-slate-300 hover:bg-[#FAFAFB]"
          >
            <Download aria-hidden className="size-3.5 text-slate-500" />
            Unduh PDF Jadwal BKN
          </a>
        </div>

        <div className="overflow-hidden rounded-[20px] border border-slate-200/85 bg-white shadow-[0_2px_12px_-6px_rgba(15,23,42,0.05)]">
          {/* Bar Status Berlangsung & Tahap Berikutnya */}
          {(activeStages.length > 0 || nextUpcoming) && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-[#FAFBFD] px-4 py-3 text-[12.5px] sm:px-5">
              <div className="flex flex-wrap items-center gap-2">
                {activeStages[0] ? (
                  <>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0D9488] px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                      <span className="size-1.5 rounded-full bg-white" />
                      Sedang Berlangsung
                    </span>
                    <span className="font-semibold text-ink">{activeStages[0].kegiatan}</span>
                    {hydrated && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-ink tabular-nums">
                        <Clock aria-hidden className="size-3 text-slate-500" />
                        Tutup {activeStages[0].countdownToClose}
                      </span>
                    )}
                  </>
                ) : null}
              </div>
              {nextUpcoming ? (
                <div className="flex items-center gap-1.5 text-[12px] text-slate-500">
                  <Clock aria-hidden className="size-3.5" />
                  <span>
                    Berikutnya: <strong className="font-semibold text-ink">{nextUpcoming.kegiatan}</strong> ·{" "}
                    <span className="font-semibold text-ink tabular-nums">H-{nextUpcoming.daysToStart}</span>
                  </span>
                </div>
              ) : null}
            </div>
          )}

          {/* Filter Fase */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5 sm:px-6">
            <div className="-mx-1 flex w-full flex-nowrap items-center gap-1.5 overflow-x-auto px-1 pb-1 sm:mx-0 sm:w-auto sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
              {PHASES.map((ph) => {
                const active = phaseFilter === ph;
                return (
                  <button
                    key={ph}
                    type="button"
                    onClick={() => setPhaseFilter(ph)}
                    className={`h-8 shrink-0 whitespace-nowrap rounded-full px-3.5 text-[12px] font-semibold transition-colors ${
                      active ? "bg-maroon-600 text-white" : "bg-slate-100/80 text-muted hover:text-ink"
                    }`}
                  >
                    {ph === "ALL" ? `Semua (${stages.length})` : ph}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setHighlightOnly((v) => !v)}
              className={`inline-flex h-8 items-center rounded-full px-3.5 text-[12px] font-semibold transition-colors ${
                highlightOnly
                  ? "bg-maroon-50 text-maroon-600 ring-1 ring-maroon-200"
                  : "bg-slate-100/80 text-muted hover:text-ink"
              }`}
            >
              Tanggal Penting Saja
            </button>
          </div>

          {/* 2 Kolom Kronologis Atas-ke-Bawah: Separuh Pertama di Kiri (1..14), Sisanya di Kanan (15..27) */}
          <div className="grid grid-cols-1 divide-y divide-slate-100 md:grid-cols-2 md:divide-x md:divide-y-0">
            {[
              visibleStages.slice(0, Math.ceil(visibleStages.length / 2)),
              visibleStages.slice(Math.ceil(visibleStages.length / 2)),
            ].map((col, colIdx) => (
              <ol key={colIdx} className="divide-y divide-slate-100">
                {col.map((s) => (
                  <li
                    key={s.no}
                    className={`flex items-start justify-between gap-3 px-5 py-3.5 sm:px-6 ${
                      s.status === "BERLANGSUNG"
                        ? "bg-maroon-50/45"
                        : s.status === "SELESAI"
                          ? "bg-slate-100/75"
                          : "hover:bg-slate-50/50"
                    }`}
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={`mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full font-mono text-[10.5px] font-bold tabular-nums ${
                          s.status === "SELESAI"
                            ? "bg-slate-300/80 text-slate-600"
                            : s.status === "BERLANGSUNG"
                              ? "bg-maroon-600 text-white"
                              : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {s.status === "SELESAI" ? <CheckCircle2 aria-hidden className="size-3.5" /> : s.no}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-[13px] font-semibold leading-snug ${
                            s.status === "SELESAI" ? "text-slate-500 line-through decoration-slate-400/70" : "text-ink"
                          }`}
                        >
                          {s.kegiatan}
                        </p>
                        <p className={`mt-0.5 text-[11.5px] ${s.status === "SELESAI" ? "text-slate-400" : "text-muted"}`}>
                          {s.jadwalText}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 pt-0.5 text-right">
                      {s.status === "SELESAI" ? (
                        <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                          Selesai
                        </span>
                      ) : s.status === "BERLANGSUNG" ? (
                        <div className="flex flex-col items-end gap-1">
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-maroon-600">
                            <span className="size-1.5 animate-pulse rounded-full bg-maroon-600" />
                            Aktif
                          </span>
                          {hydrated && (
                            <span className="inline-flex items-center rounded-md bg-maroon-50 px-2 py-0.5 font-mono text-[10.5px] font-bold text-maroon-600 ring-1 ring-maroon-600/15 tabular-nums">
                              {s.countdownToClose}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="font-mono text-[10.5px] font-semibold text-muted tabular-nums">
                          H-{s.daysToStart}
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            ))}
          </div>

          <p className="border-t border-slate-100 bg-slate-50 px-5 py-3 text-[11.5px] text-muted sm:px-6">
            Sumber resmi: Surat Kepala BKN Nomor <strong className="text-ink">{meta.nomorSurat}</strong> tanggal {meta.tanggalSurat} ({meta.dasarHukum}).
          </p>
        </div>
      </section>

      {/* ================= BAGIAN 2: INFORMASI DETAIL & PREVIEW PDF SURAT EDARAN ================= */}
      <section id="rangkuman-instansi" aria-labelledby="edaran-instansi-heading" className="scroll-mt-20 space-y-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h2
              id="edaran-instansi-heading"
              className="text-[22px] font-semibold tracking-[-0.025em] text-ink sm:text-[26px]"
            >
              Informasi Detail &amp; PDF Pengumuman Instansi
            </h2>
            <p className="mt-1 text-[13px] text-muted">
              Pilih salah satu dari {instansiList.length} instansi untuk membuka pratinjau dokumen syarat khusus &amp; unduh PDF resminya.
            </p>
          </div>

          {/* Tombol Pembuka Popup Besar Pemilih Instansi */}
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="inline-flex h-11 w-full items-center justify-between gap-3 rounded-full border border-slate-200/90 bg-white pl-3.5 pr-4 text-left shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-50/70 md:w-auto md:min-w-[300px]"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              {selectedInstansi ? (
                <InstansiLogo
                  logo={selectedInstansi.logo}
                  nama={selectedInstansi.namaResmi}
                  singkatan={selectedInstansi.singkatan}
                  size={24}
                />
              ) : (
                <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-maroon-50 text-maroon-600">
                  <Building2 aria-hidden className="size-3.5" />
                </span>
              )}
              <span className="truncate text-[13.5px] font-semibold text-ink">
                {selectedInstansi ? selectedInstansi.singkatan : `Pilih Instansi (${instansiList.length})`}
              </span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 text-[12px] font-medium text-muted">
              <span>{selectedInstansi ? "Ganti" : "Buka daftar"}</span>
              <ChevronDown aria-hidden className="size-4" />
            </span>
          </button>
        </div>

        {/* Viewer Pratinjau Dokumen Bergaya PDF */}
        {!selectedInstansi ? (
          <div className="rounded-[20px] border border-dashed border-slate-300/90 bg-[#FAFBFD] px-5 py-12 text-center">
            <span className="mx-auto inline-flex size-11 items-center justify-center rounded-2xl border border-slate-200/85 bg-white text-slate-600 shadow-2xs">
              <FileText aria-hidden className="size-5" />
            </span>
            <h3 className="mt-3.5 text-[15.5px] font-bold text-ink">Pilih instansi untuk melihat dokumen edaran</h3>
            <p className="mx-auto mt-1.5 max-w-md text-[13px] leading-relaxed text-slate-500">
              Buka daftar {instansiList.length} kementerian dan lembaga untuk melihat pratinjau lembar surat edaran resmi, syarat khusus, bobot SKB, dan tautan PDF aslinya.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-maroon-600 px-5 text-[13px] font-semibold text-white transition-colors hover:bg-maroon-700"
              >
                <Building2 aria-hidden className="size-4" />
                Pilih Instansi ({instansiList.length})
              </button>
            </div>
          </div>
        ) : (
          /* Bingkai PDF Reader */
          <div className="overflow-hidden rounded-[20px] border border-slate-200/90 bg-[#EEF2F7]">
            {/* PDF Toolbar Atas */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/90 bg-white px-4 py-3 sm:px-5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                  <FileText aria-hidden className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-bold text-ink">
                    Surat Edaran Resmi — {selectedInstansi.singkatan}
                  </p>
                  <p className="text-[11px] text-slate-500">Pratinjau rangkuman surat edaran CPNS 2026</p>
                </div>
              </div>

              <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                {selectedInstansi.pdfPath ? (
                  <a
                    href={selectedInstansi.pdfPath}
                    download
                    className="inline-flex h-8.5 flex-1 items-center justify-center gap-1.5 rounded-xl bg-maroon-600 px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-maroon-700 sm:flex-none"
                  >
                    <Download aria-hidden className="size-3.5" />
                    Unduh PDF
                  </a>
                ) : null}
                {selectedInstansi.situsResmi ? (
                  <a
                    href={selectedInstansi.situsResmi}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8.5 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-[12px] font-semibold text-ink transition-colors hover:bg-[#FAFAFB] sm:flex-none"
                  >
                    Situs Resmi
                    <ExternalLink aria-hidden className="size-3.5 text-slate-400" />
                  </a>
                ) : null}
                <Link
                  href={`/instansi/${selectedInstansi.slug}`}
                  className="inline-flex h-8.5 flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-[12px] font-semibold text-ink transition-colors hover:bg-[#FAFAFB] sm:flex-none"
                >
                  Halaman Instansi <ArrowRight aria-hidden className="size-3.5" />
                </Link>
              </div>
            </div>

            {/* Lembar Kertas Dokumen A4-Style */}
            <div className="p-2.5 sm:p-6">
              <article className="mx-auto max-w-[920px] rounded-xl border border-slate-200/90 bg-white px-4 py-5 shadow-[0_18px_44px_-24px_rgba(15,23,42,0.2)] sm:px-9 sm:py-8">
                {/* KOP SURAT DOKUMEN */}
                <header className="border-b-2 border-slate-900 pb-5">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-4">
                      <InstansiLogo
                        logo={selectedInstansi.logo}
                        nama={selectedInstansi.namaResmi}
                        singkatan={selectedInstansi.singkatan}
                        size={54}
                      />
                      <div>
                        <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
                          Pengumuman Pengadaan CPNS TA 2026
                        </p>
                        <h3 className="mt-0.5 text-[19px] font-bold leading-snug tracking-[-0.02em] text-ink sm:text-[22px]">
                          {selectedInstansi.namaResmi}
                        </h3>
                        {(selectedInstansi.nomorPengumuman || selectedInstansi.tanggalPengumuman) && (
                          <p className="mt-1 font-mono text-[11.5px] text-slate-600">
                            {selectedInstansi.nomorPengumuman ? `Nomor: ${selectedInstansi.nomorPengumuman}` : ""}
                            {selectedInstansi.nomorPengumuman && selectedInstansi.tanggalPengumuman ? " · " : ""}
                            {selectedInstansi.tanggalPengumuman ?? ""}
                          </p>
                        )}
                      </div>
                    </div>

                    {(selectedInstansi.totalKuota || selectedInstansi.liveKuota) ? (
                      <div className="shrink-0 sm:text-right">
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                          Total Alokasi
                        </p>
                        <p className="mt-0.5 font-mono text-[24px] font-bold leading-none text-maroon-600 tabular-nums">
                          {num(selectedInstansi.totalKuota ?? selectedInstansi.liveKuota ?? 0)}
                          <span className="ml-1 font-sans text-[12px] font-medium text-muted">formasi</span>
                        </p>
                      </div>
                    ) : null}
                  </div>

                  {selectedInstansi.kuotaCatatan ? (
                    <p className="mt-4 rounded-lg bg-slate-50 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-slate-600">
                      {selectedInstansi.kuotaCatatan}
                    </p>
                  ) : null}
                </header>

                {/* ISI LEMBAR DOKUMEN TERSTRUKTUR */}
                <div className="mt-6 divide-y divide-slate-100">
                  {/* I. Rangkuman Eksekutif */}
                  <section className="pb-6">
                    <h4 className="flex items-center gap-2 font-mono text-[11.5px] font-bold uppercase tracking-[0.1em] text-ink">
                      <FileCheck2 aria-hidden className="size-4 text-maroon-600" />
                      <span>I. Rangkuman Eksekutif</span>
                    </h4>
                    <ol className="mt-3 space-y-2 text-[13.5px] leading-relaxed text-slate-700">
                      {selectedInstansi.rangkumanEksekutif.map((poin, idx) => (
                        <li key={idx} className="flex items-start gap-3">
                          <span className="mt-0.5 font-mono text-[11.5px] font-bold text-maroon-600 tabular-nums">
                            {String(idx + 1).padStart(2, "0")}.
                          </span>
                          <span>{poin}</span>
                        </li>
                      ))}
                    </ol>
                  </section>

                  {/* II & III: Persyaratan Khusus + Tahapan & Bobot */}
                  <section className="grid gap-6 py-6 md:grid-cols-2">
                    <div>
                      <h4 className="flex items-center gap-2 font-mono text-[11.5px] font-bold uppercase tracking-[0.1em] text-ink">
                        <ShieldAlert aria-hidden className="size-4 text-maroon-600" />
                        <span>II. Persyaratan Khusus</span>
                      </h4>
                      <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-slate-700">
                        {selectedInstansi.persyaratanKhusus.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2.5">
                            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-maroon-600" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="md:border-l md:border-slate-100 md:pl-6">
                      <h4 className="flex items-center gap-2 font-mono text-[11.5px] font-bold uppercase tracking-[0.1em] text-ink">
                        <Scale aria-hidden className="size-4 text-ink" />
                        <span>III. Tahapan &amp; Bobot Nilai</span>
                      </h4>
                      <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-slate-700">
                        {selectedInstansi.tahapanDanBobot.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2.5">
                            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-ink" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </section>

                  {/* IV & V: Dokumen Wajib + Jadwal Khusus */}
                  <section className="grid gap-6 pt-6 md:grid-cols-2">
                    <div>
                      <h4 className="flex items-center gap-2 font-mono text-[11.5px] font-bold uppercase tracking-[0.1em] text-ink">
                        <ClipboardList aria-hidden className="size-4 text-emerald-600" />
                        <span>IV. Dokumen Wajib Unggah</span>
                      </h4>
                      <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-slate-700">
                        {selectedInstansi.dokumenWajib.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <CheckCircle2 aria-hidden className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex flex-col justify-between md:border-l md:border-slate-100 md:pl-6">
                      <div>
                        <h4 className="flex items-center gap-2 font-mono text-[11.5px] font-bold uppercase tracking-[0.1em] text-ink">
                          <CalendarClock aria-hidden className="size-4 text-muted" />
                          <span>V. Catatan Jadwal Khusus</span>
                        </h4>
                        <p className="mt-3 text-[13px] leading-relaxed text-slate-700">
                          {selectedInstansi.jadwalKhusus}
                        </p>
                      </div>

                      <p className="mt-5 border-t border-dashed border-slate-200 pt-3 text-[11.5px] text-muted">
                        Dirangkum dari PDF pengumuman resmi {selectedInstansi.singkatan}. Verifikasi lampiran jabatan pada PDF asli sebelum mendaftar di SSCASN.
                      </p>
                    </div>
                  </section>
                </div>
              </article>
            </div>
          </div>
        )}
      </section>

      {/* POPUP BESAR PEMILIH INSTANSI (Logo + Nama Lengkap Kementerian/Badan) */}
      {pickerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pilih Instansi Surat Edaran"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          onClick={() => setPickerOpen(false)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-[26px] border border-slate-200/90 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Modal + Pencarian */}
            <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-ink">
                    Pilih Kementerian atau Lembaga
                  </h3>
                  <p className="mt-0.5 text-[12.5px] text-muted">
                    Tersedia {instansiList.length} rangkuman surat edaran &amp; PDF resmi CPNS 2026.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPickerOpen(false)}
                  aria-label="Tutup daftar instansi"
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200 hover:text-ink"
                >
                  <X aria-hidden className="size-4" />
                </button>
              </div>

              <div className="relative mt-3.5">
                <Search
                  aria-hidden
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  autoFocus
                  value={pickerQuery}
                  onChange={(e) => setPickerQuery(e.target.value)}
                  placeholder="Cari nama kementerian, badan, atau singkatan…"
                  className="h-10 w-full rounded-full border border-slate-200 bg-slate-50 pl-10 pr-4 text-[13.5px] text-ink placeholder:text-slate-400 focus:border-maroon-600 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Daftar Instansi Scrollable (Grid 2-3 Kolom dengan Logo + Nama Lengkap) */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
              {filteredInstansi.length === 0 ? (
                <p className="py-12 text-center text-[13.5px] text-muted">
                  Tidak ada instansi yang cocok dengan &ldquo;{pickerQuery}&rdquo;.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredInstansi.map((inst) => {
                    const active = selectedSlug === inst.slug;
                    const displayKuota = inst.totalKuota ?? inst.liveKuota;
                    return (
                      <button
                        key={inst.slug}
                        type="button"
                        onClick={() => handleSelectInstansi(inst.slug)}
                        className={`group flex items-center gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                          active
                            ? "border-maroon-600 bg-maroon-50/40 ring-1 ring-maroon-600/20"
                            : "border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-slate-100 bg-slate-50 p-1.5">
                          <InstansiLogo logo={inst.logo} nama={inst.namaResmi} singkatan={inst.singkatan} size={32} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`line-clamp-2 text-[13px] font-semibold leading-snug ${
                              active ? "text-maroon-600" : "text-ink group-hover:text-maroon-600"
                            }`}
                          >
                            {inst.namaResmi}
                          </p>
                          <p className="mt-1 font-mono text-[11px] text-muted tabular-nums">
                            {inst.singkatan}
                            {displayKuota ? ` · ${num(displayKuota)} formasi` : ""}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
