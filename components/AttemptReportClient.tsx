"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Award,
  BarChart3,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Download,
  FileText,
  History,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Play,
  Printer,
  Scale,
  ShieldCheck,
  Target,
  UserCog,
  X,
  XCircle,
} from "lucide-react";
import { ExamDiagnosisPanel } from "./ExamDiagnosisPanel";
import { InstansiLogo } from "./InstansiLogo";
import { Logo } from "./Logo";
import { QuestionContent } from "./QuestionContent";
import { UserAvatar } from "./UserAvatar";
import { invalidateShortlistAuth } from "@/lib/shortlist";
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

export function AttemptReportClient({
  user,
  attempt,
  questions,
  pkgTitle,
  prediction,
  instansiLogo = null,
  instansiSingkatan = null,
}: {
  user?: { name: string; email: string; avatarUrl: string | null; activeTier: string; role: string };
  attempt: AttemptRecord;
  questions: BankQuestion[];
  pkgTitle: string;
  prediction: SafeZonePrediction;
  instansiLogo?: string | null;
  instansiSingkatan?: string | null;
}) {
  const router = useRouter();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);

  const logout = async () => {
    setLogoutBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      invalidateShortlistAuth(null);
      router.push("/");
      router.refresh();
    } finally {
      setLogoutBusy(false);
    }
  };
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
    <div className="flex h-full flex-col bg-white px-4 py-5">
      <div className="flex h-10 items-center justify-between px-1">
        <Link href="/" className="inline-flex items-center">
          <Logo size="sm" />
        </Link>
        <Link
          href="/"
          title="Kembali ke beranda publik"
          className="inline-flex size-8 items-center justify-center rounded-xl bg-[#F4F5F7] text-[#64748B] transition-colors hover:bg-[#EAECEF] hover:text-[#0F172A]"
        >
          <Home aria-hidden className="size-3.5" />
        </Link>
      </div>

      <nav aria-label="Menu Dashboard" className="mt-6 flex-1 space-y-5 overflow-y-auto pr-0.5">
        <div className="space-y-1">
          <p className="px-3 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#94A3B8]">Utama</p>
          <Link
            href="/dashboard"
            className="flex h-9.5 items-center gap-2.5 rounded-xl px-3 text-[13px] font-medium text-[#475569] transition-colors hover:bg-[#F5F6F8] hover:text-[#0F172A]"
          >
            <LayoutDashboard aria-hidden className="size-4 shrink-0" />
            <span className="truncate">Beranda</span>
          </Link>
          <Link
            href="/dashboard?tab=buku-salah"
            className="flex h-9.5 items-center gap-2.5 rounded-xl px-3 text-[13px] font-medium text-[#475569] transition-colors hover:bg-[#F5F6F8] hover:text-[#0F172A]"
          >
            <BookmarkCheck aria-hidden className="size-4 shrink-0" />
            <span className="truncate">Buku Salah</span>
          </Link>
        </div>

        <div className="space-y-1">
          <p className="px-3 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#94A3B8]">
            Tryout &amp; Nilai
          </p>
          <Link
            href="/dashboard?tab=tryout"
            className="flex h-9.5 items-center gap-2.5 rounded-xl px-3 text-[13px] font-medium text-[#475569] transition-colors hover:bg-[#F5F6F8] hover:text-[#0F172A]"
          >
            <Play aria-hidden className="size-4 shrink-0" />
            <span className="truncate">Katalog Tryout</span>
          </Link>
          <Link
            href="/dashboard?tab=riwayat"
            className="flex h-9.5 items-center gap-2.5 rounded-xl bg-[#0F172A] px-3 text-[13px] font-medium text-white shadow-[0_6px_16px_-10px_rgba(15,23,42,0.5)]"
          >
            <History aria-hidden className="size-4 shrink-0" />
            <span className="truncate">Riwayat &amp; Rapor</span>
          </Link>
        </div>

        <div className="space-y-1">
          <p className="px-3 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#94A3B8]">Formasi</p>
          <Link
            href="/dashboard?tab=tersimpan"
            className="flex h-9.5 items-center gap-2.5 rounded-xl px-3 text-[13px] font-medium text-[#475569] transition-colors hover:bg-[#F5F6F8] hover:text-[#0F172A]"
          >
            <Bookmark aria-hidden className="size-4 shrink-0" />
            <span className="truncate">Tersimpan</span>
          </Link>
          <Link
            href="/dashboard?tab=bandingkan"
            className="flex h-9.5 items-center gap-2.5 rounded-xl px-3 text-[13px] font-medium text-[#475569] transition-colors hover:bg-[#F5F6F8] hover:text-[#0F172A]"
          >
            <Scale aria-hidden className="size-4 shrink-0" />
            <span className="truncate">Bandingkan</span>
          </Link>
        </div>

        <div className="space-y-1">
          <p className="px-3 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#94A3B8]">Akun</p>
          <Link
            href="/dashboard?tab=transaksi"
            className="flex h-9.5 items-center gap-2.5 rounded-xl px-3 text-[13px] font-medium text-[#475569] transition-colors hover:bg-[#F5F6F8] hover:text-[#0F172A]"
          >
            <CreditCard aria-hidden className="size-4 shrink-0" />
            <span className="truncate">Paket</span>
          </Link>
          <Link
            href="/dashboard?tab=profil"
            className="flex h-9.5 items-center gap-2.5 rounded-xl px-3 text-[13px] font-medium text-[#475569] transition-colors hover:bg-[#F5F6F8] hover:text-[#0F172A]"
          >
            <UserCog aria-hidden className="size-4 shrink-0" />
            <span className="truncate">Profil &amp; Target</span>
          </Link>
          {user && (user.role === "ADMIN" || user.role === "EDITOR") ? (
            <Link
              href="/admin"
              className="flex h-9.5 items-center gap-2.5 rounded-xl px-3 text-[13px] font-medium text-[#475569] transition-colors hover:bg-[#F5F6F8] hover:text-[#0F172A]"
            >
              <ShieldCheck aria-hidden className="size-4 shrink-0" />
              <span className="truncate">Admin Panel</span>
            </Link>
          ) : null}
        </div>
      </nav>

      {user ? (
        <div className="mt-4 border-t border-black/[0.06] pt-3.5">
          <button
            type="button"
            onClick={() => setConfirmLogout(true)}
            title="Klik untuk keluar dari akun"
            className="group flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition-colors hover:bg-[#F4F5F7]"
          >
            <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12.5px] font-semibold text-[#0F172A]">{user.name}</p>
              <p className="truncate text-[11px] text-[#64748B]">{user.email}</p>
            </div>
            <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-[#94A3B8] transition-colors group-hover:bg-white group-hover:text-[#DC2626]">
              <LogOut aria-hidden className="size-3.5" />
            </span>
          </button>
        </div>
      ) : null}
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
      <div className="flex min-h-dvh bg-[#F4F5F7] text-[#0F172A] print:hidden">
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
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-[12.5px] font-medium text-[#0F172A] transition-colors hover:bg-slate-50"
              >
                <ArrowLeft aria-hidden className="size-3.5" />
                <span>Riwayat</span>
              </Link>
              <button
                type="button"
                onClick={downloadFormalCertificate}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0F172A] px-4 text-[12.5px] font-medium text-white transition-colors hover:bg-[#1E293B]"
              >
                <Download aria-hidden className="size-3.5" />
                <span>Sertifikat PNG</span>
              </button>
              <div ref={printMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setPrintMenuOpen((v) => !v)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-[12.5px] font-medium text-[#0F172A] transition-colors hover:bg-slate-50"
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
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#FEF2F2] px-4 text-[12.5px] font-medium text-[#DC2626] ring-1 ring-[#FECACA]/70 transition-colors hover:bg-[#FEE2E2]"
              >
                <Play aria-hidden className="size-3.5" />
                <span>Tryout Lain</span>
              </Link>
            </div>
          </header>

      {/* Header Rapor */}
      <div className="rounded-[24px] bg-white p-6 shadow-[0_10px_30px_-22px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04] sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-medium ${
                  isSkb
                    ? "bg-amber-50 text-amber-800"
                    : attempt.passedPg
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-[#FEF2F2] text-[#DC2626]"
                }`}
              >
                {attempt.passedPg || isSkb ? <CheckCircle2 className="size-3.5" /> : <XCircle className="size-3.5" />}
                {isSkb ? "Selesai Simulasi SKB CAT" : attempt.passedPg ? "Lolos Passing Grade" : "Belum Lolos Passing Grade"}
              </span>
              <span className="rounded-full bg-[#F4F5F7] px-3 py-1 font-mono text-[11.5px] font-medium text-[#64748B]">
                {certNo}
              </span>
            </div>

            <h2 className="mt-3 text-[20px] font-semibold tracking-[-0.025em] text-[#0F172A] sm:text-[23px]">
              {pkgTitle}
            </h2>

            {/* Target Instansi dengan Logo Kementerian/Badan Resmi */}
            <div className="mt-3 flex flex-wrap items-center gap-3 text-[12.5px] text-[#64748B]">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#F5F6F8] py-1 pl-1.5 pr-3 text-[#0F172A] ring-1 ring-slate-200/70">
                {instansiLogo ? (
                  <InstansiLogo
                    logo={instansiLogo}
                    nama={attempt.instansiNama ?? prediction.instansiNama}
                    singkatan={instansiSingkatan ?? attempt.instansiNama ?? "Nasional"}
                    size={22}
                  />
                ) : (
                  <span className="inline-flex size-5.5 items-center justify-center rounded-full bg-white text-[#DC2626]">
                    <Target aria-hidden className="size-3" />
                  </span>
                )}
                <span className="font-medium">{attempt.instansiNama ?? prediction.instansiNama}</span>
              </span>
              <span>
                Peserta: <strong className="font-medium text-[#0F172A]">{attempt.userName}</strong>
              </span>
              <span className="tabular-nums">
                Durasi: <strong className="font-medium text-[#0F172A]">{fmtClock(attempt.durationSec)}</strong>
              </span>
              <span>{formattedDate}</span>
            </div>
          </div>

          <div className="shrink-0 rounded-2xl bg-[#FAFAFB] px-5 py-3.5 text-left ring-1 ring-slate-200/70 sm:text-right">
            <p className="text-[11.5px] font-medium text-[#64748B]">Skor Kumulatif</p>
            <p className="mt-0.5 text-[36px] font-semibold leading-none tracking-[-0.04em] text-[#DC2626] tabular-nums">
              {attempt.scoreTotal}
            </p>
            <p className="mt-1 text-[11px] text-[#94A3B8] tabular-nums">dari maks {maxPossibleScore}</p>
          </div>
        </div>

        {isSkb ? (
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl bg-[#F5F6F8] p-4 ring-1 ring-slate-200/60">
              <p className="text-[12px] font-medium text-[#64748B]">Skor SKB CAT</p>
              <p className="mt-1 text-[22px] font-semibold text-[#0F172A] tabular-nums">{attempt.scoreSkb ?? attempt.scoreTotal}</p>
            </div>
            <div className="rounded-2xl bg-[#F5F6F8] p-4 ring-1 ring-slate-200/60">
              <p className="text-[12px] font-medium text-[#64748B]">Konversi Skala 100</p>
              <p className="mt-1 text-[22px] font-semibold text-[#0F172A] tabular-nums">
                {questions.length > 0
                  ? (((attempt.scoreSkb ?? attempt.scoreTotal) / (questions.length * 5)) * 100).toFixed(1)
                  : "0.0"}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F5F6F8] p-4 ring-1 ring-slate-200/60">
              <p className="text-[12px] font-medium text-[#64748B]">Kontribusi Nilai Akhir (60%)</p>
              <p className="mt-1 text-[22px] font-semibold text-emerald-700 tabular-nums">
                {questions.length > 0
                  ? (((attempt.scoreSkb ?? attempt.scoreTotal) / (questions.length * 5)) * 60).toFixed(1)
                  : "0.0"}
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { label: "TWK", name: "Wawasan Kebangsaan", score: attempt.scoreTwk, pg: 65, max: 150 },
              { label: "TIU", name: "Intelegensia Umum", score: attempt.scoreTiu, pg: 80, max: 175 },
              { label: "TKP", name: "Karakteristik Pribadi", score: attempt.scoreTkp, pg: 166, max: 225 },
            ].map((s) => {
              const ok = s.score >= s.pg;
              const pct = Math.min(100, Math.round((s.score / s.max) * 100));
              const diff = s.score - s.pg;
              return (
                <div key={s.label} className="rounded-2xl bg-[#F5F6F8] p-4 ring-1 ring-slate-200/60">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-semibold text-[#0F172A]">
                      {s.label} <span className="font-normal text-[#94A3B8]">· PG {s.pg}</span>
                    </span>
                    <span className={`text-[11px] font-medium ${ok ? "text-emerald-700" : "text-[#DC2626]"}`}>
                      {ok ? `+${diff} PG` : `Kurang ${Math.abs(diff)}`}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-baseline gap-1.5">
                    <p className="text-[24px] font-semibold leading-none text-[#0F172A] tabular-nums">{s.score}</p>
                    <span className="text-[11.5px] text-[#94A3B8] tabular-nums">/ {s.max}</span>
                  </div>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white">
                    <div
                      className={`h-full rounded-full transition-all ${ok ? "bg-emerald-500" : "bg-[#DC2626]"}`}
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Prediktor Zona Aman Top 3x Kuota BKN (dengan Logo Kementerian/Badan) */}
      {!isSkb && (
        <div className="rounded-[24px] bg-white p-6 shadow-[0_10px_30px_-22px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04]">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 max-w-2xl items-start gap-3.5">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#F5F6F8] p-1.5 ring-1 ring-slate-200/70">
                {instansiLogo ? (
                  <InstansiLogo
                    logo={instansiLogo}
                    nama={prediction.instansiNama}
                    singkatan={instansiSingkatan ?? prediction.instansiNama}
                    size={34}
                  />
                ) : (
                  <Target aria-hidden className="size-5 text-[#DC2626]" />
                )}
              </div>
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-medium text-[#DC2626]">
                  Prediktor Zona Aman Top 3× Kuota
                </span>
                <h2 className="mt-1.5 text-[16px] font-semibold tracking-[-0.015em] text-[#0F172A]">
                  Analisis Daya Saing · {prediction.instansiNama}
                </h2>
                <p className="mt-1 text-[13px] leading-relaxed text-[#64748B]">{prediction.summary}</p>
                <p className="mt-1.5 text-[11.5px] text-[#94A3B8]">
                  Sumber data keketatan: Publikasi pelamar ({prediction.updatedLabel})
                  {prediction.isProjected ? " · Skor diagnostik diproyeksikan proporsional ke skala 550." : ""}
                </p>
              </div>
            </div>
            <div className="grid shrink-0 grid-cols-2 gap-3 sm:min-w-[260px]">
              <div className="rounded-2xl bg-[#F5F6F8] p-3.5 ring-1 ring-slate-200/60">
                <p className="text-[11px] font-medium text-[#64748B]">Proyeksi Skala 550</p>
                <p className="mt-1 text-[21px] font-semibold leading-none text-[#0F172A] tabular-nums">
                  {prediction.projectedSkd550}
                </p>
                <span
                  className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[10.5px] font-medium ${
                    prediction.status === "ZONA_AMAN"
                      ? "bg-emerald-50 text-emerald-700"
                      : prediction.status === "PERBATASAN"
                        ? "bg-amber-100 text-amber-900"
                        : "bg-[#FEF2F2] text-[#DC2626]"
                  }`}
                >
                  {prediction.status === "ZONA_AMAN"
                    ? "Zona Aman"
                    : prediction.status === "PERBATASAN"
                      ? "Perbatasan"
                      : "Perlu Ditingkatkan"}
                </span>
              </div>
              <div className="rounded-2xl bg-[#F5F6F8] p-3.5 ring-1 ring-slate-200/60">
                <p className="text-[11px] font-medium text-[#64748B]">Target Aman Top 3×</p>
                <p className="mt-1 text-[20px] font-semibold leading-none text-[#DC2626] tabular-nums">
                  {prediction.safeScoreMin}–{prediction.safeScoreMax}
                </p>
                <p className="mt-2 text-[11px] text-[#64748B] tabular-nums">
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
      <div className="inline-flex flex-wrap gap-1 rounded-full bg-white p-1 shadow-[0_4px_14px_-10px_rgba(15,23,42,0.12)] ring-1 ring-black/[0.04] print:hidden">
        <button
          type="button"
          onClick={() => setTab("diagnosis")}
          className={`inline-flex h-9 items-center gap-2 rounded-full px-4 text-[13px] font-medium transition-all ${
            tab === "diagnosis" ? "bg-[#DC2626] text-white" : "text-[#64748B] hover:text-[#0F172A]"
          }`}
        >
          <BarChart3 aria-hidden className={`size-4 ${tab === "diagnosis" ? "text-white" : "text-[#94A3B8]"}`} />
          Diagnosis &amp; Kartu Skor
        </button>
        <button
          type="button"
          onClick={() => setTab("review")}
          className={`inline-flex h-9 items-center gap-2 rounded-full px-4 text-[13px] font-medium transition-all ${
            tab === "review" ? "bg-[#DC2626] text-white" : "text-[#64748B] hover:text-[#0F172A]"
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

                <ul
                  className={
                    q.options.some((o) => Boolean(o.imageUrl))
                      ? "mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5"
                      : "mt-4 space-y-1.5"
                  }
                >
                  {q.options.map((opt) => {
                    const isUserPick = userAns?.selected === opt.key;
                    const isBest = opt.score === 5;
                    const isImgGrid = q.options.some((o) => Boolean(o.imageUrl));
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
                        {isImgGrid ? (
                          <div className="flex flex-col gap-2">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-ink">{opt.key}</span>
                              <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-bold tabular-nums ring-1 ring-line">
                                {isBest ? "Kunci" : isUserPick ? "Pilihanmu" : `Poin ${opt.score}`}
                              </span>
                            </div>
                            <QuestionContent text={opt.text} imageUrl={opt.imageUrl} compact />
                          </div>
                        ) : (
                          <>
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2">
                                <span className="font-bold text-ink">{opt.key}.</span>
                                <QuestionContent text={opt.text} imageUrl={opt.imageUrl} compact />
                              </div>
                              <span className="shrink-0 rounded bg-white px-2 py-0.5 text-[11px] font-bold tabular-nums ring-1 ring-line">
                                Poin {opt.score} {isUserPick ? "· Pilihanmu" : ""}
                              </span>
                            </div>
                            {opt.rationale && <p className="mt-1 pl-5 text-[12px] text-muted">{opt.rationale}</p>}
                          </>
                        )}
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

      {confirmLogout ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px] print:hidden"
          onClick={() => !logoutBusy && setConfirmLogout(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="rapor-logout-title"
            className="w-full max-w-[380px] rounded-2xl border border-black/[0.06] bg-white p-6 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.28)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="inline-flex size-10 items-center justify-center rounded-xl bg-[#FEF2F2] text-[#DC2626]">
                <LogOut aria-hidden className="size-4.5" />
              </div>
              <button
                type="button"
                disabled={logoutBusy}
                onClick={() => setConfirmLogout(false)}
                aria-label="Tutup dialog"
                className="inline-flex size-8 items-center justify-center rounded-lg text-[#94A3B8] transition-colors hover:bg-[#F4F5F7] hover:text-[#0F172A]"
              >
                <X className="size-4" />
              </button>
            </div>
            <h2 id="rapor-logout-title" className="mt-4 text-[16px] font-semibold text-[#0F172A]">
              Keluar dari akun?
            </h2>
            <p className="mt-1 text-[13px] leading-relaxed text-[#64748B]">
              Sesi kamu di perangkat ini akan diakhiri. Kamu bisa masuk kembali kapan saja dengan akun yang sama.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={logoutBusy}
                onClick={() => setConfirmLogout(false)}
                className="inline-flex h-9 items-center justify-center rounded-xl border border-black/[0.08] bg-white px-4 text-[12.5px] font-medium text-[#0F172A] transition-colors hover:bg-[#F4F5F7]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={logoutBusy}
                onClick={() => void logout()}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-[12.5px] font-medium text-white transition-colors hover:bg-[#B91C1C] disabled:opacity-60"
              >
                <LogOut aria-hidden className="size-3.5" />
                {logoutBusy ? "Keluar..." : "Ya, Keluar"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
