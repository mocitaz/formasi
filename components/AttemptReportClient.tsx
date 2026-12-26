"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { NoticeFeed } from "@/lib/tryout/notifications";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  ChevronDown,
  Download,
  FileText,
  Printer,
  ShieldCheck,
} from "lucide-react";
import { ExamDiagnosisPanel } from "./ExamDiagnosisPanel";
import { InstansiLogo } from "./InstansiLogo";
import { DashboardFrame } from "./dashboard/DashboardFrame";
import { TIER_META } from "./dashboard/format";
import { PACKAGE_COLOR, artOf } from "./dashboard/PackageCard";
import { skdChecks } from "./dashboard/useDashboardProgress";
import { isStandardSkd } from "./dashboard/recommendation";
import type { SessionUser } from "@/lib/auth/session";
import { QuestionContent } from "./QuestionContent";
import { LogoutDialog } from "./dashboard/LogoutDialog";
import { useShortlist } from "@/lib/shortlist";
import { computeSubTopicRadar } from "@/lib/tryout/analytics";
import { buildCertificateSvg } from "@/lib/tryout/certificate-svg";
import { exportRaporTryoutPdf, exportSertifikatPdf } from "@/lib/tryout-pdf";
import type { BankQuestion } from "@/lib/tryout/taxonomy";
import type { AttemptRecord } from "@/lib/tryout/runtime";
import { summarizeAttempt } from "@/lib/tryout/attempt-summary";
import type { SafeZonePrediction } from "@/lib/tryout/predictor";
import { fmtRasio, num } from "@/lib/format";

