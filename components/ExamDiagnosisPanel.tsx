"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, Download, Flame, Gauge, Target, XCircle } from "lucide-react";
import { computeSubTopicRadar, computeTimeAccuracyMatrix } from "@/lib/tryout/analytics";
import type { BankQuestion } from "@/lib/tryout/taxonomy";
import type { AttemptRecord } from "@/lib/tryout/runtime";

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

  const isSkb = attempt.examType === "SKB" || (attempt.scoreSkb ?? 0) > 0;
  const maxScore = Math.max(1, totalQuestions * 5);
  const effectiveScore = isSkb ? (attempt.scoreSkb ?? attempt.scoreTotal) : attempt.scoreTotal;
  const accPct = Math.min(100, Math.round((effectiveScore / maxScore) * 100));
  const accent = isSkb || attempt.passedPg ? "#059669" : "#DC2626";

  // Clean pastel editorial backdrop
  const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
  bg.addColorStop(0, "#F7FEE7");
  bg.addColorStop(0.45, "#F0F9FF");
  bg.addColorStop(1, "#EEF2FF");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1350);

  // Subtle pastel radial glow
  const g1 = ctx.createRadialGradient(140, 180, 40, 140, 180, 520);
  g1.addColorStop(0, "rgba(217, 249, 157, 0.7)");
  g1.addColorStop(1, "rgba(217, 249, 157, 0)");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, 1080, 1350);

  const g2 = ctx.createRadialGradient(940, 200, 40, 940, 200, 480);
  g2.addColorStop(0, "rgba(167, 243, 208, 0.7)");
  g2.addColorStop(1, "rgba(167, 243, 208, 0)");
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
  ctx.fillStyle = "#0F172A";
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
  ctx.fillText(isSkb ? "SELESAI SKB" : attempt.passedPg ? "LOLOS PG" : "BELUM LOLOS PG", 822, 150);
  ctx.textAlign = "left";

  // Divider
  ctx.strokeStyle = "#F1F5F9";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(128, 196);
  ctx.lineTo(952, 196);
  ctx.stroke();

  // Participant identity
  ctx.fillStyle = "#0F172A";
  ctx.font = "700 46px system-ui, -apple-system, sans-serif";
  ctx.fillText(attempt.userName.slice(0, 28), 128, 272);
  ctx.fillStyle = "#64748B";
  ctx.font = "500 26px system-ui, -apple-system, sans-serif";
  ctx.fillText((attempt.instansiNama ?? "Target Nasional CASN 2026").slice(0, 46), 128, 316);
  ctx.fillStyle = "#94A3B8";
  ctx.font = "500 22px system-ui, -apple-system, sans-serif";
  ctx.fillText(pkgTitle.slice(0, 56), 128, 354);

  // Hero Score Box
  ctx.fillStyle = "#F8FAFC";
  ctx.beginPath();
  ctx.roundRect(128, 404, 824, 260, 32);
  ctx.fill();

  ctx.fillStyle = "#64748B";
  ctx.font = "700 22px system-ui, -apple-system, sans-serif";
  ctx.fillText(isSkb ? "SKOR SIMULASI SKB CAT" : "SKOR KUMULATIF", 172, 468);
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 132px system-ui, -apple-system, sans-serif";
  const scoreText = String(effectiveScore);
  ctx.fillText(scoreText, 172, 602);
  const scoreWidth = ctx.measureText(scoreText).width;
  ctx.fillStyle = "#94A3B8";
  ctx.font = "600 32px system-ui, -apple-system, sans-serif";
  ctx.fillText(`/ ${maxScore}`, 192 + scoreWidth, 602);

  // Accuracy Ring on right of Score Box
  const cx = 804;
  const cy = 534;
  const r = 82;
  ctx.strokeStyle = "#E2E8F0";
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

  ctx.fillStyle = "#0F172A";
  ctx.font = "800 38px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`${accPct}%`, cx, cy + 8);
  ctx.fillStyle = "#64748B";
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
        { label: "TWK", score: String(attempt.scoreTwk), pg: "PG 65" },
        { label: "TIU", score: String(attempt.scoreTiu), pg: "PG 80" },
        { label: "TKP", score: String(attempt.scoreTkp), pg: "PG 166" },
      ];
  subCards.forEach((c, i) => {
    const x = 128 + i * 284;
    ctx.fillStyle = "#F8FAFC";
    ctx.beginPath();
    ctx.roundRect(x, 704, 256, 210, 26);
    ctx.fill();
    ctx.fillStyle = "#64748B";
    ctx.font = "700 24px system-ui, -apple-system, sans-serif";
    ctx.fillText(c.label, x + 28, 756);
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 62px system-ui, -apple-system, sans-serif";
    ctx.fillText(c.score, x + 28, 842);
    ctx.fillStyle = "#94A3B8";
    ctx.font = "600 20px system-ui, -apple-system, sans-serif";
    ctx.fillText(c.pg, x + 28, 884);
  });

  // Telemetry strip
  ctx.fillStyle = "#F8FAFC";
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
    ctx.fillStyle = "#94A3B8";
    ctx.font = "700 18px system-ui, -apple-system, sans-serif";
    ctx.fillText(st.k, sx, 1002);
    ctx.fillStyle = "#0F172A";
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
  ctx.strokeStyle = "#E2E8F0";
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(128, 1118);
  ctx.lineTo(952, 1118);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.textAlign = "left";
  ctx.fillStyle = "#64748B";
  ctx.font = "600 21px system-ui, -apple-system, sans-serif";
  ctx.fillText("Ukur peluang SKD 2026 & simulasi CAT 110 soal gratis di:", 128, 1178);
  ctx.fillStyle = "#94A3B8";
  ctx.font = "500 18px system-ui, -apple-system, sans-serif";
  ctx.fillText("Simulasi Independen · Acuan PermenPANRB 18/2026", 128, 1212);

  // Branded pill badge on bottom-right
  ctx.fillStyle = "#0F172A";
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
  const isSkb = attempt.examType === "SKB";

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
    { label: "Lambat & Salah", count: matrix.counts.slow_wrong, note: "Prioritas ulang", dot: "bg-[#DC2626]" },
  ];

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.28fr_390px]">
      {/* KOLOM KIRI: Akurasi Sub-Topik + Kecepatan & Ketepatan */}
      <div className="min-w-0 space-y-5">
        {/* 1. Akurasi per Sub-Topik */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
            <div className="flex items-center gap-2">
              <Target aria-hidden className="size-4 text-[#DC2626]" />
              <h2 className="text-[14.5px] font-semibold tracking-[-0.01em] text-ink">
                Akurasi per Sub-Topik
              </h2>
            </div>
            {weakest && (
              <Link
                href={`/latihan?subTopic=${encodeURIComponent(weakest.subTopic)}`}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-red-50 px-3 text-[12px] font-semibold text-[#DC2626] transition-colors hover:bg-red-100"
              >
                <Flame aria-hidden className="size-3.5" />
                <span className="max-w-[160px] truncate">Latih {weakest.subTopic}</span>
                <ArrowRight aria-hidden className="size-3" />
              </Link>
            )}
          </div>

          <ul className="divide-y divide-slate-100">
            {radar.map((s) => (
              <li key={`${s.category}-${s.subTopic}`} className="py-2.5 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-3 text-[12.5px]">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 rounded bg-[#F3F5F9] px-1.5 py-0.5 text-[10.5px] font-bold text-slate-600">
                      {s.category}
                    </span>
                    <span className="truncate font-medium text-ink">{s.subTopic}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 text-[12px] tabular-nums">
                    <span className="text-slate-400">{s.avgTimeSec}d</span>
                    <span
                      className={`w-10 text-right font-bold ${
                        s.accuracyPct < 60
                          ? "text-[#DC2626]"
                          : s.accuracyPct < 80
                            ? "text-amber-600"
                            : "text-emerald-600"
                      }`}
                    >
                      {s.accuracyPct}%
                    </span>
                  </div>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${
                      s.accuracyPct < 60
                        ? "bg-[#DC2626]"
                        : s.accuracyPct < 80
                          ? "bg-amber-400"
                          : "bg-emerald-500"
                    }`}
                    style={{ width: `${Math.max(4, s.accuracyPct)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* 2. Kecepatan & Ketepatan */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 pb-4">
            <div className="flex items-center gap-2">
              <Gauge aria-hidden className="size-4 text-slate-700" />
              <h2 className="text-[14.5px] font-semibold tracking-[-0.01em] text-ink">
                Kecepatan &amp; Ketepatan
              </h2>
            </div>
            <span className="text-[11.5px] text-slate-400">Target ≤ 60d/soal</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {quadrants.map((q) => (
              <div
                key={q.label}
                className="rounded-xl border border-slate-100 bg-[#F8F9FB] px-3.5 py-3"
              >
                <div className="flex items-center gap-1.5">
                  <span aria-hidden className={`size-2 shrink-0 rounded-full ${q.dot}`} />
                  <span className="truncate text-[11px] font-medium text-slate-600">{q.label}</span>
                </div>
                <p className="mt-2 text-[22px] font-bold leading-none text-ink tabular-nums">
                  {q.count}
                </p>
                <p className="mt-1 text-[10.5px] text-slate-400">{q.note}</p>
              </div>
            ))}
          </div>

          {matrix.slowest.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3.5 text-[12px]">
              <span className="inline-flex items-center gap-1 font-semibold text-slate-400">
                <Clock aria-hidden className="size-3.5" /> Terlama:
              </span>
              {matrix.slowest.slice(0, 3).map((m) => (
                <span
                  key={m.questionId}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#F3F5F9] px-2.5 py-1 text-[11.5px] font-medium text-ink tabular-nums"
                >
                  <span>#{m.index} {m.category}</span>
                  <span className="text-slate-300">·</span>
                  <span className="font-mono font-semibold text-[#DC2626]">{m.timeSpentSec}d</span>
                </span>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* KOLOM KANAN: Kartu Skor CAT 2026 Digital Pass (Informatif, Padat, Tanpa Ruang Kosong) */}
      <aside className="lg:sticky lg:top-20">
        <div
          className="overflow-hidden rounded-[26px] border border-slate-200/80 p-3.5 shadow-[0_18px_46px_-28px_rgba(15,23,42,0.22)]"
          style={{
            background:
              "radial-gradient(65% 75% at 8% 12%, rgba(217, 249, 157, 0.78) 0%, transparent 60%), radial-gradient(60% 70% at 95% 15%, rgba(167, 243, 208, 0.78) 0%, transparent 58%), radial-gradient(60% 70% at 85% 95%, rgba(196, 181, 253, 0.62) 0%, transparent 62%), linear-gradient(155deg, #f7fee7 0%, #f0f9ff 52%, #eef2ff 100%)",
          }}
        >
          {/* Kartu Sertifikat Putih Bersih */}
          <div className="rounded-[20px] bg-white/95 p-5 shadow-[0_10px_28px_-18px_rgba(15,23,42,0.18)] ring-1 ring-white backdrop-blur-md">
            {/* Header Brand + ID Verifikasi */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-2">
                <svg aria-hidden viewBox="0 0 18 18" className="size-4 shrink-0">
                  <circle cx="3" cy="3" r="1.7" fill="#0F172A" />
                  <circle cx="9" cy="3" r="1.7" fill="#0F172A" />
                  <circle cx="15" cy="3" r="1.7" fill="#0F172A" />
                  <circle cx="3" cy="9" r="1.7" fill="#0F172A" />
                  <circle cx="9" cy="9" r="1.7" fill="#0F172A" />
                  <circle cx="15" cy="9" r="1.7" fill="#0F172A" />
                  <circle cx="3" cy="15" r="1.7" fill="#0F172A" />
                  <circle cx="9" cy="15" r="1.7" fill="#0F172A" />
                  <circle cx="15" cy="15" r="1.7" fill="#DC2626" />
                </svg>
                <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink">
                  Kartu Skor CAT 2026
                </span>
              </div>
              <span className="font-mono text-[10.5px] font-semibold text-slate-400">
                #{certCode}
              </span>
            </div>

            {/* Identitas Peserta + Status PG */}
            <div className="mt-4 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-[16px] font-bold tracking-[-0.02em] text-ink">
                  {attempt.userName}
                </p>
                <p className="mt-0.5 truncate text-[12px] text-slate-500">
                  {attempt.instansiNama ?? "Target Nasional CASN 2026"}
                </p>
              </div>
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                  attempt.passedPg
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-red-50 text-[#DC2626]"
                }`}
              >
                {attempt.passedPg ? <CheckCircle2 className="size-3" /> : <XCircle className="size-3" />}
                {attempt.passedPg ? "Lolos PG" : "Belum PG"}
              </span>
            </div>

            {/* Skor Utama + Mini Ring Akurasi */}
            <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-[#F8F9FB] px-4 py-3.5 ring-1 ring-slate-100">
              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                  Skor Kumulatif
                </p>
                <div className="mt-1 flex items-baseline gap-1">
                  <span className="text-[38px] font-extrabold leading-none tracking-[-0.04em] text-ink tabular-nums">
                    {attempt.scoreTotal}
                  </span>
                  <span className="text-[13px] font-semibold text-slate-400 tabular-nums">
                    / {maxTotalScore}
                  </span>
                </div>
                <p className="mt-1 text-[11px] font-medium text-slate-500 tabular-nums">
                  {correctCount} dari {questions.length} soal tepat
                </p>
              </div>

              <div className="relative flex size-20 shrink-0 items-center justify-center">
                <svg viewBox="0 0 80 80" className="size-full -rotate-90">
                  <circle cx="40" cy="40" r={ringR} fill="none" stroke="#E2E8F0" strokeWidth="6.5" />
                  <circle
                    cx="40"
                    cy="40"
                    r={ringR}
                    fill="none"
                    stroke={attempt.passedPg ? "#10B981" : "#DC2626"}
                    strokeWidth="6.5"
                    strokeLinecap="round"
                    strokeDasharray={ringC}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[15px] font-bold leading-none text-ink tabular-nums">
                    {accuracyPct}%
                  </span>
                  <span className="mt-0.5 text-[8.5px] font-semibold uppercase tracking-wider text-slate-400">
                    Akurasi
                  </span>
                </div>
              </div>
            </div>

            {/* Rincian Sub-Tes dengan Mini Bar */}
            {!isSkb && (
              <div className="mt-3 grid grid-cols-3 gap-2">
                {[
                  { label: "TWK", val: attempt.scoreTwk, max: twkMax, pg: "PG 65" },
                  { label: "TIU", val: attempt.scoreTiu, max: tiuMax, pg: "PG 80" },
                  { label: "TKP", val: attempt.scoreTkp, max: tkpMax, pg: "PG 166" },
                ].map((x) => {
                  const p = Math.min(100, Math.round((x.val / x.max) * 100));
                  return (
                    <div key={x.label} className="rounded-xl border border-slate-100 bg-[#FAFAFB] px-3 py-2.5">
                      <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                        <span>{x.label}</span>
                        <span>{x.pg}</span>
                      </div>
                      <p className="mt-1 text-[18px] font-bold leading-none text-ink tabular-nums">
                        {x.val}
                      </p>
                      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-200/80">
                        <div
                          className={`h-full rounded-full ${p >= 60 ? "bg-emerald-500" : "bg-[#DC2626]"}`}
                          style={{ width: `${Math.max(6, p)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Strip Telemetri 3 Kolom */}
            <dl className="mt-3 grid grid-cols-3 divide-x divide-slate-100 rounded-xl border border-slate-100 bg-white py-2.5 text-center">
              <div className="px-2">
                <dt className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">Durasi</dt>
                <dd className="mt-0.5 font-mono text-[12px] font-bold text-ink tabular-nums">
                  {fmtDuration(attempt.durationSec)}
                </dd>
              </div>
              <div className="px-2">
                <dt className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">Tempo</dt>
                <dd className="mt-0.5 font-mono text-[12px] font-bold text-ink tabular-nums">
                  {avgSec}d/soal
                </dd>
              </div>
              <div className="px-2">
                <dt className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">Tanggal</dt>
                <dd className="mt-0.5 text-[11.5px] font-bold text-ink">
                  {fmtDateShort(attempt.submittedAt)}
                </dd>
              </div>
            </dl>

            {/* Garis Perforasi Sertifikat */}
            <div className="mt-4 flex items-center justify-between border-t border-dashed border-slate-200 pt-3 text-[10.5px] text-slate-400">
              <span className="truncate pr-2">{pkgTitle}</span>
              <span className="shrink-0 font-semibold text-ink">portalcpns.com</span>
            </div>
          </div>

          {/* Tombol Unduh PNG Terintegrasi */}
          <button
            type="button"
            onClick={() => downloadScoreCardPng(attempt, pkgTitle, questions.length)}
            className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[#0F172A] text-[13px] font-semibold text-white shadow-[0_8px_20px_-10px_rgba(15,23,42,0.5)] transition-colors hover:bg-[#1E293B]"
          >
            <Download aria-hidden className="size-4" />
            <span>Unduh Kartu Skor (PNG)</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
