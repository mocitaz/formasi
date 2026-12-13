"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  Scale,
  Search,
  ShieldAlert,
  Sparkles,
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
  const [phaseFilter, setPhaseFilter] = useState<"ALL" | TimelinePhase>("ALL");
  const [highlightOnly, setHighlightOnly] = useState(false);

  // Selector Instansi (pilih dulu baru tampil)
  const [instansiQuery, setInstansiQuery] = useState("");
  const [selectedSlug, setSelectedSlug] = useState<string>(() =>
    instansiList.some((i) => i.slug === initialSlug) ? initialSlug : "",
  );

  // Sinkronkan waktu real-time di klien setelah hidrasi agar tidak terjadi SSR mismatch
  useEffect(() => {
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  const enrichedStages = useMemo(
    () =>
      stages.map((s) => ({
        ...s,
        status: getStageStatus(s, nowMs),
        daysToStart: daysUntil(parseWibStart(s.startDate).getTime(), nowMs),
        daysToEnd: daysUntil(parseWibEnd(s.endDate).getTime(), nowMs),
      })),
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

  const filteredInstansi = useMemo(() => {
    const q = instansiQuery.trim().toLowerCase();
    if (!q) return instansiList;
    return instansiList.filter(
      (i) =>
        i.namaResmi.toLowerCase().includes(q) ||
        i.singkatan.toLowerCase().includes(q) ||
        (i.nomorPengumuman?.toLowerCase().includes(q) ?? false),
    );
  }, [instansiList, instansiQuery]);

  const selectedInstansi = useMemo(
    () => instansiList.find((i) => i.slug === selectedSlug) ?? null,
    [instansiList, selectedSlug],
  );

  const handleSelectInstansi = (slug: string) => {
    setSelectedSlug(slug);
    router.replace(`/informasi?instansi=${encodeURIComponent(slug)}`, { scroll: false });
  };

  return (
    <div className="space-y-10">
      {/* ================= BAGIAN 1: JADWAL UTAMA BKN (RINGKAS & LANGSUNG TIMELINE) ================= */}
      <section aria-labelledby="jadwal-utama-heading" className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[#DC2626]">
              Jadwal Induk Resmi BKN
            </p>
            <h2
              id="jadwal-utama-heading"
              className="mt-1 text-[22px] font-semibold tracking-[-0.03em] text-ink sm:text-[26px]"
            >
              Jadwal Seleksi CPNS 2026
            </h2>
            <p className="mt-0.5 text-[13px] text-muted">
              Surat Kepala BKN Nomor {meta.nomorSurat} ({meta.tanggalSurat}) · {completedCount}/{stages.length} tahap selesai.
            </p>
          </div>
          <a
            href={meta.pdfPath}
            download
            className="inline-flex h-9 shrink-0 items-center gap-1.5 self-start rounded-xl border border-[#EDEDF0] bg-white px-3.5 text-[12.5px] font-semibold text-ink transition-colors hover:bg-[#F5F5F7]"
          >
            <Download aria-hidden className="size-3.5 text-[#DC2626]" />
            Unduh PDF Jadwal BKN
          </a>
        </div>

        {/* Langsung Timeline Utama */}
        <div className="rounded-[26px] bg-[#F5F5F7] p-4 sm:p-5">
          {/* Bar Status & Countdown 1 baris ringkas */}
          {(activeStages.length > 0 || nextUpcoming) ? (
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#EDEDF0] bg-white px-4 py-3 text-[12.5px]">
              <div className="flex flex-wrap items-center gap-2">
                {activeStages[0] ? (
                  <>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#DC2626]">
                      <span className="size-1.5 rounded-full bg-[#DC2626]" />
                      Sedang Berlangsung
                    </span>
                    <span className="font-semibold text-ink">{activeStages[0].kegiatan}</span>
                    <span className="font-semibold tabular-nums text-[#DC2626]">(H-{activeStages[0].daysToEnd})</span>
                  </>
                ) : null}
              </div>
              {nextUpcoming ? (
                <div className="flex items-center gap-1.5 text-[12px] text-muted">
                  <Clock aria-hidden className="size-3.5" />
                  <span>
                    Berikutnya: <strong className="font-semibold text-ink">{nextUpcoming.kegiatan}</strong> · H-
                    {nextUpcoming.daysToStart}
                  </span>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Filter Fase & Daftar 27 Tahapan Kronologis */}
          <div className="rounded-[20px] border border-[#EDEDF0] bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0F0F3] pb-3.5">
              <div className="-mx-1 flex w-full flex-nowrap items-center gap-1.5 overflow-x-auto px-1 pb-1 sm:mx-0 sm:w-auto sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
                {PHASES.map((ph) => {
                  const active = phaseFilter === ph;
                  return (
                    <button
                      key={ph}
                      type="button"
                      onClick={() => setPhaseFilter(ph)}
                      className={`h-8 shrink-0 whitespace-nowrap rounded-full px-3 text-[12px] font-medium transition-colors ${
                        active ? "bg-[#0F172A] text-white" : "bg-[#F5F5F7] text-[#475569] hover:text-ink"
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
                className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium transition-colors ${
                  highlightOnly ? "bg-red-50 text-[#DC2626] ring-1 ring-red-200" : "bg-[#F5F5F7] text-[#475569] hover:text-ink"
                }`}
              >
                <Sparkles aria-hidden className="size-3.5" />
                Tanggal Penting Saja
              </button>
            </div>

            <ol className="mt-2 divide-y divide-[#F3F4F6]">
              {visibleStages.map((s) => (
                <li
                  key={s.no}
                  className={`flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between ${
                    s.status === "BERLANGSUNG" ? "-mx-3 rounded-xl bg-red-50/45 px-3" : ""
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={`mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums ${
                        s.status === "SELESAI"
                          ? "bg-emerald-50 text-emerald-700"
                          : s.status === "BERLANGSUNG"
                            ? "bg-[#DC2626] text-white"
                            : "bg-[#F5F5F7] text-[#475569]"
                      }`}
                    >
                      {s.status === "SELESAI" ? <CheckCircle2 aria-hidden className="size-3.5" /> : s.no}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[13.5px] font-semibold text-ink">{s.kegiatan}</p>
                        <span className="rounded bg-[#F5F5F7] px-1.5 py-0.5 text-[10.5px] font-medium text-muted">
                          {s.phase}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[12px] text-muted">{s.jadwalText}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 pl-9 sm:pl-0">
                    {s.status === "SELESAI" ? (
                      <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        Selesai
                      </span>
                    ) : s.status === "BERLANGSUNG" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#DC2626] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                        Sedang Berlangsung · H-{s.daysToEnd}
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-[#F5F5F7] px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#475569]">
                        Akan Datang · H-{s.daysToStart}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ol>

            <p className="mt-4 border-t border-[#F0F0F3] pt-3 text-[11.5px] text-muted">
              Sumber resmi: Surat Kepala BKN Nomor <strong>{meta.nomorSurat}</strong> tanggal {meta.tanggalSurat} ({meta.dasarHukum}), ditandatangani {meta.penandatangan}.
            </p>
          </div>
        </div>
      </section>

      {/* ================= BAGIAN 2: RANGKUMAN SURAT EDARAN INSTANSI ================= */}
      <section id="rangkuman-instansi" aria-labelledby="edaran-instansi-heading" className="scroll-mt-20 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[#DC2626]">
              Rangkuman Surat Edaran Resmi
            </p>
            <h2
              id="edaran-instansi-heading"
              className="mt-1 text-[22px] font-semibold tracking-[-0.03em] text-ink sm:text-[26px]"
            >
              Informasi Detail &amp; PDF Pengumuman Instansi
            </h2>
            <p className="mt-0.5 text-[13px] text-muted">
              Pilih instansi di bawah untuk membaca rangkuman syarat khusus, bobot SKB, dokumen wajib, dan mengunduh PDF resminya.
            </p>
          </div>

          {/* Pencarian Cepat Instansi */}
          <div className="relative w-full sm:w-72">
            <Search
              aria-hidden
              className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              value={instansiQuery}
              onChange={(e) => setInstansiQuery(e.target.value)}
              placeholder={`Cari dari ${instansiList.length} instansi…`}
              className="h-9 w-full rounded-xl border border-[#EDEDF0] bg-white pl-9 pr-3.5 text-[13px] text-ink placeholder:text-muted focus:border-ink focus:outline-none"
            />
          </div>
        </div>

        {/* Selector Grid Instansi */}
        <div className="rounded-[26px] bg-[#F5F5F7] p-4 sm:p-5">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredInstansi.map((inst) => {
              const active = selectedSlug === inst.slug;
              const displayKuota = inst.totalKuota ?? inst.liveKuota;
              return (
                <button
                  key={inst.slug}
                  type="button"
                  onClick={() => handleSelectInstansi(inst.slug)}
                  aria-pressed={active}
                  className={`flex items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left transition-all ${
                    active
                      ? "border-[#DC2626] bg-white shadow-xs ring-1 ring-[#DC2626]"
                      : "border-[#EDEDF0] bg-white hover:border-ink/30"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <InstansiLogo logo={inst.logo} nama={inst.namaResmi} singkatan={inst.singkatan} size={32} />
                    <div className="min-w-0">
                      <p className={`truncate text-[12.5px] font-semibold ${active ? "text-[#DC2626]" : "text-ink"}`}>
                        {inst.singkatan}
                      </p>
                      <p className="truncate text-[11px] text-muted">
                        {displayKuota ? `${num(displayKuota)} formasi` : "Lihat edaran"}
                      </p>
                    </div>
                  </div>
                  <ArrowRight
                    aria-hidden
                    className={`size-3.5 shrink-0 ${active ? "text-[#DC2626]" : "text-muted/60"}`}
                  />
                </button>
              );
            })}
          </div>

          {filteredInstansi.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-muted">
              Tidak ada instansi yang cocok dengan kata kunci &ldquo;{instansiQuery}&rdquo;.
            </p>
          ) : null}

          {/* Detail Panel Instansi Terpilih */}
          <div className="mt-5">
            {!selectedInstansi ? (
              <div className="rounded-[20px] border border-dashed border-[#D8DCE3] bg-white px-6 py-10 text-center">
                <span className="mx-auto inline-flex size-11 items-center justify-center rounded-2xl bg-[#F5F5F7] text-[#DC2626]">
                  <FileText aria-hidden className="size-5" />
                </span>
                <h3 className="mt-3 text-[15.5px] font-semibold text-ink">Pilih instansi terlebih dahulu</h3>
                <p className="mx-auto mt-1 max-w-md text-[13px] text-muted">
                  Klik salah satu dari {instansiList.length} instansi di atas untuk menampilkan rangkuman surat edaran,
                  persyaratan khusus, bobot SKB, dokumen wajib, dan tombol unduh PDF resminya.
                </p>
              </div>
            ) : (
              <article className="space-y-4 rounded-[22px] border border-[#EDEDF0] bg-white p-5 sm:p-6">
                {/* Header Instansi: Identitas & Aksi sejajar rapi, ringkasan kuota di strip bawah */}
                <div className="space-y-4 border-b border-[#F0F0F3] pb-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex min-w-0 items-center gap-3.5">
                      <InstansiLogo
                        logo={selectedInstansi.logo}
                        nama={selectedInstansi.namaResmi}
                        singkatan={selectedInstansi.singkatan}
                        size={48}
                      />
                      <div className="min-w-0">
                        <h3 className="text-[18px] font-semibold leading-snug tracking-[-0.025em] text-ink sm:text-[21px]">
                          {selectedInstansi.namaResmi}
                        </h3>
                        {(selectedInstansi.nomorPengumuman || selectedInstansi.tanggalPengumuman) ? (
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-muted">
                            {selectedInstansi.nomorPengumuman ? (
                              <span className="font-mono text-[11.5px] font-medium text-[#475569]">
                                No. {selectedInstansi.nomorPengumuman}
                              </span>
                            ) : null}
                            {selectedInstansi.nomorPengumuman && selectedInstansi.tanggalPengumuman ? (
                              <span aria-hidden className="text-[#CBD5E1]">·</span>
                            ) : null}
                            {selectedInstansi.tanggalPengumuman ? (
                              <span>{selectedInstansi.tanggalPengumuman}</span>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {/* Tombol Aksi Ringkas & Seimbang */}
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {selectedInstansi.pdfPath ? (
                        <a
                          href={selectedInstansi.pdfPath}
                          download
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#DC2626] px-3.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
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
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-[12.5px] font-semibold text-ink transition-colors hover:bg-[#F8FAFC]"
                        >
                          Situs Resmi
                          <ExternalLink aria-hidden className="size-3.5 text-muted" />
                        </a>
                      ) : null}
                      <Link
                        href={`/cari?instansi=${selectedInstansi.slug}`}
                        className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#F5F5F7] px-3.5 text-[12.5px] font-medium text-ink transition-colors hover:bg-[#EAEAEF]"
                      >
                        Lihat Formasi <ArrowRight aria-hidden className="size-3.5" />
                      </Link>
                    </div>
                  </div>

                  {/* Strip Ringkasan Kuota & Distribusi (Full-Width, Tidak Bertumpuk) */}
                  {(selectedInstansi.totalKuota || selectedInstansi.liveKuota || selectedInstansi.kuotaCatatan) ? (
                    <div className="flex flex-col gap-2.5 rounded-xl border border-[#EDEDF0] bg-[#FAFAFB] px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
                      {(selectedInstansi.totalKuota || selectedInstansi.liveKuota) ? (
                        <div className="flex shrink-0 items-baseline gap-2 sm:border-r sm:border-[#E5E7EB] sm:pr-4">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                            {selectedInstansi.totalKuota ? "Kuota PDF" : "Kuota BKN"}
                          </span>
                          <span className="text-[16px] font-bold tabular-nums tracking-[-0.02em] text-[#DC2626]">
                            {num(selectedInstansi.totalKuota ?? selectedInstansi.liveKuota ?? 0)}
                            <span className="ml-1 text-[12px] font-medium text-muted">formasi</span>
                          </span>
                        </div>
                      ) : null}
                      {selectedInstansi.kuotaCatatan ? (
                        <p className="min-w-0 text-[12.5px] leading-relaxed text-[#475569]">
                          {selectedInstansi.kuotaCatatan}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                {/* Rangkuman Eksekutif */}
                <div className="rounded-2xl bg-[#FAFAFB] p-4 sm:p-5">
                  <h4 className="flex items-center gap-2 text-[14px] font-semibold text-ink">
                    <FileCheck2 aria-hidden className="size-4 text-[#DC2626]" />
                    Rangkuman Eksekutif
                  </h4>
                  <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-[#334155]">
                    {selectedInstansi.rangkumanEksekutif.map((poin, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="mt-1 inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-red-50 text-[10px] font-bold text-[#DC2626]">
                          {idx + 1}
                        </span>
                        <span>{poin}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* 2x2 Detail Grid */}
                <div className="grid gap-4 lg:grid-cols-2">
                  {/* Persyaratan Khusus */}
                  <div className="rounded-2xl border border-[#EDEDF0] p-4 sm:p-5">
                    <h4 className="flex items-center gap-2 text-[14px] font-semibold text-ink">
                      <ShieldAlert aria-hidden className="size-4 text-[#DC2626]" />
                      Persyaratan Khusus &amp; Ketentuan Penting
                    </h4>
                    <ul className="mt-3 space-y-2 text-[12.5px] leading-relaxed text-[#334155]">
                      {selectedInstansi.persyaratanKhusus.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#DC2626]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Tahapan & Bobot */}
                  <div className="rounded-2xl border border-[#EDEDF0] p-4 sm:p-5">
                    <h4 className="flex items-center gap-2 text-[14px] font-semibold text-ink">
                      <Scale aria-hidden className="size-4 text-[#0F172A]" />
                      Tahapan Seleksi &amp; Bobot Nilai
                    </h4>
                    <ul className="mt-3 space-y-2 text-[12.5px] leading-relaxed text-[#334155]">
                      {selectedInstansi.tahapanDanBobot.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#0F172A]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Dokumen Wajib */}
                  <div className="rounded-2xl border border-[#EDEDF0] p-4 sm:p-5">
                    <h4 className="flex items-center gap-2 text-[14px] font-semibold text-ink">
                      <ClipboardList aria-hidden className="size-4 text-emerald-700" />
                      Dokumen Wajib Unggah
                    </h4>
                    <ul className="mt-3 space-y-2 text-[12.5px] leading-relaxed text-[#334155]">
                      {selectedInstansi.dokumenWajib.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 aria-hidden className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Jadwal Khusus */}
                  <div className="flex flex-col justify-between rounded-2xl border border-[#EDEDF0] p-4 sm:p-5">
                    <div>
                      <h4 className="flex items-center gap-2 text-[14px] font-semibold text-ink">
                        <CalendarClock aria-hidden className="size-4 text-[#475569]" />
                        Catatan Jadwal Khusus Instansi
                      </h4>
                      <p className="mt-3 text-[13px] leading-relaxed text-[#334155]">
                        {selectedInstansi.jadwalKhusus}
                      </p>
                    </div>
                    <div className="mt-4 rounded-xl bg-[#F5F5F7] px-3.5 py-2.5 text-[11.5px] text-muted">
                      Seluruh informasi di atas dirangkum langsung dari dokumen PDF pengumuman resmi instansi. Selalu
                      verifikasi rincian lampiran jabatan pada PDF sebelum mendaftar di SSCASN.
                    </div>
                  </div>
                </div>
              </article>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
