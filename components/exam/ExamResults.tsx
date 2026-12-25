import Link from "next/link";
import type { ExamPackage, ExamUser, ExamResult } from "@/components/exam/types";
import { useState } from "react";
import { LEADERBOARD_LIMIT } from "@/lib/tryout/taxonomy";
import {
  ArrowLeft,
  CheckCircle2,
  Award,
  Download,
  BookmarkCheck,
  BarChart3,
  ShieldCheck,
  Trophy,
  X,
} from "lucide-react";
import { fmtClock } from "@/components/exam/clock";
import { ExamDiagnosisPanel } from "@/components/ExamDiagnosisPanel";
import { downloadScoreCardPng } from "./score-card";
import { PACKAGE_COLOR } from "@/components/dashboard/PackageCard";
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
  const blankCount = fullQuestions.filter((q) => !attempt.answers[q.id]?.selected).length;
  const nationalPosition = leaderboard.find(r => r.id === attempt.id)?.rank;
  const cardRank = nationalPosition ? { position: nationalPosition, total: result.leaderboardTotal } : null;
  const skbScore = attempt.scoreSkb ?? attempt.scoreTotal;
  const skbRatio = (scale: number) => (maxTotalScore > 0 ? (skbScore / maxTotalScore) * scale : 0).toFixed(1).replace(".", ",");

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
      <div className="mx-auto w-full max-w-[1100px] flex-1 space-y-4 px-3 pt-4 pb-16 sm:space-y-5 sm:px-6 sm:pt-6">
        <section className={`relative overflow-hidden rounded-[24px] bg-gradient-to-br p-5 text-white sm:p-8 ${PACKAGE_COLOR[isSkb ? "SKB" : "SKD"]}`}>
          <div className="grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_auto]">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="rounded-full bg-white px-3 py-1 text-slate-900">
                  {isSkb ? "SKB selesai" : !isFullSkd ? "Latihan SKD selesai" : attempt.passedPg ? "Lolos passing grade" : "Belum lolos passing grade"}
                </span>
                <span className="rounded-full bg-white/15 px-3 py-1 tabular-nums">Waktu {fmtClock(attempt.durationSec)}</span>
                {myRank !== undefined && (
                  <span className="rounded-full bg-white/15 px-3 py-1 tabular-nums">{byInstansi ? "Instansi" : "Nasional"} #{myRank} dari {total}</span>
                )}
              </p>
              <h1 className="mt-3 text-lg leading-snug font-semibold tracking-tight sm:text-2xl">{pkg.title.replace(/\s*\(Gratis\)$/, "")}</h1>
              <p className="mt-3 text-[64px] leading-none font-bold tracking-tight tabular-nums sm:text-[88px]">
                {attempt.scoreTotal}
                <span className="ml-2 text-xl font-medium tracking-normal text-white/60">/ {maxTotalScore}</span>
              </p>
            </div>
            <div className="flex items-center gap-5 rounded-[20px] bg-white/10 p-4 sm:p-5">
              <div className="relative grid size-28 shrink-0 place-items-center sm:size-32">
                <svg aria-hidden viewBox="0 0 80 80" className="absolute size-full -rotate-90" fill="none" strokeWidth={8}>
                  <circle cx="40" cy="40" r="35" stroke="rgba(255,255,255,0.18)" />
                  <circle cx="40" cy="40" r="35" stroke="#fff" strokeLinecap="round" pathLength="100" strokeDasharray={`${Math.round((correctCount / Math.max(1, fullQuestions.length)) * 100)} 100`} />
                </svg>
                <span className="text-center">
                  <span className="block text-2xl leading-none font-bold tabular-nums">{Math.round((correctCount / Math.max(1, fullQuestions.length)) * 100)}%</span>
                  <span className="text-[11px] text-white/70">soal tepat</span>
                </span>
              </div>
              <dl className="min-w-28 space-y-2 text-[13px] tabular-nums">
                {([["Tepat", correctCount, "bg-emerald-400"], ["Belum tepat", fullQuestions.length - correctCount - blankCount, "bg-amber-300"], ["Kosong", blankCount, "bg-white/40"]] as const).map(([label, value, dot]) => (
                  <div key={label} className="flex items-center gap-2">
                    <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${dot}`} />
                    <dt className="text-white/75">{label}</dt>
                    <dd className="ml-auto pl-3 font-bold">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <dl className="grid grid-cols-3 gap-2 sm:gap-4">
          {(isSkb
            ? [
                { label: "Skor SKB", value: String(skbScore), suffix: `/ ${maxTotalScore}`, pct: skbScore / Math.max(1, maxTotalScore), note: "CAT", ok: null },
                { label: "Skala 100", value: skbRatio(100), suffix: "", pct: skbScore / Math.max(1, maxTotalScore), note: "Nilai konversi", ok: null },
                { label: "Bobot 60%", value: skbRatio(60), suffix: "/ 60", pct: skbScore / Math.max(1, maxTotalScore), note: "Ke nilai akhir", ok: null },
              ]
            : skdSubCards.map((c) => ({
                label: c.code, value: String(c.score), suffix: isFullSkd ? `/ ${c.pgVal}` : `/ ${c.max}`,
                pct: c.score / Math.max(1, isFullSkd ? c.pgVal : c.max),
                note: isFullSkd ? (c.passed ? "Lolos ambang" : `Kurang ${c.pgVal - c.score}`) : c.name,
                ok: isFullSkd ? c.passed : null,
              }))
          ).map((item) => (
            <div key={item.label} className="min-w-0 rounded-[20px] bg-white p-3 shadow-[0_3px_18px_#401a2008] sm:p-5">
              <dt className="text-xs font-semibold text-slate-500 sm:text-[13px]">{item.label}</dt>
              <dd className="mt-1 text-2xl leading-tight font-bold tracking-tight tabular-nums sm:text-[34px]">
                {item.value}
                {item.suffix && <span className="ml-1 text-xs font-medium tracking-normal text-slate-400 sm:text-sm">{item.suffix}</span>}
              </dd>
              <dd aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div className={`h-full rounded-full ${item.ok ? "bg-emerald-500" : "bg-maroon-600"}`} style={{ width: `${Math.min(100, item.pct * 100)}%` }} />
              </dd>
              <dd className={`mt-1.5 text-[11.5px] font-semibold ${item.ok === null ? "text-slate-500" : item.ok ? "text-emerald-700" : "text-maroon-700"}`}>{item.note}</dd>
            </div>
          ))}
        </dl>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <Link href={`/dashboard/riwayat/${attempt.id}`} className="col-span-2 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-maroon-600 px-6 text-sm font-semibold text-white hover:bg-maroon-700">
            <Award aria-hidden className="size-4" /> Rapor &amp; sertifikat
          </Link>
          <button type="button" onClick={() => downloadScoreCardPng(attempt, pkg.title, fullQuestions.length, cardRank)}
            className="inline-flex h-12 items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-5 text-sm font-semibold text-ink hover:bg-slate-50">
            <Download aria-hidden className="size-4 text-muted" /> Unduh kartu
          </button>
          <Link href="/dashboard?tab=tryout&section=buku-salah" className="inline-flex h-12 items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-5 text-sm font-semibold text-ink hover:bg-slate-50">
            <BookmarkCheck aria-hidden className="size-4 text-maroon-600" /> Buku Salah
          </Link>
        </div>

        <div role="group" aria-label="Bagian hasil" className="grid grid-cols-3 gap-1 rounded-full bg-white p-1 shadow-[0_3px_18px_#401a2008]">
          {([["diagnosis", "Diagnosis", BarChart3, null], ["review", "Pembahasan", ShieldCheck, fullQuestions.length], ["ranking", "Peringkat", Trophy, total]] as const).map(([key, label, Icon, count]) => (
            <button key={key} type="button" aria-pressed={resultTab === key} onClick={() => setResultTab(key)}
              className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-2 text-[13px] font-semibold ${resultTab === key ? "bg-maroon-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}>
              <Icon aria-hidden className="hidden size-4 sm:block" />
              {label}
              {count !== null && <span className="text-[11.5px] tabular-nums opacity-70">{count}</span>}
            </button>
          ))}
        </div>

        {reportMsg && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[13px] font-medium text-emerald-800">
            {reportMsg}
          </div>
        )}

        {/* TAB 1: DIAGNOSIS & KARTU SKOR */}
        {resultTab === "diagnosis" && (
          <ExamDiagnosisPanel attempt={attempt} questions={fullQuestions} pkgTitle={pkg.title} rank={cardRank} />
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
          <section className="rounded-[20px] bg-white p-3 shadow-[0_3px_18px_#401a2008] sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 px-1">
              <div className="min-w-0">
                <h2 className="text-base font-semibold tracking-tight">Peringkat simulasi</h2>
                <p className="text-xs text-slate-500">
                  {isSkb ? "Urutan: total, lalu waktu tercepat." : "Urutan: lolos PG, total, TKP, TIU, TWK, lalu waktu tercepat."}
                </p>
                <p className="text-xs text-slate-500" aria-live="polite">
                  {total === 0 ? "Belum ada peserta yang masuk peringkat." :
                    total > topCount ? `Menampilkan ${topCount} teratas dari ${total} peserta${extraRow ? " dan posisi kamu" : ""}.` :
                    `${total} peserta masuk peringkat.`}
                  {!attempt.isFirstAttempt && " Hasil kamu tersimpan di riwayat dan tidak masuk peringkat."}
                </p>
              </div>
              <div className="grid w-full grid-cols-2 gap-1 rounded-full bg-slate-100 p-1 text-[12.5px] font-semibold sm:w-auto">
                {(["NATIONAL", "INSTANSI"] as const).map((scope) => (
                  <button key={scope} type="button" aria-pressed={rankScope === scope} disabled={scope === "INSTANSI" && !attempt.instansiSlug} onClick={() => setRankScope(scope)}
                    className={`min-h-9 rounded-full px-4 disabled:opacity-40 ${rankScope === scope ? "bg-maroon-600 text-white" : "text-slate-600 hover:text-ink"}`}>
                    {scope === "NATIONAL" ? "Nasional" : "Instansi"}
                  </button>
                ))}
              </div>
            </div>
            {byInstansi && <p className="mt-2 px-1 text-xs font-semibold text-maroon-700">{attempt.instansiNama}</p>}

            <ol className="mt-3 space-y-2">
              {shownLeaderboard.map((row) => {
                const isMe = row.id === attempt.id;
                return (
                  <li key={row.id} className={`flex items-center gap-3 rounded-2xl p-2.5 sm:p-3 ${isMe ? "bg-maroon-50 ring-1 ring-maroon-200" : "bg-slate-50"}`}>
                    <span className={`grid size-9 shrink-0 place-items-center rounded-xl text-[13px] font-bold tabular-nums ${row.rank === 1 ? "bg-amber-400 text-amber-950" : row.rank <= 3 ? "bg-maroon-600 text-white" : "bg-white text-slate-500"}`}>
                      {row.rank}
                    </span>
                    <UserAvatar name={row.userName} avatarUrl={isMe ? defaultUser?.avatarUrl ?? row.avatarUrl : row.avatarUrl} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-semibold text-ink">
                        {row.userName}
                        {isMe && <span className="ml-1.5 rounded-full bg-maroon-600 px-1.5 py-0.5 text-[10px] font-bold text-white">Kamu</span>}
                      </p>
                      <p className="truncate text-[11.5px] text-slate-500">
                        {row.instansiNama ?? "Umum / Nasional"}
                      </p>
                      {!isSkb && (
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          TWK {row.scoreTwk} · TIU {row.scoreTiu} · TKP {row.scoreTkp}
                          <span className={`ml-1.5 font-semibold ${row.passedPg ? "text-emerald-700" : "text-maroon-700"}`}>{row.passedPg ? "Lolos PG" : "Belum PG"}</span>
                        </p>
                      )}
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <p className="text-lg leading-tight font-bold">{row.scoreTotal}</p>
                      <p className="text-[11px] text-slate-500">{fmtClock(row.durationSec)}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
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
