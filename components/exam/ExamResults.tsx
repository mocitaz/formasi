import Link from "next/link";
import type { ExamPackage, ExamUser, ExamResult } from "@/components/exam/types";
import { useState } from "react";
import { LEADERBOARD_LIMIT } from "@/lib/tryout/taxonomy";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Award,
  Download,
  BookmarkCheck,
  BarChart3,
  ShieldCheck,
  Trophy,
  X,
} from "lucide-react";
import { fmtClock } from "@/components/exam/clock";
import { downloadScoreCardPng, ExamDiagnosisPanel } from "@/components/ExamDiagnosisPanel";
import { ExamReview, type ReviewFilter } from "./ExamReview";
import { UserAvatar } from "@/components/UserAvatar";
import { ExamFooter } from "@/components/exam/ExamFooter";

type Props = {
  pkg: ExamPackage;
  defaultUser: ExamUser;
  isSkb: boolean;
  copyBlockedNotice: boolean;
  result: ExamResult;
  storageScope: string;
};

export function ExamResults({
  pkg, defaultUser, isSkb, copyBlockedNotice, result,
  storageScope,
}: Props) {
  const [resultTab, setResultTab] = useState<"diagnosis" | "review" | "ranking">("diagnosis");
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>("ALL");
  const [rankScope, setRankScope] = useState<"NATIONAL" | "INSTANSI">("NATIONAL");
  const [bookmarked, setBookmarked] = useState<Set<string>>(new Set());
  const [reportMsg, setReportMsg] = useState<string | null>(null);
  const [reportTargetId, setReportTargetId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [reportBusy, setReportBusy] = useState(false);

  const submitReportQuestion = async () => {
    if (!reportTargetId || reportReason.trim().length < 5) return;
    setReportBusy(true);
    try {
      const res = await fetch("/api/tryout/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: reportTargetId, reason: reportReason.trim() }),
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok) {
        setReportMsg("Terima kasih! Laporan soal masuk antrean review Editor.");
        setReportTargetId(null);
        setReportReason("");
        setTimeout(() => setReportMsg(null), 3500);
      } else {
        setReportMsg(d.error ?? "Gagal mengirim laporan soal.");
        setTimeout(() => setReportMsg(null), 3500);
      }
    } finally {
      setReportBusy(false);
    }
  };

  const { attempt, questions: fullQuestions, leaderboard, isFullSkd } = result;
  const maxTotalScore = fullQuestions.length * 5;
  const accuracyPct = maxTotalScore > 0 ? Math.round((attempt.scoreTotal / maxTotalScore) * 100) : 0;
  const wrongCount = fullQuestions.filter((q) => (attempt.answers[q.id]?.score ?? 0) < 5).length;

  const twkMax = fullQuestions.filter((q) => q.category === "TWK").length * 5;
  const tiuMax = fullQuestions.filter((q) => q.category === "TIU").length * 5;
  const tkpMax = fullQuestions.filter((q) => q.category === "TKP").length * 5;

  const byInstansi = rankScope === "INSTANSI" && !!attempt.instansiSlug;
  const shownLeaderboard = byInstansi ? result.instansiLeaderboard : leaderboard;
  const total = byInstansi ? result.instansiTotal : result.leaderboardTotal;
  const myRank = shownLeaderboard.find(r => r.id === attempt.id)?.rank;
  const extraRow = myRank !== undefined && myRank > LEADERBOARD_LIMIT;
  const topCount = Math.min(total, LEADERBOARD_LIMIT);
  const correctCount = fullQuestions.length - wrongCount;
  const ringRadius = 54;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - Math.min(100, Math.max(0, accuracyPct)) / 100);

  const skdSubCards = [
    {
      code: "TWK",
      name: "Wawasan Kebangsaan",
      score: attempt.scoreTwk,
      max: twkMax || 150,
      pgVal: 65,
      pgLabel: isFullSkd ? "PG 65" : `Maks ${twkMax}`,
      passed: isFullSkd ? attempt.scoreTwk >= 65 : twkMax > 0 ? attempt.scoreTwk / twkMax >= 0.43 : true,
    },
    {
      code: "TIU",
      name: "Intelegensia Umum",
      score: attempt.scoreTiu,
      max: tiuMax || 175,
      pgVal: 80,
      pgLabel: isFullSkd ? "PG 80" : `Maks ${tiuMax}`,
      passed: isFullSkd ? attempt.scoreTiu >= 80 : tiuMax > 0 ? attempt.scoreTiu / tiuMax >= 0.45 : true,
    },
    {
      code: "TKP",
      name: "Karakteristik Pribadi",
      score: attempt.scoreTkp,
      max: tkpMax || 225,
      pgVal: 166,
      pgLabel: isFullSkd ? "PG 166" : `Maks ${tkpMax}`,
      passed: isFullSkd ? attempt.scoreTkp >= 166 : tkpMax > 0 ? attempt.scoreTkp / tkpMax >= 0.73 : true,
    },
  ];

  const pkgIconSrc = isSkb
    ? "/tryout/icon-skb.webp"
    : pkg.isScheduled
      ? "/tryout/icon-nasional.webp"
      : pkg.isFree
        ? "/tryout/icon-starter.webp"
        : "/tryout/icon-hots.webp";

  return (
    <div
      className="flex min-h-dvh select-none flex-col bg-[#F7F9FC] text-slate-900 print:hidden"
      style={{ WebkitTouchCallout: "none" }}
    >
      {copyBlockedNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-[12.5px] font-medium text-white shadow-lg ring-1 ring-white/15 lg:bottom-6"
        >
          Menyalin soal &amp; klik kanan dinonaktifkan selama ujian berlangsung.
        </div>
      )}

      {/* 1. TOPBAR RESMI + STEPPER TAHAP 3 AKTIF */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            href="/tryout"
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12.5px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-ink"
          >
            <ArrowLeft aria-hidden className="size-3.5" />
            <span>Daftar Tryout</span>
          </Link>

          <ol aria-label="Tahapan ujian" className="hidden items-center gap-3 text-[12px] md:flex">
            <li className="flex items-center gap-1.5 text-emerald-600">
              <CheckCircle2 aria-hidden className="size-4" />
              <span>Konfirmasi</span>
            </li>
            <span aria-hidden className="h-px w-6 bg-emerald-200" />
            <li className="flex items-center gap-1.5 text-emerald-600">
              <CheckCircle2 aria-hidden className="size-4" />
              <span>Ruang CAT</span>
            </li>
            <span aria-hidden className="h-px w-6 bg-slate-200" />
            <li className="flex items-center gap-2 font-semibold text-ink">
              <span className="inline-flex size-5 items-center justify-center rounded-full bg-maroon-600 font-mono text-[10px] font-bold text-white">
                3
              </span>
              <span>Rapor &amp; Pembahasan</span>
            </li>
          </ol>

          <div className="flex items-center gap-2">
            <Link
              href="/tryout"
              className="hidden h-8 items-center rounded-full border border-slate-200 bg-white px-3.5 text-[12px] font-semibold text-ink transition-colors hover:bg-slate-50 sm:inline-flex"
            >
              Tryout Lain
            </Link>
            <Link
              href="/dashboard?tab=riwayat"
              className="inline-flex h-8 items-center rounded-full bg-maroon-600 px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-maroon-700"
            >
              Dashboard
            </Link>
          </div>
        </div>
      </header>

      {/* 2. FRAMED EDITORIAL SCORE HERO + TABS */}
      <div className="mx-auto w-full max-w-[1200px] flex-1 space-y-6 px-4 pb-16 pt-6 sm:px-6">
        <section className="overflow-hidden rounded-[26px] border border-slate-200/85 bg-white shadow-[0_18px_46px_-30px_rgba(15,23,42,0.16)]">
          <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_0.65fr]">
            {/* Kiri: Identitas Paket, 3 Kartu Metrik Rapi, dan Tombol Aksi */}
            <div
              className="flex flex-col justify-between p-6 sm:p-8"
              style={{
                background:
                  "radial-gradient(60% 95% at 96% 8%, rgba(248,229,229, 0.52) 0%, transparent 68%), radial-gradient(45% 85% at 4% 100%, rgba(254, 226, 226, 0.28) 0%, transparent 65%), linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 100%)",
              }}
            >
              <div>
                <div className="flex items-start gap-4">
                  <div className="flex size-13 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-2xs">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={pkgIconSrc} alt="" width={44} height={44} className="size-full object-contain" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em]">
                      <span
                        className={`inline-flex items-center gap-1 ${
                          isSkb || attempt.passedPg ? "text-emerald-600" : "text-maroon-600"
                        }`}
                      >
                        {isSkb || attempt.passedPg ? (
                          <CheckCircle2 className="size-3.5" />
                        ) : (
                          <XCircle className="size-3.5" />
                        )}
                        {isSkb
                          ? "Simulasi SKB Selesai"
                          : attempt.passedPg
                            ? "Lolos Passing Grade"
                            : "Belum Memenuhi PG"}
                      </span>
                      <span aria-hidden className="text-slate-300">·</span>
                      <span className="text-muted tabular-nums">{fmtClock(attempt.durationSec)}</span>
                      {myRank !== undefined && (
                        <>
                          <span aria-hidden className="text-slate-300">·</span>
                          <span className="text-ink tabular-nums">{byInstansi ? "Instansi" : "Nasional"} #{myRank} dari {total}</span>
                        </>
                      )}
                    </div>
                    <h1 className="mt-1.5 text-[22px] font-semibold leading-[1.2] tracking-[-0.03em] text-ink sm:text-[28px]">
                      {pkg.title}
                    </h1>
                  </div>
                </div>

                {/* 3 Micro-Card Metrik yang Solid & Terstruktur */}
                {isSkb ? (
                  <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-2xs">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                        Skor SKB CAT
                      </p>
                      <p className="mt-1.5 font-mono text-[22px] font-bold leading-none text-ink tabular-nums">
                        {attempt.scoreSkb ?? attempt.scoreTotal}
                        <span className="ml-1 text-[12px] font-normal text-muted">/ {maxTotalScore}</span>
                      </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-2xs">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                        Skala 100
                      </p>
                      <p className="mt-1.5 font-mono text-[22px] font-bold leading-none text-ink tabular-nums">
                        {maxTotalScore > 0
                          ? (((attempt.scoreSkb ?? attempt.scoreTotal) / maxTotalScore) * 100).toFixed(1)
                          : "0.0"}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-2xs">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                        Kontribusi 60%
                      </p>
                      <p className="mt-1.5 font-mono text-[22px] font-bold leading-none text-emerald-600 tabular-nums">
                        {maxTotalScore > 0
                          ? (((attempt.scoreSkb ?? attempt.scoreTotal) / maxTotalScore) * 60).toFixed(1)
                          : "0.0"}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {skdSubCards.map((s) => {
                      const pct = s.max > 0 ? Math.min(100, Math.round((s.score / s.max) * 100)) : 0;
                      const diff = s.score - s.pgVal;
                      return (
                        <div
                          key={s.code}
                          className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-2xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-ink">
                              {s.code}
                            </span>
                            <span
                              className={`font-mono text-[10.5px] font-semibold tabular-nums ${
                                s.passed ? "text-emerald-600" : "text-maroon-600"
                              }`}
                            >
                              {isFullSkd ? (diff >= 0 ? `+${diff} PG` : `${diff} PG`) : s.pgLabel}
                            </span>
                          </div>
                          <p className="mt-1.5 font-mono text-[22px] font-bold leading-none text-ink tabular-nums">
                            {s.score}
                            <span className="ml-1 text-[11.5px] font-normal text-muted">/ {s.max}</span>
                          </p>
                          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full ${s.passed ? "bg-emerald-500" : "bg-maroon-600"}`}
                              style={{ width: `${Math.max(4, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Bar Aksi Rapi */}
              <div className="mt-6 flex flex-wrap items-center gap-2">
                <Link
                  href={`/dashboard/riwayat/${attempt.id}`}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-maroon-600 px-5 text-[13px] font-semibold text-white transition-colors hover:bg-maroon-700"
                >
                  <Award aria-hidden className="size-4" />
                  <span>Rapor &amp; Sertifikat</span>
                </Link>
                <button
                  type="button"
                  onClick={() => downloadScoreCardPng(attempt, pkg.title, fullQuestions.length)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-[13px] font-semibold text-ink transition-colors hover:bg-slate-50"
                >
                  <Download aria-hidden className="size-3.5 text-muted" />
                  <span>Unduh PNG</span>
                </button>
                <Link
                  href="/dashboard?tab=tryout&section=buku-salah"
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-[13px] font-semibold text-ink transition-colors hover:bg-slate-50"
                >
                  <BookmarkCheck aria-hidden className="size-3.5 text-maroon-600" />
                  <span>Buku Salah</span>
                </Link>
              </div>
            </div>

            {/* Kanan: Focal Ring Skor Tunggal yang Proporsional */}
            <div className="flex flex-col items-center justify-center border-t border-slate-200/75 bg-white px-6 py-7 lg:border-l lg:border-t-0">
              <div className="relative flex size-40 items-center justify-center">
                <svg viewBox="0 0 128 128" className="size-full -rotate-90">
                  <circle cx="64" cy="64" r={ringRadius} fill="none" stroke="#F1F5F9" strokeWidth="9" />
                  <circle
                    cx="64"
                    cy="64"
                    r={ringRadius}
                    fill="none"
                    stroke={isSkb || attempt.passedPg ? "#10B981" : "#a6333c"}
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringDashOffset}
                    className="transition-all duration-700"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted">
                    Skor Total
                  </span>
                  <span className="mt-0.5 font-mono text-[36px] font-bold leading-none tracking-[-0.04em] text-ink tabular-nums">
                    {attempt.scoreTotal}
                  </span>
                  <span className="mt-1 font-mono text-[11px] font-medium text-muted tabular-nums">
                    dari {maxTotalScore}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-3 text-[12.5px]">
                <span className="font-semibold text-ink tabular-nums">Akurasi {accuracyPct}%</span>
                <span aria-hidden className="text-slate-300">·</span>
                <span className="text-muted tabular-nums">
                  {correctCount}/{fullQuestions.length} tepat
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 3. KONTEN TABS (Segmented Pill Navigation) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-full border border-slate-200/80 bg-white p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => setResultTab("diagnosis")}
              className={`inline-flex h-9 items-center gap-2 rounded-full px-4 text-[13px] font-semibold transition-all ${
                resultTab === "diagnosis"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              <BarChart3 aria-hidden className="size-3.5" />
              <span>Diagnosis</span>
            </button>
            <button
              type="button"
              onClick={() => setResultTab("review")}
              className={`inline-flex h-9 items-center gap-2 rounded-full px-4 text-[13px] font-semibold transition-all ${
                resultTab === "review"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              <ShieldCheck aria-hidden className="size-3.5" />
              <span>Pembahasan</span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  resultTab === "review" ? "text-white/75" : "text-muted"
                }`}
              >
                {fullQuestions.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setResultTab("ranking")}
              className={`inline-flex h-9 items-center gap-2 rounded-full px-4 text-[13px] font-semibold transition-all ${
                resultTab === "ranking"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              <Trophy aria-hidden className="size-3.5" />
              <span>Peringkat</span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  resultTab === "ranking" ? "text-white/75" : "text-muted"
                }`}
              >
                {total}
              </span>
            </button>
          </div>
        </div>

        {reportMsg && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[13px] font-medium text-emerald-800">
            {reportMsg}
          </div>
        )}

        {/* TAB 1: DIAGNOSIS & KARTU SKOR */}
        {resultTab === "diagnosis" && (
          <ExamDiagnosisPanel attempt={attempt} questions={fullQuestions} pkgTitle={pkg.title} />
        )}

        {/* TAB 2: PEMBAHASAN & KUNCI */}
        {resultTab === "review" && (
          <ExamReview
            result={result}
            isSkb={isSkb}
            wrongCount={wrongCount}
            storageScope={storageScope}
            reviewFilter={reviewFilter}
            setReviewFilter={setReviewFilter}
            bookmarked={bookmarked}
            setBookmarked={setBookmarked}
            onReport={(id) => {
              setReportTargetId(id);
              setReportReason("");
            }}
          />
        )}

        {/* TAB 3: PERINGKAT BKN */}
        {resultTab === "ranking" && (
          <section className="overflow-hidden rounded-[24px] border border-slate-200/85 bg-white shadow-[0_12px_32px_-24px_rgba(15,23,42,0.12)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="flex items-center gap-2 text-[15.5px] font-semibold tracking-[-0.02em] text-ink">
                  <Trophy aria-hidden className="size-4 text-maroon-600" />
                  <span>Peringkat Simulasi</span>
                </h2>
                <p className="mt-0.5 text-[12px] text-muted">
                  {isSkb ? "Status kelulusan → Total → Waktu tercepat" : "Lolos PG → Total → TKP → TIU → TWK → Waktu tercepat"}
                </p>
                <p className="mt-1 text-[12px] text-muted" aria-live="polite">
                  {total === 0 ? "Belum ada peserta yang masuk peringkat." :
                    total > topCount ? `Menampilkan ${topCount} teratas dari ${total} peserta${extraRow ? " dan posisi kamu" : ""}.` :
                    `${total} peserta masuk peringkat.`}
                  {!attempt.isFirstAttempt && " Hasil kamu tersimpan di riwayat dan tidak masuk peringkat."}
                </p>
              </div>
              <div className="inline-flex rounded-full border border-slate-200/80 bg-slate-50 p-1 text-[12px] font-semibold">
                <button
                  type="button"
                  onClick={() => setRankScope("NATIONAL")}
                  className={`rounded-full px-3.5 py-1 transition-colors ${
                    rankScope === "NATIONAL" ? "bg-slate-900 text-white" : "text-muted hover:text-ink"
                  }`}
                >
                  Nasional
                </button>
                <button
                  type="button"
                  disabled={!attempt.instansiSlug}
                  onClick={() => setRankScope("INSTANSI")}
                  className={`rounded-full px-3.5 py-1 transition-colors disabled:opacity-40 ${
                    rankScope === "INSTANSI" ? "bg-slate-900 text-white" : "text-muted hover:text-ink"
                  }`}
                >
                  Instansi {attempt.instansiNama ? `(${attempt.instansiNama.slice(0, 16)})` : ""}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-slate-100 bg-slate-50 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted">
                  <tr>
                    <th className="py-3 pl-6 pr-3">Rank</th>
                    <th className="py-3 pr-3">Peserta</th>
                    <th className="py-3 pr-3">Status</th>
                    {!isSkb && (
                      <>
                        <th className="py-3 pr-3 text-right">TWK</th>
                        <th className="py-3 pr-3 text-right">TIU</th>
                        <th className="py-3 pr-3 text-right">TKP</th>
                      </>
                    )}
                    <th className="py-3 pr-3 text-right">Total</th>
                    <th className="py-3 pl-2 pr-6 text-right">Waktu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {shownLeaderboard.map((row) => {
                    const isMe = row.id === attempt.id;
                    return (
                      <tr key={row.id} className={isMe ? "bg-maroon-50/45 font-semibold" : "hover:bg-slate-50/70"}>
                        <td className="py-3.5 pl-6 pr-3 font-mono text-[12.5px] font-bold tabular-nums">
                          <span className={row.rank === 1 ? "text-maroon-600" : row.rank <= 3 ? "text-ink" : "text-muted"}>
                            {String(row.rank).padStart(2, "0")}
                          </span>
                        </td>
                        <td className="py-3.5 pr-3">
                          <div className="flex items-center gap-2.5">
                            <UserAvatar
                              name={row.userName}
                              avatarUrl={isMe ? defaultUser?.avatarUrl : null}
                              size="sm"
                              tone={isMe ? "crimson" : "soft"}
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-ink">{row.userName}</span>
                                {isMe && (
                                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-maroon-600">
                                    · Kamu
                                  </span>
                                )}
                              </div>
                              {row.instansiNama && (
                                <span className="block text-[11px] font-normal text-muted">{row.instansiNama}</span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 pr-3">
                          <span
                            className={`font-mono text-[11px] font-semibold uppercase tracking-[0.06em] ${
                              row.passedPg ? "text-emerald-600" : "text-maroon-600"
                            }`}
                          >
                            {isSkb ? "Selesai" : row.passedPg ? "Lolos PG" : "Belum PG"}
                          </span>
                        </td>
                        {!isSkb && (
                          <>
                            <td className="py-3.5 pr-3 text-right font-mono text-muted tabular-nums">{row.scoreTwk}</td>
                            <td className="py-3.5 pr-3 text-right font-mono text-muted tabular-nums">{row.scoreTiu}</td>
                            <td className="py-3.5 pr-3 text-right font-mono text-muted tabular-nums">{row.scoreTkp}</td>
                          </>
                        )}
                        <td className="py-3.5 pr-3 text-right font-mono text-[14px] font-bold text-ink tabular-nums">
                          {row.scoreTotal}
                        </td>
                        <td className="py-3.5 pl-2 pr-6 text-right font-mono text-[12px] text-muted tabular-nums">
                          {fmtClock(row.durationSec)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

      {/* Modal Laporkan Soal */}
      {reportTargetId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => !reportBusy && setReportTargetId(null)}
        >
          <div
            className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[16px] font-semibold text-ink">Laporkan Kendala Soal</h3>
                <p className="mt-0.5 text-[12.5px] text-muted">
                  Pilih jenis kendala atau tuliskan catatan untuk tim Editor Bank Soal.
                </p>
              </div>
              <button
                type="button"
                disabled={reportBusy}
                onClick={() => setReportTargetId(null)}
                aria-label="Tutup modal"
                className="rounded-lg p-1 text-muted hover:bg-[#F5F5F7] hover:text-ink"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {[
                "Typo / kesalahan ejaan",
                "Rumus atau gambar tidak jelas",
                "Kunci jawaban perlu dicek ulang",
                "Pembahasan kurang jelas",
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setReportReason(preset)}
                  className={`rounded-lg px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                    reportReason === preset
                      ? "bg-ink text-white"
                      : "bg-[#F5F5F7] text-muted hover:text-ink"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Jelaskan detail kendala soal (minimal 5 karakter)…"
              className="mt-3 w-full rounded-xl border border-[#EDEDF0] bg-[#FAFAFB] p-3 text-[13px] text-ink placeholder:text-muted focus:border-ink/30 focus:bg-white focus:outline-none"
            />

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                disabled={reportBusy}
                onClick={() => setReportTargetId(null)}
                className="h-9 rounded-xl bg-[#F5F5F7] px-4 text-[13px] font-semibold text-ink hover:bg-[#EDEDF0]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={reportBusy || reportReason.trim().length < 5}
                onClick={() => void submitReportQuestion()}
                className="h-9 rounded-xl bg-maroon-600 px-4 text-[13px] font-semibold text-white hover:bg-maroon-700 disabled:opacity-45"
              >
                {reportBusy ? "Mengirim…" : "Kirim Laporan"}
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
      <ExamFooter />
    </div>
  );
}