const panel = "rounded-[20px] bg-white shadow-[0_3px_18px_#401a2008]";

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
  proOffer = null,
  notices,
  rank = null,
}: {
  user: Pick<SessionUser, "name" | "email" | "avatarUrl" | "activeTier" | "role">;
  attempt: AttemptRecord;
  questions: BankQuestion[];
  pkgTitle: string;
  prediction: SafeZonePrediction;
  instansiLogo?: string | null;
  instansiSingkatan?: string | null;
  notices: NoticeFeed;
  rank?: { position: number; total: number } | null;
  proOffer?: { slug: string; name: string; priceIdr: number; durationDays: number } | null;
}) {
  const router = useRouter();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const isSkb = attempt.examType === "SKB" || (attempt.scoreSkb ?? 0) > 0;
  const [tab, setTab] = useState<"diagnosis" | "review">("diagnosis");
  const [reviewFilter, setReviewFilter] = useState<"ALL" | "WRONG" | "TWK" | "TIU" | "TKP">("ALL");
  const { saved, compare } = useShortlist(user.email.toLowerCase());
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
  const questionCount = Object.keys(attempt.answers).length || questions.length;
  const incomplete = questions.length < questionCount;
  const maxPossibleScore = Math.max(1, questionCount) * 5;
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
    setPrintMenuOpen(false);
    const payload = {
      attempt,
      pkgTitle,
      certNo,
      formattedDate,
      durationFormatted: fmtClock(attempt.durationSec),
      isSkb,
      questionCount,
      skbScore,
      maxPossibleScore,
      skbScale100,
      skbWeight60,
      prediction,
      subTopicRadar,
    };
    if (modeToPrint === "certificate") {
      exportSertifikatPdf(payload);
    } else {
      exportRaporTryoutPdf(payload);
    }
  };

  const filteredReview = questions.map((q, index) => ({ q, number: index + 1 })).filter(({ q }) => {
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
        questionCount,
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
      questionCount,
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

  const summary = summarizeAttempt(attempt);
  const standard = isStandardSkd(summary);
  const gauges = standard ? skdChecks(summary, attempt.jalurKebutuhan) : [];

  return (
    <>
      <DashboardFrame name={user.name} avatarUrl={user.avatarUrl} tier={TIER_META[user.activeTier].label}
        sidebar={{ activeTab: "riwayat", savedCount: saved.length, compareCount: compare.length,
          staff: user.role === "ADMIN" || user.role === "EDITOR", logout: () => setConfirmLogout(true) }}
        switchTab={tab => router.push(`/dashboard?tab=${tab}`)}
        search={query => router.push(`/dashboard?tab=tryout&q=${encodeURIComponent(query)}`)}
        notices={notices}>
        <div className="flex flex-wrap items-center justify-between gap-x-2 print:hidden">
          <Link href="/dashboard?tab=riwayat" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-maroon-600 hover:underline">
            <ArrowLeft size={17} /> Riwayat &amp; Rapor
          </Link>
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <button type="button" onClick={downloadFormalCertificate} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-white px-4 text-[13px] font-semibold text-maroon-700 shadow-[0_3px_18px_#401a2008] hover:bg-maroon-50">
              <Download size={16} /> Sertifikat PNG
            </button>
              <div ref={printMenuRef} className="relative max-sm:flex-1">
                <button
                  type="button"
                  aria-expanded={printMenuOpen}
                  onClick={() => setPrintMenuOpen((v) => !v)}
                  className="inline-flex h-11 w-full justify-center items-center gap-1.5 rounded-full max-sm:px-1 bg-white px-4 text-[13px] font-semibold text-slate-900 shadow-[0_3px_18px_#401a2008] transition-colors hover:bg-maroon-50/60 hover:text-maroon-600 hover:ring-maroon-600/30"
                >
                  <Printer aria-hidden className="size-3.5 text-maroon-600" />
                  <span>Unduh PDF</span>
                  <ChevronDown aria-hidden className="size-3.5 text-slate-400" />
                </button>
                {printMenuOpen && (
                  <div className="absolute right-0 top-12 z-40 w-[min(16rem,calc(100vw-2rem))] rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-[0_18px_40px_-16px_rgba(15,23,42,0.22)] sm:left-auto sm:right-0 sm:w-64">
                    <button
                      type="button"
                      onClick={() => triggerPrint("certificate")}
                      className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-maroon-50/60"
                    >
                      <Award aria-hidden className="mt-0.5 size-4 shrink-0 text-maroon-600" />
                      <div>
                        <p className="text-[12.5px] font-semibold text-ink">Sertifikat Resmi (PDF)</p>
                        <p className="text-[11px] text-slate-500">1 Halaman A4 Landscape · No. Sertifikat</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerPrint("report")}
                      className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-slate-50"
                    >
                      <FileText aria-hidden className="mt-0.5 size-4 shrink-0 text-slate-600" />
                      <div>
                        <p className="text-[12.5px] font-semibold text-ink">Rapor Evaluasi (PDF)</p>
                        <p className="text-[11px] text-slate-500">A4 Portrait · Skor, Zona Aman &amp; Subtopik</p>
                      </div>
                    </button>
                  </div>
                )}
              </div>

          </div>
        </div>

        <div className="grid gap-4 sm:gap-5 min-[80rem]:grid-cols-[minmax(0,1fr)_360px]">
          {/* Warna mengikuti kartu paket: biru tua SKD, hijau tua SKB */}
          <header className={`relative flex min-w-0 flex-col justify-between gap-3 overflow-hidden rounded-[20px] bg-linear-to-br p-4 sm:gap-4 text-white sm:p-6 ${PACKAGE_COLOR[isSkb ? "SKB" : "SKD"]}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/tryout/art/${artOf({ slug: attempt.packageSlug, examType: isSkb ? "SKB" : "SKD" })}.svg`} alt="" className="pointer-events-none absolute right-2 bottom-2 size-20 sm:right-5 sm:size-40" />
            <div className="relative">
              <p className="flex flex-wrap items-center gap-2 text-xs text-white/85">
                <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-slate-900">{standard ? (attempt.passedPg ? "Lolos PG" : "Belum PG") : isSkb ? "SKB" : "SKD"}</span>
                <span>{formattedDate} · {fmtClock(attempt.durationSec)}</span>
              </p>
              <h1 className="mt-2 text-lg leading-tight font-bold tracking-tight [overflow-wrap:anywhere] sm:text-2xl">{pkgTitle}</h1>
            </div>
            <div className="relative">
              <p className="tabular-nums"><strong className="text-4xl leading-none font-bold tracking-tight sm:text-[52px]">{attempt.scoreTotal}</strong><span className="text-sm text-white/80"> / {maxPossibleScore}</span></p>
              <Link href="/dashboard?tab=tryout" className="group mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-[13px] font-semibold text-slate-900">
                Tryout lain <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
              </Link>
              <p className="mt-3 w-[70%] text-[11px] max-sm:hidden text-white/70 [overflow-wrap:anywhere]">{attempt.userName} · {certNo}</p>
            </div>
          </header>

          <section className={`${panel} flex min-w-0 flex-col justify-between gap-4 p-4 sm:p-5`}>
            <h2 className="flex flex-wrap items-center justify-between gap-1 text-base font-semibold tracking-tight">
              Rincian skor <span className="text-xs font-medium tracking-normal text-slate-500">{questionCount} soal</span>
            </h2>
            {standard ? (
              <ul className="space-y-3">
                {gauges.map(c => (
                  <li key={c.code}>
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="min-w-0"><strong className="font-semibold">{c.code}</strong> <span className="text-xs text-slate-500">{c.label}</span></span>
                      <span className="shrink-0 tabular-nums"><strong className="font-semibold">{c.score}</strong><span className="text-slate-500"> / {c.pg}</span></span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div role="progressbar" aria-label={`${c.code} menuju ambang`} aria-valuenow={Math.min(c.score, c.pg)} aria-valuemin={0} aria-valuemax={c.pg} className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div className={`h-full rounded-full ${c.ok ? "bg-success" : "bg-maroon-600"}`} style={{ width: `${Math.min(100, (c.score / c.pg) * 100)}%` }} />
                      </div>
                      <span className={`w-[76px] shrink-0 text-right text-[11px] font-semibold tabular-nums ${c.ok ? "text-success" : "text-maroon-700"}`}>{c.ok ? "Lolos" : `Kurang ${c.pg - c.score}`}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <dl className="divide-y divide-slate-100">
                {(isSkb ? [["SKB CAT", skbScore], ["Skala 100", skbScale100], ["Bobot akhir (60%)", skbWeight60]]
                  : [["TWK", attempt.scoreTwk], ["TIU", attempt.scoreTiu], ["TKP", attempt.scoreTkp]]).map(([label, value]) =>
                    <div key={label} className="flex items-center justify-between py-2.5 text-sm"><dt>{label}</dt><dd className="text-lg font-semibold tabular-nums">{value}</dd></div>)}
              </dl>
            )}
            {standard && gauges.length === 2 && <p className="text-center text-xs text-slate-600">TWK {attempt.scoreTwk} · TIU {attempt.scoreTiu} · TKP {attempt.scoreTkp}</p>}
          </section>
        </div>

        {!isSkb && (
          <section className={`${panel} p-4 sm:p-5`}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                {instansiLogo && <InstansiLogo logo={instansiLogo} nama={prediction.instansiNama} singkatan={instansiSingkatan ?? prediction.instansiNama} size={40} />}
                <div className="min-w-0">
                  <h2 className="text-base font-semibold tracking-tight">{attempt.instansiNama ?? prediction.instansiNama}</h2>
                  <p className="text-[13px] text-slate-600">{prediction.status === "ZONA_AMAN" ? "Zona aman" : prediction.status === "PERBATASAN" ? "Perbatasan" : "Di bawah zona aman"} · Estimasi 3× kuota</p>
                </div>
              </div>
              <div className="grid shrink-0 grid-cols-2 gap-2 text-center text-[11px] text-slate-500 tabular-nums">
                <p className="rounded-2xl bg-surface px-4 py-2">{prediction.isProjected ? "Proyeksi SKD" : "Skor SKD"}<strong className="block text-lg font-bold text-slate-900">{prediction.projectedSkd550}</strong></p>
                <p className="rounded-2xl bg-maroon-50 px-4 py-2">Target aman<strong className="block text-lg font-bold text-maroon-700">{prediction.safeScoreMin}–{prediction.safeScoreMax}</strong></p>
              </div>
            </div>
            <details className="mt-2 text-[13px] leading-relaxed text-slate-600">
              <summary className="cursor-pointer py-2 font-medium text-maroon-600">Dasar estimasi</summary>
              {prediction.summary} {prediction.isProjected && "Skor diproyeksikan ke skala 550."}
              <p>Data pelamar {prediction.updatedLabel}{prediction.ratio ? ` · Rasio ${fmtRasio(prediction.ratio)}` : prediction.pelamar ? ` · ${num(prediction.pelamar)} pelamar` : ""}</p>
            </details>
          </section>
        )}
        {user.activeTier === "FREE" && user.role === "USER" && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[20px] bg-maroon-50 px-4 text-[13px] print:hidden">
            <Link className="inline-flex min-h-11 items-center font-semibold text-maroon-700" href={proOffer ? `/checkout/${proOffer.slug}` : "/paket"}>
              {proOffer ? `${proOffer.name} · Rp${num(proOffer.priceIdr)} untuk ${proOffer.durationDays} hari` : "Buka paket premium"}
            </Link>
            <Link href="/paket" className="inline-flex min-h-11 items-center text-slate-600 hover:underline">Semua paket →</Link>
          </div>
        )}

      {(incomplete || !attempt.examSessionId) && (
        <p className="px-1 text-xs leading-relaxed text-slate-500">
          {incomplete
            ? "Sebagian arsip soal tidak tersedia. Skor asli tetap tersimpan. Diagnosis lengkap belum dapat ditampilkan."
            : "Ujian ini berlangsung sebelum versi soal diarsipkan. Pembahasan mengikuti bank soal saat ini dan bisa berbeda dari soal saat ujian. Skor asli tetap tersimpan."}
        </p>
      )}

      {/* Tabs Diagnosis & Pembahasan */}
      <div role="group" aria-label="Tampilan rapor" className="flex gap-1 print:hidden">
        {([["diagnosis", "Diagnosis", BarChart3], ["review", `Pembahasan (${questions.length})`, ShieldCheck]] as const).map(([key, label, Icon]) => (
          <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}
            className="inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-[13px] font-semibold text-slate-500 hover:bg-white hover:text-ink aria-pressed:bg-maroon-100 aria-pressed:text-maroon-700">
            <Icon aria-hidden size={15} />{label}
          </button>
        ))}
      </div>

      {tab === "diagnosis" && !incomplete && <ExamDiagnosisPanel attempt={attempt} questions={questions} pkgTitle={pkgTitle} rank={rank} />}

      {tab === "review" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5 print:hidden">
            {(isSkb ? (["ALL", "WRONG"] as const) : (["ALL", "WRONG", "TWK", "TIU", "TKP"] as const)).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setReviewFilter(f)}
                aria-pressed={reviewFilter === f}
                className={`h-10 flex-auto rounded-full px-3 text-[12px] font-semibold sm:h-9 sm:flex-none sm:px-4 ${
                  reviewFilter === f ? "bg-maroon-600 text-white" : "bg-white text-slate-600"
                }`}
              >
                {f === "ALL" ? <>Semua<span className="hidden sm:inline"> Soal</span></> : f === "WRONG" ? <><span className="sm:hidden">Salah</span><span className="hidden sm:inline">{isSkb ? "Belum Benar" : "Salah / TKP < 5"}</span></> : f}
              </button>
            ))}
          </div>

          {reviewFilter === "WRONG" && !isSkb && <p className="text-xs text-slate-600 sm:hidden">Termasuk soal TKP dengan nilai di bawah 5.</p>}
          {filteredReview.length === 0 && <p role="status" className="rounded-2xl bg-white p-5 text-center text-sm text-slate-600">Tidak ada soal untuk filter ini.</p>}
          {filteredReview.map(({ q, number }) => {
            const userAns = attempt.answers[q.id];
            return (
              <div key={q.id} className={`${panel} p-4 sm:p-5`}>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 text-[12px] font-semibold">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-ink">#{number}</span>
                    <span className="rounded bg-maroon-50 px-2 py-0.5 text-maroon-600">{q.category}</span>
                    <span className="rounded bg-surface px-2 py-0.5 text-muted">{q.subTopic}</span>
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
                              ? "border-maroon-300 bg-maroon-50/60"
                              : "border-slate-100 bg-slate-50"
                        }`}
                      >
                        {isImgGrid ? (
                          <div className="flex flex-col gap-2">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-ink">{opt.key}</span>
                              <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-bold tabular-nums ring-1 ring-line">
                                {isBest && isUserPick ? "Pilihanmu · Kunci" : isBest ? "Kunci" : isUserPick ? "Pilihanmu" : `Poin ${opt.score}`}
                              </span>
                            </div>
                            <QuestionContent text={opt.text} imageUrl={opt.imageUrl} compact />
                          </div>
                        ) : (
                          <>
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex min-w-0 items-start gap-2">
                                <span className="font-bold text-ink">{opt.key}.</span>
                                <QuestionContent text={opt.text} imageUrl={opt.imageUrl} compact />
                              </div>
                              <span className="shrink-0 text-right text-[11px] font-semibold text-slate-500 tabular-nums">
                                {opt.score} poin{isUserPick && <span className="block text-maroon-700">Pilihanmu</span>}
                              </span>
                            </div>
                            {opt.rationale && <p className="mt-1 pl-5 text-[12px] text-muted">{opt.rationale}</p>}
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-4 rounded-2xl bg-surface p-4 text-[13px]">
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
      </DashboardFrame>
      {confirmLogout && (
        <LogoutDialog name={user.name} email={user.email} avatarUrl={user.avatarUrl}
          onDismiss={() => setConfirmLogout(false)} />
      )}
    </>
  );
}
