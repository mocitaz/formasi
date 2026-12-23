"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, Download, Flame, Gauge, Target, XCircle } from "lucide-react";
import { computeSubTopicRadar, computeTimeAccuracyMatrix } from "@/lib/tryout/analytics";
import type { BankQuestion } from "@/lib/tryout/taxonomy";
import type { AttemptRecord } from "@/lib/tryout/runtime";

import { isStandardSkd } from "./dashboard/recommendation";
import { skdChecks } from "./dashboard/useDashboardProgress";

function subtestThresholds(attempt: AttemptRecord) {
  const checks = isStandardSkd(attempt) ? skdChecks(attempt, attempt.jalurKebutuhan) : [];
  return (code: string) => checks.find(item => item.code === code);
}

function fmtDuration(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

function fmtDateShort(iso?: string) {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return "2026";
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
}

export function downloadScoreCardPng(attempt: AttemptRecord, pkgTitle: string, totalQuestions = 110) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const threshold = subtestThresholds(attempt);
  const isSkb = attempt.examType === "SKB" || (attempt.scoreSkb ?? 0) > 0;
  const maxScore = Math.max(1, totalQuestions * 5);
  const effectiveScore = isSkb ? (attempt.scoreSkb ?? attempt.scoreTotal) : attempt.scoreTotal;
  const accPct = Math.min(100, Math.round((effectiveScore / maxScore) * 100));
  const accent = isSkb || attempt.passedPg ? "#059669" : "#A6333C";

  // Clean light editorial backdrop (selaras dengan sistem desain baru Portal CPNS)
  const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
  bg.addColorStop(0, "#FAFAFA");
  bg.addColorStop(0.55, "#F3F2F2");
  bg.addColorStop(1, "#F2EFEF");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1350);

  // Soft crimson corner accents
  const g1 = ctx.createRadialGradient(940, 140, 40, 940, 140, 520);
  g1.addColorStop(0, "rgba(245, 211, 211, 0.72)");
  g1.addColorStop(1, "rgba(245, 211, 211, 0)");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, 1080, 1350);

  const g2 = ctx.createRadialGradient(140, 1180, 40, 140, 1180, 480);
  g2.addColorStop(0, "rgba(254, 226, 226, 0.48)");
  g2.addColorStop(1, "rgba(254, 226, 226, 0)");
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, 1080, 1350);

  // Outer white certificate card
  ctx.save();
  ctx.shadowColor = "rgba(15, 23, 42, 0.12)";
  ctx.shadowBlur = 48;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.roundRect(72, 72, 936, 1206, 44);
  ctx.fill();
  ctx.restore();

  // Top brand strip
  ctx.fillStyle = "#292628";
  ctx.font = "700 28px system-ui, -apple-system, sans-serif";
  ctx.fillText("PORTAL CPNS · KARTU SKOR CAT 2026", 128, 152);

  // Status badge top right
  ctx.fillStyle = isSkb || attempt.passedPg ? "#ECFDF5" : "#FEF2F2";
  ctx.beginPath();
  ctx.roundRect(692, 114, 260, 56, 28);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.font = "700 24px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(isSkb ? "SELESAI SKB" : !isStandardSkd(attempt) ? "LATIHAN" : attempt.passedPg ? "LOLOS PG" : "BELUM LOLOS PG", 822, 150);
  ctx.textAlign = "left";

  // Divider
  ctx.strokeStyle = "#F3F2F2";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(128, 196);
  ctx.lineTo(952, 196);
  ctx.stroke();

  // Participant identity
  ctx.fillStyle = "#292628";
  ctx.font = "700 46px system-ui, -apple-system, sans-serif";
  ctx.fillText(attempt.userName.slice(0, 28), 128, 272);
  ctx.fillStyle = "#716B6D";
  ctx.font = "500 26px system-ui, -apple-system, sans-serif";
  ctx.fillText((attempt.instansiNama ?? "Target Nasional CASN 2026").slice(0, 46), 128, 316);
  ctx.fillStyle = "#999395";
  ctx.font = "500 22px system-ui, -apple-system, sans-serif";
  ctx.fillText(pkgTitle.slice(0, 56), 128, 354);

  // Hero Score Box
  ctx.fillStyle = "#FAFAFA";
  ctx.beginPath();
  ctx.roundRect(128, 404, 824, 260, 32);
  ctx.fill();

  ctx.fillStyle = "#716B6D";
  ctx.font = "700 22px system-ui, -apple-system, sans-serif";
  ctx.fillText(isSkb ? "SKOR SIMULASI SKB CAT" : "SKOR KUMULATIF", 172, 468);
  ctx.fillStyle = "#292628";
  ctx.font = "800 132px system-ui, -apple-system, sans-serif";
  const scoreText = String(effectiveScore);
  ctx.fillText(scoreText, 172, 602);
  const scoreWidth = ctx.measureText(scoreText).width;
  ctx.fillStyle = "#999395";
  ctx.font = "600 32px system-ui, -apple-system, sans-serif";
  ctx.fillText(`/ ${maxScore}`, 192 + scoreWidth, 602);

  // Accuracy Ring on right of Score Box
  const cx = 804;
  const cy = 534;
  const r = 82;
  ctx.strokeStyle = "#E7E5E5";
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 14;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * accPct) / 100);
  ctx.stroke();

  ctx.fillStyle = "#292628";
  ctx.font = "800 38px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`${accPct}%`, cx, cy + 8);
  ctx.fillStyle = "#716B6D";
  ctx.font = "600 18px system-ui, -apple-system, sans-serif";
  ctx.fillText("AKURASI", cx, cy + 36);
  ctx.textAlign = "left";

  // 3 Sub-test tiles (SKD: TWK/TIU/TKP; SKB: Skor CAT / Skala 100 / Kontribusi 60%)
  const subCards = isSkb
    ? [
        { label: "SKB CAT", score: String(effectiveScore), pg: `Maks ${maxScore}` },
        { label: "SKALA 100", score: ((effectiveScore / maxScore) * 100).toFixed(1), pg: "Nilai Konversi" },
        { label: "BOBOT 60%", score: ((effectiveScore / maxScore) * 60).toFixed(1), pg: "Nilai Akhir" },
      ]
    : [
        { label: "TWK", score: String(attempt.scoreTwk), pg: threshold("TWK") ? `PG ${threshold("TWK")?.pg}` : "Skor" },
        { label: "TIU", score: String(attempt.scoreTiu), pg: threshold("TIU") ? `PG ${threshold("TIU")?.pg}` : "Skor" },
        { label: "TKP", score: String(attempt.scoreTkp), pg: threshold("TKP") ? `PG ${threshold("TKP")?.pg}` : "Skor" },
      ];
  subCards.forEach((c, i) => {
    const x = 128 + i * 284;
    ctx.fillStyle = "#FAFAFA";
    ctx.beginPath();
    ctx.roundRect(x, 704, 256, 210, 26);
    ctx.fill();
    ctx.fillStyle = "#716B6D";
    ctx.font = "700 24px system-ui, -apple-system, sans-serif";
    ctx.fillText(c.label, x + 28, 756);
    ctx.fillStyle = "#292628";
    ctx.font = "800 62px system-ui, -apple-system, sans-serif";
    ctx.fillText(c.score, x + 28, 842);
    ctx.fillStyle = "#999395";
    ctx.font = "600 20px system-ui, -apple-system, sans-serif";
    ctx.fillText(c.pg, x + 28, 884);
  });

  // Telemetry strip
  ctx.fillStyle = "#FAFAFA";
  ctx.beginPath();
  ctx.roundRect(128, 954, 824, 124, 24);
  ctx.fill();
  const avgSec = totalQuestions > 0 ? Math.round(attempt.durationSec / totalQuestions) : 0;
  const stats = [
    { k: "DURASI", v: fmtDuration(attempt.durationSec) },
    { k: "RATA-RATA", v: `${avgSec} dtk/soal` },
    { k: "TANGGAL", v: fmtDateShort(attempt.submittedAt) },
  ];
  stats.forEach((st, i) => {
    const sx = 168 + i * 270;
    ctx.fillStyle = "#999395";
    ctx.font = "700 18px system-ui, -apple-system, sans-serif";
    ctx.fillText(st.k, sx, 1002);
    ctx.fillStyle = "#292628";
    ctx.font = "700 28px system-ui, -apple-system, sans-serif";
    ctx.fillText(st.v, sx, 1044);
  });

  // Subtle diagonal watermark for organic brand visibility when shared on TikTok/IG/X
  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2 + 40);
  ctx.rotate(-Math.PI / 10);
  ctx.fillStyle = "rgba(15, 23, 42, 0.035)";
  ctx.font = "800 84px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("PORTALCPNS.COM", 0, 0);
  ctx.restore();

  // Dashed footer
  ctx.strokeStyle = "#E7E5E5";
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(128, 1118);
  ctx.lineTo(952, 1118);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.textAlign = "left";
  ctx.fillStyle = "#716B6D";
  ctx.font = "600 21px system-ui, -apple-system, sans-serif";
  ctx.fillText("Ukur peluang SKD 2026 & simulasi CAT 110 soal gratis di:", 128, 1178);
  ctx.fillStyle = "#999395";
  ctx.font = "500 18px system-ui, -apple-system, sans-serif";
  ctx.fillText("Simulasi Independen · Acuan PermenPANRB 18/2026", 128, 1212);

  // Branded pill badge on bottom-right
  ctx.fillStyle = "#292628";
  ctx.beginPath();
  ctx.roundRect(708, 1150, 244, 62, 18);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 24px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("portalcpns.com", 830, 1189);
  ctx.textAlign = "left";

  const link = document.createElement("a");
  link.download = `kartu-skor-portalcpns-${attempt.scoreTotal}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

export function ExamDiagnosisPanel({
  attempt,
  questions,
  pkgTitle,
}: {
  attempt: AttemptRecord;
  questions: BankQuestion[];
  pkgTitle: string;
}) {
  const radar = useMemo(() => computeSubTopicRadar(attempt, questions), [attempt, questions]);
  const matrix = useMemo(() => computeTimeAccuracyMatrix(attempt, questions), [attempt, questions]);
  const weakest = radar[0];
  const threshold = subtestThresholds(attempt);
  const isSkb = attempt.examType === "SKB" || (attempt.scoreSkb ?? 0) > 0;

  const totalQ = Math.max(1, questions.length);
  const maxTotalScore = totalQ * 5;
  const accuracyPct = Math.min(100, Math.round((attempt.scoreTotal / maxTotalScore) * 100));
  const correctCount = questions.filter((q) => (attempt.answers[q.id]?.score ?? 0) === 5).length;
  const avgSec = Math.round(attempt.durationSec / totalQ);
  const certCode = attempt.id.replace(/[^a-zA-Z0-9]/g, "").slice(-6).toUpperCase();

  const twkMax = Math.max(1, questions.filter((q) => q.category === "TWK").length * 5);
  const tiuMax = Math.max(1, questions.filter((q) => q.category === "TIU").length * 5);
  const tkpMax = Math.max(1, questions.filter((q) => q.category === "TKP").length * 5);

  const ringR = 32;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC * (1 - accuracyPct / 100);

  const quadrants = [
    { label: "Cepat & Benar", count: matrix.counts.fast_correct, note: "Ideal", dot: "bg-emerald-500" },
    { label: "Lambat & Benar", count: matrix.counts.slow_correct, note: "Perlu tempo", dot: "bg-slate-500" },
    { label: "Cepat & Salah", count: matrix.counts.fast_wrong, note: "Kurang teliti", dot: "bg-amber-400" },
    { label: "Lambat & Salah", count: matrix.counts.slow_wrong, note: "Prioritas ulang", dot: "bg-maroon-600" },
  ];

  return (
    <div className="grid grid-cols-1 items-start gap-3 sm:gap-6 lg:grid-cols-[1.32fr_384px]">
      {/* KOLOM KIRI: Satu Lembar Diagnostik Terpadu (Hairline Divided) */}
      <div className="min-w-0 divide-y divide-slate-200/80 rounded-[24px] border border-slate-200/85 bg-white shadow-[0_14px_36px_-28px_rgba(15,23,42,0.12)]">
        {/* 1. Akurasi per Sub-Topik */}
        <section className="p-4 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-5">
            <div>
              <h2 className="flex items-center gap-2 text-[15.5px] font-semibold tracking-[-0.02em] text-ink">
                <Target aria-hidden className="size-4 text-maroon-600" />
                <span>Akurasi per Sub-Topik</span>
              </h2>
              <p className="mt-0.5 text-[12px] text-muted">
                Diurutkan dari topik terlemah untuk fokus latihan berikutnya.
              </p>
            </div>
            {weakest && (
              <Link
                href="/tryout"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-maroon-600 px-4 text-[12px] font-semibold text-white transition-colors hover:bg-maroon-700"
              >
                <Flame aria-hidden className="size-3.5" />
                <span className="max-w-[170px] truncate">Latih di Tryout CAT</span>
                <ArrowRight aria-hidden className="size-3" />
              </Link>
            )}
          </div>

          <ul className="divide-y divide-slate-100">
            {radar.map((s) => (
              <li key={`${s.category}-${s.subTopic}`} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-3 text-[13px]">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`w-8 shrink-0 font-mono text-[11px] font-bold uppercase tracking-[0.06em] ${
                        s.category === "TKP" ? "text-maroon-600" : "text-muted"
                      }`}
                    >
                      {s.category}
                    </span>
                    <span className="sm:truncate font-medium text-ink">{s.subTopic}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 font-mono text-[12px] tabular-nums">
                    <span className="text-muted">{s.avgTimeSec}<span className="sm:hidden"> dtk</span><span className="hidden sm:inline">d</span></span>
                    <span
                      className={`w-10 text-right font-bold ${
                        s.accuracyPct < 60
                          ? "text-maroon-600"
                          : s.accuracyPct < 80
                            ? "text-amber-600"
                            : "text-emerald-600"
                      }`}
                    >
                      {s.accuracyPct}%
                    </span>
                  </div>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${
                      s.accuracyPct < 60
                        ? "bg-maroon-600"
                        : s.accuracyPct < 80
                          ? "bg-amber-400"
                          : "bg-emerald-500"
                    }`}
                    style={{ width: `${s.accuracyPct}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* 2. Kecepatan & Ketepatan */}
        <section className="p-4 sm:p-7">
          <div className="flex items-center justify-between gap-2 pb-4">
            <h2 className="flex items-center gap-2 text-[15.5px] font-semibold tracking-[-0.02em] text-ink">
              <Gauge aria-hidden className="size-4 text-ink" />
              <span>Peta Kecepatan &amp; Ketepatan</span>
            </h2>
            <span className="font-mono text-[11px] text-muted">Target ≤ 60d/soal</span>
          </div>

          <div className="grid grid-cols-2 divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-slate-50 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            {quadrants.map((q) => (
              <div key={q.label} className="px-4 py-3.5">
                <div className="flex items-center gap-1.5">
                  <span aria-hidden className={`size-2 shrink-0 rounded-full ${q.dot}`} />
                  <span className="text-[11px] font-medium text-muted">{q.label}</span>
                </div>
                <p className="mt-2 font-mono text-[24px] font-bold leading-none text-ink tabular-nums">
                  {q.count}
                </p>
                <p className="mt-1 text-[11px] text-muted">{q.note}</p>
              </div>
            ))}
          </div>

          {matrix.slowest.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2.5 text-[12px]">
              <span className="inline-flex items-center gap-1 font-medium text-muted">
                <Clock aria-hidden className="size-3.5" /> Soal terlama:
              </span>
              {matrix.slowest.slice(0, 3).map((m) => (
                <span
                  key={m.questionId}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-3 py-1 text-[11.5px] font-medium text-ink tabular-nums"
                >
                  <span>#{m.index} {m.category}</span>
                  <span className="text-slate-300">·</span>
                  <span className="font-mono font-semibold text-maroon-600">{m.timeSpentSec}d</span>
                </span>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* KOLOM KANAN: Kartu Skor CAT 2026 Digital Pass (Clean Light Editorial — Tanpa Pastel Hijau) */}
      <aside className="min-w-0 lg:sticky lg:top-20">
        <div className="overflow-hidden rounded-[24px] border border-slate-200/90 bg-white shadow-[0_22px_50px_-30px_rgba(15,23,42,0.16)]">
          {/* Header Kartu Skor dengan Soft Mist Gradient */}
          <div
            className="border-b border-slate-100 px-4 sm:px-6 py-4"
            style={{
              background:
                "radial-gradient(65% 110% at 95% 0%, rgba(245, 211, 211, 0.55) 0%, transparent 72%), linear-gradient(180deg, #FFFFFF 0%, #FAFAFA 100%)",
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <svg aria-hidden viewBox="0 0 18 18" className="size-4 shrink-0">
                  <circle cx="3" cy="3" r="1.7" fill="#292628" />
                  <circle cx="9" cy="3" r="1.7" fill="#292628" />
                  <circle cx="15" cy="3" r="1.7" fill="#292628" />
                  <circle cx="3" cy="9" r="1.7" fill="#292628" />
                  <circle cx="9" cy="9" r="1.7" fill="#292628" />
                  <circle cx="15" cy="9" r="1.7" fill="#292628" />
                  <circle cx="3" cy="15" r="1.7" fill="#292628" />
                  <circle cx="9" cy="15" r="1.7" fill="#292628" />
                  <circle cx="15" cy="15" r="1.7" fill="#A6333C" />
                </svg>
                <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.12em] text-ink">
                  Kartu Skor CAT 2026
                </span>
              </div>
              <span className="font-mono text-[10.5px] font-semibold text-muted">
                #{certCode}
              </span>
            </div>
          </div>

          <div className="p-4 sm:p-6">
            {/* Identitas Peserta + Status PG Text-Only */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-[16px] font-semibold tracking-[-0.02em] text-ink">
                  {attempt.userName}
                </p>
                <p className="mt-0.5 truncate text-[12px] text-muted">
                  {attempt.instansiNama ?? "Target Nasional CASN 2026"}
                </p>
              </div>
              {!isStandardSkd(attempt) ? <span className="shrink-0 text-xs font-semibold text-maroon-700">{isSkb ? "SKB CAT" : "Latihan"}</span> : (
              <span
                className={`inline-flex shrink-0 items-center gap-1 pt-0.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] ${
                  attempt.passedPg ? "text-emerald-600" : "text-maroon-600"
                }`}
              >
                {attempt.passedPg ? <CheckCircle2 className="size-3.5" /> : <XCircle className="size-3.5" />}
                {attempt.passedPg ? "Lolos PG" : "Belum PG"}
              </span>
              )}
            </div>

            {/* Skor Utama + Mini Ring Akurasi */}
            <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-slate-200/75 bg-slate-50 px-3 sm:px-4 py-4">
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                  Skor Kumulatif
                </p>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-mono max-sm:text-[30px] text-[38px] font-bold leading-none tracking-[-0.04em] text-ink tabular-nums">
                    {attempt.scoreTotal}
                  </span>
                  <span className="font-mono text-[13px] font-medium text-muted tabular-nums">
                    / {maxTotalScore}
                  </span>
                </div>
                <p className="mt-1.5 text-[11.5px] text-muted tabular-nums">
                  {correctCount} dari {questions.length} soal tepat
                </p>
              </div>

              <div className="relative flex size-16 sm:size-20 shrink-0 items-center justify-center">
                <svg viewBox="0 0 80 80" className="size-full -rotate-90">
                  <circle cx="40" cy="40" r={ringR} fill="none" stroke="#E7E5E5" strokeWidth="6.5" />
                  <circle
                    cx="40"
                    cy="40"
                    r={ringR}
                    fill="none"
                    stroke={attempt.passedPg ? "#10B981" : "#A6333C"}
                    strokeWidth="6.5"
                    strokeLinecap="round"
                    strokeDasharray={ringC}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-[14.5px] font-bold leading-none text-ink tabular-nums">
                    {accuracyPct}%
                  </span>
                  <span className="mt-0.5 font-mono text-[8px] font-semibold uppercase tracking-wider text-muted">
                    Akurasi
                  </span>
                </div>
              </div>
            </div>

            {/* Rincian Sub-Tes */}
            {!isSkb && (
              <div className="mt-3 grid grid-cols-3 gap-2">
                {[
                  { label: "TWK", val: attempt.scoreTwk, max: twkMax, check: threshold("TWK") },
                  { label: "TIU", val: attempt.scoreTiu, max: tiuMax, check: threshold("TIU") },
                  { label: "TKP", val: attempt.scoreTkp, max: tkpMax, check: threshold("TKP") },
                ].map((x) => {
                  const p = Math.min(100, Math.round((x.val / x.max) * 100));
                  return (
                    <div key={x.label} className="max-sm:px-1 max-sm:text-center rounded-xl border border-slate-200/75 bg-white px-3 py-2.5">
                      <div className="flex flex-col sm:flex-row items-center justify-between font-mono text-[10px] font-semibold text-muted">
                        <span className="text-ink">{x.label}</span>
                        <span>{x.check ? `PG ${x.check.pg}` : `/ ${x.max}`}</span>
                      </div>
                      <p className="mt-1 font-mono text-[18px] font-bold leading-none text-ink tabular-nums">
                        {x.val}
                      </p>
                      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${x.check?.ok ? "bg-emerald-500" : "bg-maroon-500"}`}
                          style={{ width: `${p}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Strip Telemetri 3 Kolom */}
            <dl className="mt-3 grid grid-cols-3 divide-x divide-slate-100 rounded-xl border border-slate-200/75 bg-slate-50 py-2.5 text-center">
              <div className="px-2">
                <dt className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-muted">Durasi</dt>
                <dd className="mt-0.5 font-mono text-[12px] font-bold text-ink tabular-nums">
                  {fmtDuration(attempt.durationSec)}
                </dd>
              </div>
              <div className="px-2">
                <dt className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-muted">Tempo</dt>
                <dd className="mt-0.5 font-mono text-[12px] font-bold text-ink tabular-nums">
                  {avgSec}d/soal
                </dd>
              </div>
              <div className="px-2">
                <dt className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-muted">Tanggal</dt>
                <dd className="mt-0.5 text-[11.5px] font-semibold text-ink">
                  {fmtDateShort(attempt.submittedAt)}
                </dd>
              </div>
            </dl>
          </div>

          {/* Perforasi Tiket */}
          <div className="relative border-t border-dashed border-slate-200">
            <span aria-hidden className="absolute -left-2.5 -top-2.5 size-5 rounded-full border border-slate-200/80 bg-[#FAF9F9]" />
            <span aria-hidden className="absolute -right-2.5 -top-2.5 size-5 rounded-full border border-slate-200/80 bg-[#FAF9F9]" />
          </div>

          {/* Footer & Unduh PNG */}
          <div className="px-4 sm:px-6 py-4">
            <div className="mb-3 flex items-center justify-between text-[11px] text-muted">
              <span className="min-w-0 pr-2 [overflow-wrap:anywhere]">{pkgTitle}</span>
              <span className="shrink-0 font-semibold text-ink">portalcpns.com</span>
            </div>
            <button
              type="button"
              onClick={() => downloadScoreCardPng(attempt, pkgTitle, questions.length)}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-maroon-600 text-[13px] font-semibold text-white transition-colors hover:bg-maroon-700"
            >
              <Download aria-hidden className="size-3.5" />
              <span>Unduh Kartu Skor (PNG)</span>
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
