"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  Calculator,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileDown,
  FileText,
} from "lucide-react";
import { InstansiLogo } from "@/components/InstansiLogo";
import type { InstansiEdaranInfo } from "@/lib/timeline-types";

export type PadananInfo = {
  slug: string;
  status: "resmi" | "info" | "tidak_tersedia";
  sumberLabel?: string;
  sumberUrl?: string;
  catatan?: string;
};

type TabKey = "syarat" | "skb" | "dokumen";

const PAGES: { key: TabKey; pageNo: number; label: string; shortLabel: string }[] = [
  { key: "syarat", pageNo: 1, label: "Syarat Kritis", shortLabel: "Hal. 1 · Syarat" },
  { key: "skb", pageNo: 2, label: "Bobot SKB (60%)", shortLabel: "Hal. 2 · SKB" },
  { key: "dokumen", pageNo: 3, label: "Dokumen & Jadwal", shortLabel: "Hal. 3 · Dokumen" },
];

export function InstansiEdaranTabs({
  edaran,
  padanan,
  instansiNama,
  instansiLogo,
  instansiSingkatan,
  officialUrl,
  officialLabel,
}: {
  edaran: InstansiEdaranInfo;
  padanan: PadananInfo | null;
  instansiNama: string;
  instansiLogo: string | null;
  instansiSingkatan: string;
  officialUrl?: string | null;
  officialLabel?: string | null;
}) {
  const [tab, setTab] = useState<TabKey>("syarat");
  const currentIdx = PAGES.findIndex((p) => p.key === tab);
  const currentPage = PAGES[currentIdx] ?? PAGES[0];

  const goPrev = () => {
    if (currentIdx > 0) setTab(PAGES[currentIdx - 1].key);
  };
  const goNext = () => {
    if (currentIdx < PAGES.length - 1) setTab(PAGES[currentIdx + 1].key);
  };

  return (
    <section
      aria-label={`Pratinjau Surat Edaran ${instansiSingkatan}`}
      className="overflow-hidden rounded-[22px] border border-slate-200/90 bg-[#EEF2F7] shadow-[0_14px_38px_-26px_rgba(15,23,42,0.16)]"
    >
      {/* 1. PDF VIEWER TOOLBAR */}
      <div className="border-b border-slate-200/90 bg-white px-4 py-3 sm:px-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-ink ring-1 ring-slate-200/80">
              <FileText aria-hidden className="size-4.5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-[14.5px] font-semibold tracking-[-0.02em] text-ink">
                Surat Edaran Resmi {instansiSingkatan} 2026
              </h2>
              <p className="truncate text-[12px] text-slate-500">
                No. {edaran.nomorPengumuman} · {edaran.tanggalPengumuman}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="Halaman Pratinjau Dokumen"
              className="grid flex-1 grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 sm:flex sm:flex-none"
            >
              {PAGES.map((p) => {
                const active = tab === p.key;
                return (
                  <button
                    key={p.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(p.key)}
                    className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-all ${
                      active
                        ? "bg-white text-ink shadow-[0_1px_3px_rgba(15,23,42,0.1)]"
                        : "text-slate-500 hover:text-ink"
                    }`}
                  >
                    <span className="hidden md:inline">{p.label}</span>
                    <span className="md:hidden">{p.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            {edaran.hasPdf && edaran.pdfPath && (
              <a
                href={edaran.pdfPath}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8.5 flex-1 items-center justify-center gap-1.5 rounded-xl bg-maroon-600 px-3 text-[12px] font-semibold text-white transition-colors hover:bg-maroon-700 sm:flex-none sm:px-3.5"
              >
                <FileDown aria-hidden className="size-3.5" />
                <span>Unduh PDF</span>
              </a>
            )}
            {padanan?.sumberUrl && (
              <a
                href={padanan.sumberUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex h-8.5 flex-1 items-center justify-center gap-1 rounded-xl px-3 text-[12px] font-semibold transition-colors sm:flex-none ${
                  padanan.status === "resmi"
                    ? "bg-[#0D9488] text-white hover:bg-[#0F766E]"
                    : "bg-[#D97706] text-white hover:bg-[#B45309]"
                }`}
              >
                <BookOpen aria-hidden className="size-3.5" />
                <span>Padanan</span>
                <ArrowUpRight aria-hidden className="size-3" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* 2. CANVAS + KERTAS DOKUMEN RESMI */}
      <div className="p-2.5 sm:p-6">
        <div className="mx-auto max-w-[920px] overflow-hidden rounded-xl border border-slate-300/75 bg-white shadow-[0_18px_44px_-24px_rgba(15,23,42,0.2)]">
          {/* Kop Surat Resmi dengan Logo Instansi */}
          <div className="border-b-2 border-slate-900 bg-[#FCFDFE] px-4 py-3.5 sm:px-8 sm:py-5">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white p-1.5 shadow-2xs sm:size-13">
                  <InstansiLogo
                    nama={instansiNama}
                    logo={instansiLogo}
                    singkatan={instansiSingkatan}
                    size={34}
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.07em] text-slate-500 sm:text-[11px]">
                    Pengumuman Pengadaan CPNS TA 2026
                  </p>
                  <h3 className="mt-0.5 text-[14.5px] font-bold leading-snug tracking-[-0.02em] text-ink sm:text-[18px]">
                    {edaran.namaResmi}
                  </h3>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500 sm:text-[12px]">
                    No. {edaran.nomorPengumuman} · {edaran.tanggalPengumuman}
                  </p>
                </div>
              </div>

              <div className="hidden shrink-0 sm:block">
                <span className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11.5px] font-semibold text-slate-600">
                  Hal. {currentPage.pageNo} / {PAGES.length}
                </span>
              </div>
            </div>
          </div>

          {/* Isi Lembar Dokumen */}
          <div className="px-5 py-5 sm:px-8 sm:py-6">
            {tab === "syarat" && (
              <div className="space-y-5">
                {edaran.rangkumanEksekutif.length > 0 && (
                  <div>
                    <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-slate-500">
                      1. Ikhtisar Pengumuman
                    </p>
                    <ul className="mt-2.5 space-y-2 border-l-2 border-slate-200 pl-4 text-[13.5px] leading-relaxed text-slate-700">
                      {edaran.rangkumanEksekutif.slice(0, 3).map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-ink">
                    2. Persyaratan Khusus &amp; Ketentuan Kritis
                  </p>
                  <ol className="mt-2.5 divide-y divide-slate-100 border-y border-slate-200/80">
                    {edaran.persyaratanKhusus.map((item, idx) => (
                      <li key={item} className="grid grid-cols-[24px_1fr] gap-2.5 py-2.5 text-[13.5px] leading-relaxed text-slate-700">
                        <span className="text-[12.5px] font-bold text-slate-400 tabular-nums">
                          {idx + 1}.
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Lampiran Status Padanan */}
                <div className="rounded-xl border border-slate-200/90 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[12.5px] font-bold text-ink">
                      3. Ketentuan Padanan Kualifikasi Pendidikan
                    </p>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                        padanan?.status === "resmi"
                          ? "bg-[#0D9488] text-white"
                          : padanan?.status === "info"
                            ? "bg-[#D97706] text-white"
                            : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {padanan?.status === "resmi"
                        ? "PDF / Laman Resmi"
                        : padanan?.status === "info"
                          ? "Perlu Konfirmasi"
                          : "Wajib 1-to-1 Ijazah"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600">
                    {padanan?.catatan ??
                      `Belum ada dokumen PDF padanan khusus dari ${instansiSingkatan}. Nama program studi pada ijazah wajib sama persis dengan kualifikasi SSCASN.`}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-4 text-[12.5px] font-semibold">
                    {padanan?.sumberUrl && (
                      <a
                        href={padanan.sumberUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-ink underline decoration-slate-300 underline-offset-4 hover:text-slate-600"
                      >
                        <span>{padanan.sumberLabel || "Buka Sumber Padanan"}</span>
                        <ArrowUpRight aria-hidden className="size-3.5" />
                      </a>
                    )}
                    <Link href="/padanan" className="text-ink underline decoration-slate-300 underline-offset-4 hover:text-slate-600">
                      Direktori Padanan Nasional →
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {tab === "skb" && (
              <div className="space-y-5">
                <div>
                  <div className="flex items-center justify-between">
                    <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-slate-500">
                      1. Bobot Integrasi Nilai Akhir
                    </p>
                    <span className="text-[12px] font-semibold text-ink">40% SKD · 60% SKB</span>
                  </div>
                  <div className="mt-2.5 flex h-4 w-full overflow-hidden rounded-md bg-slate-100">
                    <div
                      className="flex items-center justify-center bg-slate-900 text-[10.5px] font-bold text-white"
                      style={{ width: "40%" }}
                    >
                      SKD 40%
                    </div>
                    <div
                      className="flex items-center justify-center bg-maroon-600 text-[10.5px] font-bold text-white"
                      style={{ width: "60%" }}
                    >
                      SKB 60%
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-ink">
                    2. Rincian Tahapan &amp; Komponen SKB
                  </p>
                  <ol className="mt-2.5 divide-y divide-slate-100 border-y border-slate-200/80">
                    {edaran.tahapanDanBobot.map((item, idx) => (
                      <li key={item} className="grid grid-cols-[24px_1fr] gap-2.5 py-3 text-[13.5px] leading-relaxed text-slate-700">
                        <span className="text-[12.5px] font-bold text-slate-400 tabular-nums">
                          {idx + 1}.
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3 ring-1 ring-slate-200/70">
                  <span className="text-[12.5px] text-slate-600">Simulasikan nilai akhir 40% SKD + 60% SKB:</span>
                  <Link
                    href="/skb"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-[12px] font-semibold text-ink ring-1 ring-slate-200/90 transition-colors hover:bg-slate-50"
                  >
                    <Calculator aria-hidden className="size-3.5 text-slate-600" />
                    <span>Kalkulator 40/60</span>
                  </Link>
                </div>
              </div>
            )}

            {tab === "dokumen" && (
              <div className="space-y-5">
                <div>
                  <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-ink">
                    1. Daftar Dokumen Unggah SSCASN
                  </p>
                  <ul className="mt-2.5 divide-y divide-slate-100 border-y border-slate-200/80">
                    {edaran.dokumenWajib.map((doc) => (
                      <li key={doc} className="flex items-start gap-2.5 py-2.5 text-[13.5px] leading-relaxed text-slate-700">
                        <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-[#0D9488]" />
                        <span>{doc}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-slate-200/90 bg-slate-50 p-4">
                  <div className="flex items-start gap-2.5">
                    <CalendarClock aria-hidden className="mt-0.5 size-4 shrink-0 text-slate-600" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] font-bold text-ink">
                        2. Jadwal Khusus &amp; Tautan Dokumen Asli
                      </p>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600">{edaran.jadwalKhusus}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {edaran.hasPdf && edaran.pdfPath && (
                          <a
                            href={edaran.pdfPath}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-8.5 items-center gap-1.5 rounded-lg bg-maroon-600 px-3.5 text-[12px] font-semibold text-white hover:bg-maroon-700"
                          >
                            <FileDown aria-hidden className="size-3.5" />
                            Unduh PDF Pengumuman
                          </a>
                        )}
                        {(officialUrl || edaran.situsResmi) && (
                          <a
                            href={officialUrl || edaran.situsResmi || undefined}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-8.5 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-[12px] font-semibold text-ink hover:bg-slate-50"
                          >
                            <span>{officialLabel || "Portal Resmi Instansi"}</span>
                            <ArrowUpRight aria-hidden className="size-3.5 text-slate-400" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer Lembar Dokumen */}
          <div className="flex items-center justify-between border-t border-slate-200/80 bg-[#FAFBFD] px-5 py-3 text-[12px] text-slate-500 sm:px-8">
            <span className="font-medium">
              Halaman {currentPage.pageNo} dari {PAGES.length}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goPrev}
                disabled={currentIdx <= 0}
                className="inline-flex h-7.5 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[12px] font-semibold text-ink transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft aria-hidden className="size-3.5" />
                <span>Sebelumnya</span>
              </button>
              <button
                type="button"
                onClick={goNext}
                disabled={currentIdx >= PAGES.length - 1}
                className="inline-flex h-7.5 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[12px] font-semibold text-ink transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span>Berikutnya</span>
                <ChevronRight aria-hidden className="size-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
