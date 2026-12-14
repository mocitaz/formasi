"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  BarChart3,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  CreditCard,
  Download,
  FileCheck2,
  FileText,
  History,
  Home,
  LayoutDashboard,
  Menu,
  Play,
  Printer,
  Scale,
  Search,
  ShieldCheck,
  Target,
  UserCog,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import { ExamDiagnosisPanel } from "./ExamDiagnosisPanel";
import { Logo } from "./Logo";
import { QuestionContent } from "./QuestionContent";
import { UserAvatar } from "./UserAvatar";
import { computeSubTopicRadar } from "@/lib/tryout/analytics";
import { buildCertificateSvg } from "@/lib/tryout/certificate-svg";
import type { BankQuestion } from "@/lib/tryout/taxonomy";
import type { AttemptRecord } from "@/lib/tryout/runtime";
import type { SafeZonePrediction } from "@/lib/tryout/predictor";
import { num } from "@/lib/format";

function fmtClock(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

const TIER_SHORT: Record<string, string> = {
  FREE: "Starter",
  ECERAN: "Tiket Tryout Nasional",
  SKD_INTENSIF: "SKD Intensif",
  ALL_ACCESS: "All-Access",
};

export function AttemptReportClient({
  user,
  attempt,
  questions,
  pkgTitle,
  prediction,
}: {
  user: { name: string; email: string; avatarUrl: string | null; activeTier: string; role: string };
  attempt: AttemptRecord;
  questions: BankQuestion[];
  pkgTitle: string;
  prediction: SafeZonePrediction;
}) {
  const isSkb = attempt.examType === "SKB" || (attempt.scoreSkb ?? 0) > 0;
  const [tab, setTab] = useState<"diagnosis" | "review">("diagnosis");
  const [reviewFilter, setReviewFilter] = useState<"ALL" | "WRONG" | "TWK" | "TIU" | "TKP">("ALL");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [printMode, setPrintMode] = useState<"certificate" | "report">("report");
  const [printMenuOpen, setPrintMenuOpen] = useState(false);
  const printMenuRef = useRef<HTMLDivElement>(null);

  const certNo = `PC/${isSkb ? "SKB" : "SKD"}-2026/${attempt.id.replace(/[^a-zA-Z0-9]/g, "").slice(-8).toUpperCase()}`;
  const formattedDate = new Date(attempt.submittedAt).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
  const subTopicRadar = useMemo(() => computeSubTopicRadar(attempt, questions), [attempt, questions]);
  const maxPossibleScore = Math.max(1, questions.length) * 5;
  const skbScore = attempt.scoreSkb ?? attempt.scoreTotal;
  const skbScale100 = ((skbScore / maxPossibleScore) * 100).toFixed(1);
  const skbWeight60 = ((skbScore / maxPossibleScore) * 60).toFixed(1);

  useEffect(() => {
    if (!printMenuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (printMenuRef.current && !printMenuRef.current.contains(e.target as Node)) {
        setPrintMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [printMenuOpen]);

  const triggerPrint = (modeToPrint: "certificate" | "report") => {
    setPrintMode(modeToPrint);
    setPrintMenuOpen(false);
    // Tunggu 1 frame agar DOM print template & @page orientation ter-render sebelum dialog print terbuka
    window.setTimeout(() => {
      window.print();
    }, 80);
  };

  const filteredReview = questions.filter((q) => {
    const a = attempt.answers[q.id];
    if (reviewFilter === "WRONG") return (a?.score ?? 0) < 5;
    if (reviewFilter === "TWK" || reviewFilter === "TIU" || reviewFilter === "TKP") return q.category === reviewFilter;
    return true;
  });

  const certificateSvg = useMemo(
    () =>
      buildCertificateSvg({
        certNo,
        userName: attempt.userName,
        pkgTitle,
        instansiNama: attempt.instansiNama ?? "Nasional",
        jalurKebutuhan: attempt.jalurKebutuhan,
        dateLabel: formattedDate,
        durationLabel: fmtClock(attempt.durationSec),
        isSkb,
        passedPg: attempt.passedPg,
        scoreTwk: attempt.scoreTwk,
        scoreTiu: attempt.scoreTiu,
        scoreTkp: attempt.scoreTkp,
        scoreTotal: attempt.scoreTotal,
        maxScore: maxPossibleScore,
        skbScore,
        skbScale100,
        skbWeight60,
        questionCount: questions.length,
      }),
    [
      certNo,
      attempt.userName,
      attempt.instansiNama,
      attempt.jalurKebutuhan,
      attempt.durationSec,
      attempt.passedPg,
      attempt.scoreTwk,
      attempt.scoreTiu,
      attempt.scoreTkp,
      attempt.scoreTotal,
      pkgTitle,
      formattedDate,
      isSkb,
      maxPossibleScore,
      skbScore,
      skbScale100,
      skbWeight60,
      questions.length,
    ],
  );

  const downloadFormalCertificate = () => {
    const img = new window.Image();
    const blob = new Blob([certificateSvg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1600;
      canvas.height = 1131;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#FBFBF9";
        ctx.fillRect(0, 0, 1600, 1131);
        ctx.drawImage(img, 0, 0, 1600, 1131);
        const a = document.createElement("a");
        a.download = `sertifikat-cat-portalcpns-${attempt.id.slice(-6)}.png`;
        a.href = canvas.toDataURL("image/png");
        a.click();
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  };

  const renderSidebar = () => (
    <div className="flex h-full flex-col bg-white px-3.5 py-4">
      <div className="flex h-10 items-center justify-between px-1.5">
        <Link href="/" className="inline-flex items-center">
          <Logo size="sm" />
        </Link>
        <Link
          href="/"
          title="Kembali ke beranda publik"
          className="inline-flex size-8 items-center justify-center rounded-full bg-[#F3F5F9] text-[#64748B] transition-colors hover:bg-[#E7EBF2] hover:text-[#0F172A]"
        >
          <Home aria-hidden className="size-3.5" />
        </Link>
      </div>

      <nav aria-label="Menu Dashboard" className="mt-4 flex-1 space-y-1 overflow-y-auto pr-0.5">
        <Link
          href="/dashboard"
          className="flex h-9 items-center gap-2.5 rounded-full px-3 text-[13px] font-medium text-[#475569] transition-colors hover:bg-[#F3F5F9] hover:text-[#0F172A]"
        >
          <LayoutDashboard aria-hidden className="size-4 shrink-0 text-[#64748B]" />
          <span className="truncate">Beranda</span>
        </Link>
        <Link
          href="/dashboard?tab=buku-salah"
          className="flex h-9 items-center gap-2.5 rounded-full px-3 text-[13px] font-medium text-[#475569] transition-colors hover:bg-[#F3F5F9] hover:text-[#0F172A]"
        >
          <BookmarkCheck aria-hidden className="size-4 shrink-0 text-[#64748B]" />
          <span className="truncate">Buku Salah</span>
        </Link>

        <div className="pt-1.5">
          <div className="flex h-9 items-center gap-2.5 px-3 text-[13px] font-medium text-[#334155]">
            <FileCheck2 aria-hidden className="size-4 shrink-0 text-[#64748B]" />
            <span className="truncate">Tryout &amp; Nilai</span>
          </div>
          <ul className="ml-5 mt-1 space-y-0.5 border-l border-[#ECEFF4] pl-2.5">
            <li>
              <Link
                href="/dashboard?tab=tryout"
                className="flex h-8 items-center gap-2 rounded-full px-3 text-[12.5px] text-[#64748B] transition-colors hover:bg-[#F3F5F9] hover:text-[#0F172A]"
              >
                <Play aria-hidden className="size-3.5 shrink-0" />
                <span className="truncate">Katalog Tryout</span>
              </Link>
            </li>
            <li>
              <Link
                href="/dashboard?tab=riwayat"
                className="flex h-8 items-center gap-2 rounded-full bg-[#DC2626] px-3 text-[12.5px] font-medium text-white shadow-[0_4px_12px_rgba(220,38,38,0.18)]"
              >
                <History aria-hidden className="size-3.5 shrink-0" />
                <span className="truncate">Riwayat &amp; Rapor</span>
              </Link>
            </li>
            <li>
              <Link
                href="/latihan"
                className="flex h-8 items-center gap-2 rounded-full px-3 text-[12.5px] text-[#64748B] transition-colors hover:bg-[#F3F5F9] hover:text-[#0F172A]"
              >
                <Zap aria-hidden className="size-3.5 shrink-0" />
                <span className="truncate">Latihan Harian</span>
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-1 pt-2">
          <Link
            href="/dashboard?tab=transaksi"
            className="flex h-9 items-center gap-2.5 rounded-full px-3 text-[13px] font-medium text-[#475569] transition-colors hover:bg-[#F3F5F9] hover:text-[#0F172A]"
          >
            <CreditCard aria-hidden className="size-4 shrink-0 text-[#64748B]" />
            <span className="truncate">Paket</span>
          </Link>
          <Link
            href="/dashboard?tab=profil"
            className="flex h-9 items-center gap-2.5 rounded-full px-3 text-[13px] font-medium text-[#475569] transition-colors hover:bg-[#F3F5F9] hover:text-[#0F172A]"
          >
            <UserCog aria-hidden className="size-4 shrink-0 text-[#64748B]" />
            <span className="truncate">Profil &amp; Target</span>
          </Link>
        </div>

        <div className="pt-1.5">
          <div className="flex h-9 items-center gap-2.5 px-3 text-[13px] font-medium text-[#334155]">
            <Compass aria-hidden className="size-4 shrink-0 text-[#64748B]" />
            <span className="truncate">Formasi CPNS</span>
          </div>
          <ul className="ml-5 mt-1 space-y-0.5 border-l border-[#ECEFF4] pl-2.5">
            <li>
              <Link
                href="/cari"
                className="flex h-8 items-center gap-2 rounded-full px-3 text-[12.5px] text-[#64748B] transition-colors hover:bg-[#F3F5F9] hover:text-[#0F172A]"
              >
                <Search aria-hidden className="size-3.5 shrink-0" />
                <span className="truncate">Cari Formasi</span>
              </Link>
            </li>
            <li>
              <Link
                href="/dashboard?tab=tersimpan"
                className="flex h-8 items-center gap-2 rounded-full px-3 text-[12.5px] text-[#64748B] transition-colors hover:bg-[#F3F5F9] hover:text-[#0F172A]"
              >
                <Bookmark aria-hidden className="size-3.5 shrink-0" />
                <span className="truncate">Tersimpan</span>
              </Link>
            </li>
            <li>
              <Link
                href="/dashboard?tab=bandingkan"
                className="flex h-8 items-center gap-2 rounded-full px-3 text-[12.5px] text-[#64748B] transition-colors hover:bg-[#F3F5F9] hover:text-[#0F172A]"
              >
                <Scale aria-hidden className="size-3.5 shrink-0" />
                <span className="truncate">Bandingkan</span>
              </Link>
            </li>
          </ul>
        </div>
      </nav>

      <div className="mt-3 border-t border-[#F1F3F7] pt-3">
        <Link
          href="/dashboard?tab=profil"
          className="flex items-center gap-2.5 rounded-2xl bg-[#F6F7FA] px-2.5 py-2 transition-colors hover:bg-[#ECEFF4]"
        >
          <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size="sm" tone="dark" className="size-8" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12.5px] font-semibold leading-tight text-[#0F172A]">
              {user.name}
            </span>
            <span className="block truncate text-[11px] text-[#64748B]">
              {TIER_SHORT[user.activeTier] ?? "Starter"}
            </span>
          </span>
        </Link>
      </div>
    </div>
  );

  return (
    <>
      <style>{`@media print { @page { size: ${printMode === "certificate" ? "A4 landscape" : "A4 portrait"}; margin: ${printMode === "certificate" ? "8mm" : "12mm"}; } body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; } }`}</style>

      {/* ==================== TEMPLATE CETAK RESMI (KONSISTEN DI SEMUA TAB) ==================== */}
      <div className="hidden print:block print:bg-white print:text-[#0F172A]">
        {printMode === "certificate" ? (
          /* TEMPLATE 1: SERTIFIKAT RESMI A4 LANDSCAPE (VEKTOR 100% IDENTIK DENGAN PNG) */
          <div
            className="mx-auto w-full [&>svg]:h-auto [&>svg]:w-full"
            dangerouslySetInnerHTML={{ __html: certificateSvg }}
          />
        ) : (
          /* TEMPLATE 2: RAPOR EVALUASI LENGKAP A4 PORTRAIT */
          <div className="mx-auto max-w-[186mm] space-y-5 text-[11.5px] leading-relaxed text-[#0F172A]">
            {/* Kop Rapor */}
            <div className="flex items-start justify-between border-b-2 border-[#0F172A] pb-3">
              <div>
                <Logo size="sm" />
                <p className="mt-1 text-[10px] text-slate-500">
                  Laporan Evaluasi Hasil Simulasi CAT CPNS 2026 · portalcpns.com
                </p>
              </div>
              <div className="text-right">
                <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">Nomor Rapor / Sertifikat</p>
                <p className="font-mono text-[12px] font-bold text-[#0F172A]">{certNo}</p>
                <p className="text-[10px] text-slate-500">{formattedDate}</p>
              </div>
            </div>

            {/* Biodata & Ringkasan Skor */}
            <div className="grid grid-cols-3 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="col-span-2 space-y-1">
                <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">Identitas &amp; Paket Ujian</p>
                <p className="text-[15px] font-bold text-[#0F172A]">{pkgTitle}</p>
                <p className="text-[11px] text-slate-600">
                  Peserta: <strong className="text-[#0F172A]">{attempt.userName}</strong> ({attempt.userEmail})
                </p>
                <p className="text-[11px] text-slate-600">
                  Target Instansi: <strong className="text-[#0F172A]">{attempt.instansiNama ?? "Nasional"}</strong> · Jalur:{" "}
                  <strong className="text-[#0F172A]">{attempt.jalurKebutuhan}</strong> · Durasi:{" "}
                  <strong className="text-[#0F172A]">{fmtClock(attempt.durationSec)}</strong>
                </p>
              </div>
              <div className="flex flex-col items-end justify-center border-l border-slate-200 pl-4 text-right">
                <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">Skor Kumulatif</p>
                <p className="text-[32px] font-extrabold leading-none text-[#DC2626] tabular-nums">{attempt.scoreTotal}</p>
                <p className={`mt-1 text-[10px] font-bold ${isSkb || attempt.passedPg ? "text-emerald-700" : "text-[#DC2626]"}`}>
                  {isSkb ? "SELESAI SIMULASI SKB" : attempt.passedPg ? "LOLOS PASSING GRADE" : "BELUM PASSING GRADE"}
                </p>
              </div>
            </div>

            {/* Rincian Subtes */}
            <div>
              <h2 className="mb-2 text-[12px] font-bold uppercase tracking-wider text-[#0F172A]">1. Ringkasan Skor per Subtes</h2>
              <table className="w-full border-collapse overflow-hidden rounded-lg border border-slate-200 text-[11px]">
                <thead>
                  <tr className="bg-slate-100 text-left text-[10px] font-bold uppercase text-slate-600">
                    <th className="border-b border-slate-200 px-3 py-2">Subtes</th>
                    <th className="border-b border-slate-200 px-3 py-2 text-right">Skor</th>
                    <th className="border-b border-slate-200 px-3 py-2 text-right">Ambang Batas / Acuan</th>
                    <th className="border-b border-slate-200 px-3 py-2 text-right">Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {isSkb ? (
                    <>
                      <tr>
                        <td className="px-3 py-2 font-semibold">SKB CAT ({questions.length} Soal)</td>
                        <td className="px-3 py-2 text-right font-bold tabular-nums">{skbScore}</td>
                        <td className="px-3 py-2 text-right tabular-nums">Maks {maxPossibleScore}</td>
                        <td className="px-3 py-2 text-right font-semibold text-emerald-700">Skala 100: {skbScale100}</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 font-semibold">Kontribusi Nilai Akhir (Bobot 60%)</td>
                        <td className="px-3 py-2 text-right font-bold tabular-nums">{skbWeight60}</td>
                        <td className="px-3 py-2 text-right">Maks 60.0</td>
                        <td className="px-3 py-2 text-right text-slate-600">Integrasi SKD 40% + SKB 60%</td>
                      </tr>
                    </>
                  ) : (
                    [
                      { name: "Tes Wawasan Kebangsaan (TWK)", val: attempt.scoreTwk, pg: 65 },
                      { name: "Tes Intelegensia Umum (TIU)", val: attempt.scoreTiu, pg: 80 },
                      { name: "Tes Karakteristik Pribadi (TKP)", val: attempt.scoreTkp, pg: 166 },
                    ].map((row) => (
                      <tr key={row.name}>
                        <td className="px-3 py-2 font-semibold">{row.name}</td>
                        <td className="px-3 py-2 text-right font-bold tabular-nums">{row.val}</td>
                        <td className="px-3 py-2 text-right tabular-nums">PG {row.pg}</td>
                        <td className={`px-3 py-2 text-right font-semibold ${row.val >= row.pg ? "text-emerald-700" : "text-[#DC2626]"}`}>
                          {row.val >= row.pg ? "Memenuhi PG" : `Kurang ${row.pg - row.val} poin`}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Prediktor Zona Aman */}
            {!isSkb && (
              <div className="rounded-xl border border-slate-200 p-3.5">
                <h2 className="text-[11.5px] font-bold uppercase tracking-wider text-[#0F172A]">
                  2. Prediksi Daya Saing Top 3× Kuota ({prediction.instansiNama})
                </h2>
                <p className="mt-1 text-[11px] text-slate-600">{prediction.summary}</p>
                <p className="mt-1.5 text-[10.5px] font-semibold text-[#0F172A]">
                  Proyeksi Skala 550: {prediction.projectedSkd550} · Target Aman Top 3×: {prediction.safeScoreMin}–{prediction.safeScoreMax}
                </p>
              </div>
            )}

            {/* Tabel Evaluasi Subtopik */}
            {subTopicRadar.length > 0 && (
              <div>
                <h2 className="mb-2 text-[12px] font-bold uppercase tracking-wider text-[#0F172A]">
                  {isSkb ? "2." : "3."} Evaluasi Penguasaan per Subtopik (Diurutkan dari Prioritas Perbaikan)
                </h2>
                <table className="w-full border-collapse overflow-hidden rounded-lg border border-slate-200 text-[10.5px]">
                  <thead>
                    <tr className="bg-slate-100 text-left text-[9.5px] font-bold uppercase text-slate-600">
                      <th className="border-b border-slate-200 px-2.5 py-1.5">Kategori</th>
                      <th className="border-b border-slate-200 px-2.5 py-1.5">Subtopik</th>
                      <th className="border-b border-slate-200 px-2.5 py-1.5 text-right">Soal</th>
                      <th className="border-b border-slate-200 px-2.5 py-1.5 text-right">Skor</th>
                      <th className="border-b border-slate-200 px-2.5 py-1.5 text-right">Akurasi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {subTopicRadar.slice(0, 14).map((item) => (
                      <tr key={`${item.category}-${item.subTopic}`}>
                        <td className="px-2.5 py-1.5 font-bold">{item.category}</td>
                        <td className="px-2.5 py-1.5">{item.subTopic}</td>
                        <td className="px-2.5 py-1.5 text-right tabular-nums">{item.total}</td>
                        <td className="px-2.5 py-1.5 text-right tabular-nums">{item.earnedScore}/{item.maxScore}</td>
                        <td className={`px-2.5 py-1.5 text-right font-bold tabular-nums ${item.accuracyPct >= 75 ? "text-emerald-700" : item.accuracyPct >= 50 ? "text-amber-700" : "text-[#DC2626]"}`}>
                          {item.accuracyPct}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-[9.5px] text-slate-500">
              <span>Dicetak dari Portal CPNS (portalcpns.com) · Simulasi Independen Acuan PermenPANRB 18/2026</span>
              <span className="font-mono font-semibold text-[#0F172A]">{certNo}</span>
            </div>
          </div>
        )}
      </div>

      {/* ==================== TAMPILAN WEB INTERAKTIF (DISEMBUNYIKAN SAAT CETAK) ==================== */}
      <div className="flex min-h-dvh bg-[#F3F5F9] text-[#0F172A] print:hidden">
      {/* Sidebar Desktop */}
      <aside className="sticky top-0 hidden h-dvh w-[252px] shrink-0 border-r border-black/[0.04] bg-white lg:block print:hidden">
        {renderSidebar()}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden print:hidden">
          <div
            className="fixed inset-0 bg-[#0F172A]/40 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-dvh w-[270px] bg-white shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Tutup menu"
              className="absolute right-3 top-3.5 z-20 inline-flex size-8 items-center justify-center rounded-full bg-[#F3F5F9] text-[#475569]"
            >
              <X className="size-4" />
            </button>
            {renderSidebar()}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="min-w-0 flex-1">
        <div className="mx-auto max-w-[1160px] space-y-5 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
          {/* Header Sub-Tab Selaras Dashboard User */}
          <header className="flex flex-wrap items-center justify-between gap-3 print:hidden">
            <div className="flex items-start gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Buka menu"
                className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F172A] shadow-2xs lg:hidden"
              >
                <Menu className="size-4" />
              </button>
              <div>
                <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#94A3B8]">
                  <Link href="/dashboard" className="transition-colors hover:text-[#0F172A]">
                    Beranda
                  </Link>
                  <ChevronRight aria-hidden className="size-3" />
                  <Link href="/dashboard?tab=riwayat" className="transition-colors hover:text-[#0F172A]">
                    Riwayat &amp; Rapor
                  </Link>
                  <ChevronRight aria-hidden className="size-3" />
                  <span className="text-[#475569]">Detail Rapor</span>
                </div>
                <h1 className="mt-0.5 text-[22px] font-semibold tracking-[-0.025em] text-[#0F172A]">
                  Rapor &amp; Pembahasan Tryout
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/dashboard?tab=riwayat"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-[12.5px] font-semibold text-[#0F172A] transition-colors hover:bg-slate-50"
              >
                <ArrowLeft aria-hidden className="size-3.5" />
                <span>Riwayat</span>
              </Link>
              <button
                type="button"
                onClick={downloadFormalCertificate}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#1E293B]"
              >
                <Download aria-hidden className="size-3.5" />
                <span>Sertifikat PNG</span>
              </button>
              <div ref={printMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setPrintMenuOpen((v) => !v)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-[12.5px] font-semibold text-[#0F172A] transition-colors hover:bg-slate-50"
                >
                  <Printer aria-hidden className="size-3.5" />
                  <span>Cetak</span>
                  <ChevronDown aria-hidden className="size-3.5 text-slate-400" />
                </button>
                {printMenuOpen && (
                  <div className="absolute right-0 top-11 z-40 w-60 rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-[0_18px_40px_-16px_rgba(15,23,42,0.22)]">
                    <button
                      type="button"
                      onClick={() => triggerPrint("certificate")}
                      className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-slate-50"
                    >
                      <Award aria-hidden className="mt-0.5 size-4 shrink-0 text-[#DC2626]" />
                      <div>
                        <p className="text-[12.5px] font-semibold text-ink">Cetak Sertifikat</p>
                        <p className="text-[11px] text-slate-500">Template A4 Landscape · No. Sertifikat</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerPrint("report")}
                      className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-slate-50"
                    >
                      <FileText aria-hidden className="mt-0.5 size-4 shrink-0 text-slate-600" />
                      <div>
                        <p className="text-[12.5px] font-semibold text-ink">Cetak Rapor Evaluasi</p>
                        <p className="text-[11px] text-slate-500">Template A4 Portrait · Skor &amp; Subtopik</p>
                      </div>
                    </button>
                  </div>
                )}
              </div>
              <Link
                href="/tryout"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-red-50 px-3.5 text-[12.5px] font-semibold text-[#DC2626] transition-colors hover:bg-red-100"
              >
                <Play aria-hidden className="size-3.5" />
                <span>Tryout Lain</span>
              </Link>
            </div>
          </header>

      {/* Header Rapor */}
      <div className="rounded-[24px] border border-slate-200/80 bg-white p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold ${
                  isSkb
                    ? "bg-amber-50 text-amber-800"
                    : attempt.passedPg
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-red-50 text-[#DC2626]"
                }`}
              >
                {attempt.passedPg || isSkb ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}
                {isSkb ? "SELESAI SIMULASI SKB CAT" : attempt.passedPg ? "LOLOS PASSING GRADE" : "BELUM LOLOS PASSING GRADE"}
              </span>
              <span className="rounded-full bg-[#F5F5F7] px-3 py-1 font-mono text-[11.5px] font-semibold text-muted">
                {certNo}
              </span>
            </div>
            <h1 className="mt-3 text-[22px] font-semibold tracking-[-0.03em] text-ink sm:text-[26px]">{pkgTitle}</h1>
            <p className="mt-1 text-[13px] text-muted">
              Peserta: <strong className="text-ink">{attempt.userName}</strong> · Target:{" "}
              <strong className="text-ink">{attempt.instansiNama ?? "Nasional"}</strong> · Waktu:{" "}
              <strong className="text-ink tabular-nums">{fmtClock(attempt.durationSec)}</strong> ·{" "}
              {new Date(attempt.submittedAt).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "long",
                year: "numeric",
                timeZone: "Asia/Jakarta",
              })}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Skor Kumulatif</p>
            <p className="text-[42px] font-bold leading-none tracking-[-0.04em] text-[#DC2626] tabular-nums">
              {attempt.scoreTotal}
            </p>
          </div>
        </div>

        {isSkb ? (
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl bg-[#F5F5F7] p-4">
              <p className="text-[12px] font-semibold text-muted">Skor SKB CAT</p>
              <p className="mt-1 text-[24px] font-bold text-ink tabular-nums">{attempt.scoreSkb ?? attempt.scoreTotal}</p>
            </div>
            <div className="rounded-2xl bg-[#F5F5F7] p-4">
              <p className="text-[12px] font-semibold text-muted">Konversi Skala 100</p>
              <p className="mt-1 text-[24px] font-bold text-ink tabular-nums">
                {questions.length > 0
                  ? (((attempt.scoreSkb ?? attempt.scoreTotal) / (questions.length * 5)) * 100).toFixed(1)
                  : "0.0"}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F5F5F7] p-4">
              <p className="text-[12px] font-semibold text-muted">Kontribusi Nilai Akhir (60%)</p>
              <p className="mt-1 text-[24px] font-bold text-emerald-700 tabular-nums">
                {questions.length > 0
                  ? (((attempt.scoreSkb ?? attempt.scoreTotal) / (questions.length * 5)) * 60).toFixed(1)
                  : "0.0"}
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
            {[
              { label: "TWK", score: attempt.scoreTwk, pg: "PG 65" },
              { label: "TIU", score: attempt.scoreTiu, pg: "PG 80" },
              { label: "TKP", score: attempt.scoreTkp, pg: "PG 166" },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl bg-[#F5F5F7] p-4">
                <div className="flex items-center justify-between text-[12px] font-semibold text-muted">
                  <span>{s.label}</span>
                  <span>{s.pg}</span>
                </div>
                <p className="mt-1 text-[24px] font-bold text-ink tabular-nums">{s.score}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Prediktor Zona Aman Top 3x Kuota BKN (Keunggulan Unik Formasi) */}
      {!isSkb && (
        <div className="rounded-[24px] border border-[#EDEDF0] bg-gradient-to-br from-white via-[#FAFAFB] to-[#F5F5F7] p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-[11px] font-bold text-[#DC2626]">
                <Target aria-hidden className="size-3.5" /> PREDIKTOR ZONA AMAN TOP 3× KUOTA
              </span>
              <h2 className="mt-2.5 text-[17px] font-semibold tracking-[-0.02em] text-ink">
                Analisis Daya Saing: {prediction.instansiNama}
              </h2>
              <p className="mt-1 text-[13.5px] leading-relaxed text-muted">{prediction.summary}</p>
              <p className="mt-2 text-[11.5px] text-muted">
                Sumber data keketatan: Publikasi data pelamar ({prediction.updatedLabel})
                {prediction.isProjected ? " · Skor paket diagnostik diproyeksikan proporsional ke skala 550." : ""}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:min-w-[260px]">
              <div className="rounded-2xl bg-white p-3.5 ring-1 ring-[#EDEDF0]">
                <p className="text-[11px] font-medium text-muted">Proyeksi Skala 550</p>
                <p className="mt-1 text-[22px] font-bold text-ink tabular-nums">{prediction.projectedSkd550}</p>
                <span
                  className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10.5px] font-bold ${
                    prediction.status === "ZONA_AMAN"
                      ? "bg-emerald-50 text-emerald-700"
                      : prediction.status === "PERBATASAN"
                        ? "bg-amber-100 text-amber-900"
                        : "bg-red-50 text-[#DC2626]"
                  }`}
                >
                  {prediction.status === "ZONA_AMAN"
                    ? "Zona Aman"
                    : prediction.status === "PERBATASAN"
                      ? "Perbatasan"
                      : "Perlu Ditingkatkan"}
                </span>
              </div>
              <div className="rounded-2xl bg-white p-3.5 ring-1 ring-[#EDEDF0]">
                <p className="text-[11px] font-medium text-muted">Target Aman Top 3×</p>
                <p className="mt-1 text-[20px] font-bold text-[#DC2626] tabular-nums">
                  {prediction.safeScoreMin}–{prediction.safeScoreMax}
                </p>
                <p className="mt-1 text-[11px] text-muted tabular-nums">
                  {prediction.ratio
                    ? `Rasio ~1:${num(prediction.ratio)}`
                    : prediction.pelamar
                      ? `${num(prediction.pelamar)} pelamar`
                      : "Skala Nasional"}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tabs Diagnosis & Pembahasan */}
      <div className="inline-flex flex-wrap gap-1 rounded-2xl bg-[#F5F5F7] p-1 print:hidden">
        <button
          type="button"
          onClick={() => setTab("diagnosis")}
          className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-[13.5px] font-semibold ${
            tab === "diagnosis" ? "bg-white text-ink shadow-xs" : "text-muted"
          }`}
        >
          <BarChart3 aria-hidden className="size-4 text-[#DC2626]" /> Diagnosis &amp; Kartu Skor
        </button>
        <button
          type="button"
          onClick={() => setTab("review")}
          className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-[13.5px] font-semibold ${
            tab === "review" ? "bg-white text-ink shadow-xs" : "text-muted"
          }`}
        >
          <ShieldCheck aria-hidden className="size-4 text-emerald-600" /> Pembahasan Lengkap ({questions.length} Soal)
        </button>
      </div>

      {tab === "diagnosis" && <ExamDiagnosisPanel attempt={attempt} questions={questions} pkgTitle={pkgTitle} />}

      {tab === "review" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5 print:hidden">
            {(isSkb ? (["ALL", "WRONG"] as const) : (["ALL", "WRONG", "TWK", "TIU", "TKP"] as const)).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setReviewFilter(f)}
                className={`h-8 rounded-lg px-3 text-[12px] font-semibold ${
                  reviewFilter === f ? "bg-ink text-white" : "bg-[#F5F5F7] text-muted"
                }`}
              >
                {f === "ALL" ? "Semua Soal" : f === "WRONG" ? (isSkb ? "Belum Benar" : "Salah / TKP < 5") : f}
              </button>
            ))}
          </div>

          {filteredReview.map((q, i) => {
            const userAns = attempt.answers[q.id];
            return (
              <div key={q.id} className="rounded-[24px] border border-[#EDEDF0] bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0F0F3] pb-3 text-[12px] font-semibold">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-ink">#{i + 1}</span>
                    <span className="rounded bg-red-50 px-2 py-0.5 text-[#DC2626]">{q.category}</span>
                    <span className="rounded bg-[#F5F5F7] px-2 py-0.5 text-muted">{q.subTopic}</span>
                    <span
                      className={`rounded px-2 py-0.5 ${
                        (userAns?.score ?? 0) === 5 ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      Poin kamu: {userAns?.score ?? 0}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11.5px] font-normal text-muted">
                    <Award className="size-3.5" /> Waktu: {userAns?.timeSpentSec ?? 0} dtk
                  </span>
                </div>

                <div className="mt-3.5 text-[14.5px] text-ink">
                  <QuestionContent text={q.stem} imageUrl={q.imageUrl} />
                </div>

                <ul className="mt-4 space-y-1.5">
                  {q.options.map((opt) => {
                    const isUserPick = userAns?.selected === opt.key;
                    const isBest = opt.score === 5;
                    return (
                      <li
                        key={opt.key}
                        className={`rounded-xl border px-3 py-2.5 text-[13px] ${
                          isBest
                            ? "border-emerald-300 bg-emerald-50/70"
                            : isUserPick
                              ? "border-red-300 bg-red-50/60"
                              : "border-[#F0F0F3] bg-[#FAFAFB]"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2">
                            <span className="font-bold text-ink">{opt.key}.</span>
                            <QuestionContent text={opt.text} />
                          </div>
                          <span className="shrink-0 rounded bg-white px-2 py-0.5 text-[11px] font-bold tabular-nums ring-1 ring-line">
                            Poin {opt.score} {isUserPick ? "· Pilihanmu" : ""}
                          </span>
                        </div>
                        {opt.rationale && <p className="mt-1 pl-5 text-[12px] text-muted">{opt.rationale}</p>}
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-4 rounded-2xl bg-[#F5F5F7] p-4 text-[13px]">
                  <p className="font-semibold text-ink">Pembahasan</p>
                  <QuestionContent text={q.explanation} className="mt-1 text-ink/90" />
                  {q.quickTip && (
                    <div className="mt-2.5 rounded-xl bg-amber-50 px-3 py-2 text-[12.5px] text-amber-950">
                      <strong>Trik Cepat:</strong> <QuestionContent text={q.quickTip} className="inline" />
                    </div>
                  )}
                  {q.reference && <p className="mt-2 text-[12px] text-muted">Referensi: {q.reference}</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}
        </div>
      </div>
      </div>
    </>
  );
}
