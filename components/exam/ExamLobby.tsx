import Link from "next/link";
import { useState } from "react";
import { StartExamDialog } from "@/components/exam/StartExamDialog";
import type { ExamPackage, ExamQuota, ExamUser, QuestionOutline, ActiveExamSession, InstansiChoice, ExamMode } from "@/components/exam/types";
import { type JalurKebutuhan, extendedDurationMinutes } from "@/lib/tryout/taxonomy";
import { JALUR_META } from "@/components/exam/rules";
import { ArrowLeft, RotateCcw, Play, Clock, CheckCircle2, AlertTriangle, Keyboard, ChevronDown } from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import { fmtClock } from "@/components/exam/clock";
import { ExamFooter } from "@/components/exam/ExamFooter";

type Props = {
  pkg: ExamPackage;
  quota: ExamQuota;
  defaultUser: ExamUser;
  isSkb: boolean;
  copyBlockedNotice: boolean;
  outline: QuestionOutline[];
  activeSession: ActiveExamSession | null;
  instansiOptions: InstansiChoice[];
  mode: ExamMode;
  setMode: (mode: ExamMode) => void;
  jalur: JalurKebutuhan;
  setJalur: (jalur: JalurKebutuhan) => void;
  netraExtra: boolean;
  setNetraExtra: (value: boolean) => void;
  userName: string;
  instansiSlug: string;
  setInstansiSlug: (slug: string) => void;
  starting: boolean;
  startError: string | null;
  beginExam: () => Promise<void>;
};

export function ExamLobby({
  pkg, quota, defaultUser, isSkb, copyBlockedNotice, outline,
  activeSession, instansiOptions, mode, setMode, jalur,
  setJalur, netraExtra, setNetraExtra, userName, instansiSlug,
  setInstansiSlug, starting, startError, beginExam,
}: Props) {
  const effectiveDuration = !isSkb && netraExtra ? extendedDurationMinutes(pkg.durationMinutes) : pkg.durationMinutes;
  const timeIsUp = activeSession !== null && activeSession.remainingSec <= 0;
  const startLabel = timeIsUp ? "Kumpulkan Jawaban" : activeSession ? "Lanjutkan Ujian" : "Mulai Simulasi CAT Sekarang";
  const [confirming, setConfirming] = useState(false);
  // Sesi yang sudah berjalan langsung dilanjutkan; ujian baru dikonfirmasi dulu karena kesempatannya hanya satu
  const requestStart = () => {
    if (activeSession) void beginExam();
    else setConfirming(true);
  };
  const maxScore = outline.length * 5;
  const avgSecPerQ = outline.length > 0 ? Math.round((effectiveDuration * 60) / outline.length) : 0;
  const jalurMeta = JALUR_META[jalur];

  const twkCount = outline.filter((q) => q.category === "TWK").length;
  const tiuCount = outline.filter((q) => q.category === "TIU").length;
  const tkpCount = outline.filter((q) => q.category === "TKP").length;
  const totalQ = Math.max(1, outline.length);

  const skbTopicMap = new Map<string, number>();
  if (isSkb) {
    for (const q of outline) {
      const key = q.subTopic || q.category || "Umum";
      skbTopicMap.set(key, (skbTopicMap.get(key) ?? 0) + 1);
    }
  }
  const skbTopics = [...skbTopicMap.entries()].sort((a, b) => b[1] - a[1]);

  const subTestCards = [
    {
      code: "TWK",
      name: "Tes Wawasan Kebangsaan",
      count: twkCount,
      pct: Math.round((twkCount / totalQ) * 100),
      rule: "Benar +5 · Salah 0",
      pg: jalurMeta.twk,
      barColor: "bg-slate-800",
      badgeClass: "bg-slate-100 text-slate-800",
    },
    {
      code: "TIU",
      name: "Tes Intelegensia Umum",
      count: tiuCount,
      pct: Math.round((tiuCount / totalQ) * 100),
      rule: "Benar +5 · Salah 0",
      pg: jalurMeta.tiu,
      barColor: "bg-maroon-600",
      badgeClass: "bg-maroon-50 text-maroon-600",
    },
    {
      code: "TKP",
      name: "Tes Karakteristik Pribadi",
      count: tkpCount,
      pct: Math.round((tkpCount / totalQ) * 100),
      rule: "Skala 5 → 1 · Kosong 0",
      pg: jalurMeta.tkp,
      barColor: "bg-slate-400",
      badgeClass: "bg-slate-100 text-slate-700",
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

      {/* 1. TOPBAR RESMI + STEPPER 3 TAHAP UJIAN */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            href="/tryout"
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12.5px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-ink"
          >
            <ArrowLeft aria-hidden className="size-3.5" />
            <span>Daftar Tryout</span>
          </Link>

          {/* Stepper Tahap Ujian — Memberi Suasana Ruang Ujian Resmi */}
          <ol aria-label="Tahapan ujian" className="hidden items-center gap-3 text-[12px] md:flex">
            <li className="flex items-center gap-2 font-semibold text-ink">
              <span className="inline-flex size-5 items-center justify-center rounded-full bg-maroon-600 font-mono text-[10px] font-bold text-white">
                1
              </span>
              <span>Konfirmasi Ujian</span>
            </li>
            <span aria-hidden className="h-px w-6 bg-slate-200" />
            <li className="flex items-center gap-2 text-slate-400">
              <span className="inline-flex size-5 items-center justify-center rounded-full border border-slate-200 font-mono text-[10px] font-semibold">
                2
              </span>
              <span>Ruang CAT</span>
            </li>
            <span aria-hidden className="h-px w-6 bg-slate-200" />
            <li className="flex items-center gap-2 text-slate-400">
              <span className="inline-flex size-5 items-center justify-center rounded-full border border-slate-200 font-mono text-[10px] font-semibold">
                3
              </span>
              <span>Rapor &amp; Pembahasan</span>
            </li>
          </ol>

          <div className="flex shrink-0 items-center gap-2.5">
            <Link
              href="/dashboard"
              className="hidden rounded-full px-3 py-1.5 text-[12px] font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-ink sm:inline-flex"
            >
              Dashboard
            </Link>
            <div className="flex items-center gap-2 rounded-full border border-slate-200/80 bg-slate-50 py-1 pl-1.5 pr-3">
              <UserAvatar name={defaultUser?.name || userName || "Peserta"} avatarUrl={defaultUser?.avatarUrl} size="xs" tone="dark" />
              <span className="max-w-[130px] truncate text-[12px] font-semibold text-ink">
                {defaultUser?.name || userName || "Peserta"}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* 2. FULL-WIDTH EXAM DOSSIER HEADER + DIGITAL EXAM CLOCK PREVIEW */}
      <section className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto max-w-[1200px] px-4 py-7 sm:px-6 sm:py-9">
          {/* Banner Lanjutkan Sesi jika ada draft tersimpan */}
          {activeSession && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-5 py-3.5 text-[13.5px] text-amber-950">
              <div className="flex items-center gap-3">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                  <RotateCcw aria-hidden className="size-4" />
                </span>
                <div>
                  <p className="font-semibold text-amber-950">{timeIsUp ? "Waktu ujian sudah habis" : "Sesi ujian masih berlangsung"}</p>
                  <p className="text-[12.5px] text-amber-800">
                    {activeSession.answeredCount} dari {outline.length} jawaban tersimpan di server. Draf perangkat diperiksa saat melanjutkan.{" "}
                    {timeIsUp
                      ? "Kumpulkan sekarang agar skor dan pembahasan tersimpan."
                      : `Sisa waktu server: ${fmtClock(activeSession.remainingSec)}.`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void beginExam()}
                disabled={starting}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-amber-900 px-5 text-[13px] font-semibold text-white transition-colors hover:bg-amber-800 disabled:opacity-60"
              >
                <Play aria-hidden className="size-3.5 fill-current" />
                {startLabel}
              </button>
            </div>
          )}

          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            {/* Kiri: Ikon 3D, Kode Ujian, Judul Besar & Deskripsi 1 Baris */}
            <div className="flex items-start gap-4 sm:gap-5">
              <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50 p-1.5 sm:size-16">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={
                    isSkb
                      ? "/tryout/icon-skb.webp"
                      : pkg.isScheduled
                        ? "/tryout/icon-nasional.webp"
                        : pkg.isFree
                          ? "/tryout/icon-starter.webp"
                          : "/tryout/icon-hots.webp"
                  }
                  alt=""
                  width={52}
                  height={52}
                  className="size-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.12em]">
                  <span className="text-maroon-600">
                    {isSkb ? "CAT BKN · SKB 2026" : "CAT BKN · SKD 2026"}
                  </span>
                  <span aria-hidden className="text-slate-300">/</span>
                  <span className={pkg.isFree ? "text-emerald-600" : "text-slate-500"}>
                    {pkg.isFree ? "Gratis" : pkg.isScheduled ? "Nasional" : "Premium"}
                  </span>
                  <span aria-hidden className="text-slate-300">/</span>
                  <span className="text-muted">PermenPANRB 18/2026</span>
                </div>
                <h1 className="mt-1.5 text-[26px] font-semibold leading-[1.14] tracking-[-0.035em] text-ink sm:text-[34px]">
                  {pkg.title}
                </h1>
                <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-muted sm:text-[14.5px]">
                  {pkg.description}
                </p>
              </div>
            </div>

            {/* Kanan: Digital Exam Clock Preview (Suasana Ujian Resmi!) */}
            <div className="flex shrink-0 items-center gap-6 border-t border-slate-100 pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                  Waktu Ujian
                </p>
                <p className="mt-0.5 font-mono text-[34px] font-bold leading-none tracking-[-0.04em] text-ink tabular-nums sm:text-[42px]">
                  {String(effectiveDuration).padStart(2, "0")}:00
                </p>
                <p className="mt-1.5 font-mono text-[11px] text-muted tabular-nums">
                  {outline.length} soal · maks {maxScore} · ~{avgSecPerQ} dtk/soal
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. WORKSPACE 2 KOLOM BERSIH: KIRI BRIEFING TUNGGAL, KANAN KARTU PESERTA (ADMISSION TICKET) */}
      <div className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-[1fr_400px]">
          {/* KOLOM KIRI: SATU LEMBAR BRIEFING UJIAN TERPADU (Hairline Divided — Tanpa Tumpukan Kotak) */}
          <div className="divide-y divide-slate-200/80 rounded-[24px] border border-slate-200/85 bg-white shadow-[0_14px_36px_-28px_rgba(15,23,42,0.12)]">
            {/* Bagian A: Komposisi & Ambang Batas */}
            <section className="p-6 sm:p-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-[15.5px] font-semibold tracking-[-0.02em] text-ink">
                  {isSkb ? "Cakupan Rumpun & Topik SKB" : "Komposisi Soal & Passing Grade"}
                </h2>
                {!isSkb && (
                  <span className="font-mono text-[11.5px] font-semibold text-maroon-600 tabular-nums">
                    PG Aktif: {jalurMeta.shortPg}
                  </span>
                )}
              </div>

              {!isSkb ? (
                <>
                  <div className="mt-4 flex h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    {subTestCards.map((st) =>
                      st.count > 0 ? (
                        <div
                          key={st.code}
                          style={{ width: `${(st.count / totalQ) * 100}%` }}
                          className={`${st.barColor} transition-all`}
                          title={`${st.code}: ${st.count} soal (${st.pct}%)`}
                        />
                      ) : null,
                    )}
                  </div>

                  <div className="mt-5 grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                    {subTestCards.map((st, idx) => (
                      <div
                        key={st.code}
                        className={`py-3 sm:py-0 ${idx === 0 ? "sm:pr-5" : idx === 1 ? "sm:px-5" : "sm:pl-5"}`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span
                            className={`font-mono text-[12px] font-bold uppercase tracking-[0.1em] ${
                              st.code === "TKP" ? "text-maroon-600" : "text-ink"
                            }`}
                          >
                            {st.code}
                          </span>
                          <span className="font-mono text-[12px] font-semibold text-ink tabular-nums">
                            {st.count} soal
                          </span>
                        </div>
                        <p className="mt-1 text-[13px] font-medium text-ink">{st.name}</p>
                        <div className="mt-2 flex items-center justify-between text-[11.5px] text-muted">
                          <span>{st.rule}</span>
                          <span className="font-mono font-semibold text-ink">{st.pg}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <p className="mt-4 text-[12px] text-muted">
                    Jalur aktif: <strong className="font-semibold text-ink">{jalurMeta.label}</strong> — {jalurMeta.note}
                  </p>
                </>
              ) : (
                <div className="mt-4 flex flex-wrap gap-2">
                  {skbTopics.map(([topic, count]) => (
                    <span
                      key={topic}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-[12.5px] font-medium text-ink"
                    >
                      <span>{topic}</span>
                      <span className="font-mono text-[11.5px] font-bold text-maroon-600 tabular-nums">
                        {count}
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </section>

            {/* Bagian B: Pilih Mode Ujian */}
            <section className="p-6 sm:p-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-[15.5px] font-semibold tracking-[-0.02em] text-ink">
                  Mode Pelaksanaan
                </h2>
                <span className="text-[12px] text-muted">1× kesempatan pengerjaan</span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={activeSession !== null}
                  onClick={() => setMode("EXAM")}
                  className={`group rounded-2xl border p-4 text-left transition-all ${
                    mode === "EXAM"
                      ? "border-maroon-600 bg-maroon-50/30 ring-2 ring-maroon-600/12"
                      : "border-slate-200/85 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14px] font-semibold text-ink">Simulasi Ketat</span>
                    <span
                      className={`inline-flex size-4 items-center justify-center rounded-full border ${
                        mode === "EXAM" ? "border-maroon-600 bg-maroon-600" : "border-slate-300 bg-white"
                      }`}
                    >
                      {mode === "EXAM" && <span className="size-1.5 rounded-full bg-white" />}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
                    Seperti hari-H tanpa bocoran kunci. Pembahasan lengkap terbuka begitu ujian selesai.
                  </p>
                </button>

                <button
                  type="button"
                  disabled={activeSession !== null}
                  onClick={() => setMode("STUDY")}
                  className={`group rounded-2xl border p-4 text-left transition-all ${
                    mode === "STUDY"
                      ? "border-emerald-600 bg-emerald-50/30 ring-2 ring-emerald-600/12"
                      : "border-slate-200/85 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14px] font-semibold text-ink">Belajar Santai</span>
                    <span
                      className={`inline-flex size-4 items-center justify-center rounded-full border ${
                        mode === "STUDY" ? "border-emerald-600 bg-emerald-600" : "border-slate-300 bg-white"
                      }`}
                    >
                      {mode === "STUDY" && <span className="size-1.5 rounded-full bg-white" />}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
                    Tersedia tombol <strong className="font-semibold text-ink">Cek Jawaban</strong> dan pembahasan TKP 5→1 langsung per soal.
                  </p>
                </button>
              </div>
            </section>

            {/* Bagian C: Tata Tertib & Pintasan (Ringkas Tanpa Kotak Abu Berlapis) */}
            <section className="p-6 sm:p-7">
              <h2 className="text-[15.5px] font-semibold tracking-[-0.02em] text-ink">
                Tata Tertib &amp; Pintasan Keyboard
              </h2>
              <ul className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 text-[12.5px] leading-relaxed text-muted sm:grid-cols-2">
                <li className="flex items-start gap-2.5">
                  <Clock aria-hidden className="mt-0.5 size-4 shrink-0 text-maroon-600" />
                  <span>Timer berjalan otomatis dan mengumpulkan jawaban saat waktu habis.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  <span>Jawaban disimpan di perangkat dan disinkronkan ke server saat terhubung.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-600" />
                  <span>Pindah tab pada Mode Simulasi Ketat dicatat sebagai peringatan ujian.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Keyboard aria-hidden className="mt-0.5 size-4 shrink-0 text-ink/70" />
                  <span>
                    <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink">A–E</kbd> pilih ·{" "}
                    <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink">←/→</kbd> pindah ·{" "}
                    <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink">R</kbd> ragu.
                  </span>
                </li>
              </ul>
            </section>
          </div>

          {/* KOLOM KANAN: KARTU PESERTA UJIAN (BERSIH & MINIMALIS) */}
          <aside className="lg:sticky lg:top-20">
            <div className="overflow-hidden rounded-[24px] border border-slate-200/90 bg-white shadow-[0_22px_50px_-30px_rgba(15,23,42,0.16)]">
              {/* Identitas Peserta */}
              <div className="px-6 py-5">
                <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">
                  Identitas Peserta
                </p>
                <div className="mt-3 flex items-center gap-3.5">
                  <UserAvatar
                    name={defaultUser?.name || userName || "Peserta"}
                    avatarUrl={defaultUser?.avatarUrl}
                    size="md"
                    tone="dark"
                    className="size-11"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14.5px] font-semibold text-ink">
                      {defaultUser?.name || userName || "Peserta"}
                    </p>
                    <p className="truncate text-[12px] text-muted">{defaultUser?.email ?? ""}</p>
                  </div>
                </div>
              </div>

              {/* Garis Perforasi Tiket (Dashed Divider) */}
              <div className="relative border-t border-dashed border-slate-200">
                <span aria-hidden className="absolute -left-2.5 -top-2.5 size-5 rounded-full border border-slate-200/80 bg-[#F7F9FC]" />
                <span aria-hidden className="absolute -right-2.5 -top-2.5 size-5 rounded-full border border-slate-200/80 bg-[#F7F9FC]" />
              </div>

              {/* Pengaturan Ujian + Tombol Mulai */}
              <div className="px-6 py-5">
                <div className="space-y-3.5">
                  {isSkb ? (
                    <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-[12.5px]">
                      <span className="text-muted">Skema</span>
                      <span className="font-semibold text-ink">SKB CAT · Bobot 60%</span>
                    </div>
                  ) : (
                    <div>
                      <label htmlFor="cat-jalur" className="mb-1.5 block font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted">
                        Jalur Kebutuhan
                      </label>
                      <div className="relative">
                        <select
                          id="cat-jalur"
                          value={jalur}
                          onChange={(e) => setJalur(e.target.value as JalurKebutuhan)}
                          className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 pl-3.5 pr-9 text-[13px] font-medium text-ink transition-colors focus:border-ink/40 focus:bg-white focus:outline-none"
                        >
                          <option value="UMUM">Umum (65 · 80 · 166)</option>
                          <option value="CUMLAUDE">Cumlaude (Total 311 · TIU 85)</option>
                          <option value="DIASPORA">Diaspora (Total 311 · TIU 85)</option>
                          <option value="DISABILITAS">Disabilitas (Total 286 · TIU 60)</option>
                          <option value="PAPUA">Putra/Putri Papua (Total 286 · TIU 60)</option>
                        </select>
                        <ChevronDown
                          aria-hidden
                          className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="cat-instansi" className="mb-1.5 block font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted">
                      Instansi Target
                    </label>
                    <div className="relative">
                      <select
                        id="cat-instansi"
                        value={instansiSlug}
                        onChange={(e) => setInstansiSlug(e.target.value)}
                        className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 pl-3.5 pr-9 text-[13px] font-medium text-ink transition-colors focus:border-ink/40 focus:bg-white focus:outline-none"
                      >
                        <option value="">Umum / Nasional</option>
                        {instansiOptions.map((i) => (
                          <option key={i.slug} value={i.slug}>
                            {i.singkatan} — {i.nama}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        aria-hidden
                        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                      />
                    </div>
                  </div>

                  {!isSkb && !activeSession && (
                    <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-[12px] leading-snug text-muted">
                      <input
                        type="checkbox"
                        checked={netraExtra}
                        onChange={(e) => setNetraExtra(e.target.checked)}
                        className="mt-0.5 size-4 shrink-0 accent-maroon-600"
                      />
                      <span>
                        Aksesibilitas disabilitas netra (<strong className="font-semibold text-ink">{extendedDurationMinutes(pkg.durationMinutes)} mnt</strong>)
                      </span>
                    </label>
                  )}
                </div>

                {/* Ringkasan 1 Baris */}
                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-[12px]">
                  <span className="text-muted">Mode aktif</span>
                  <span className={`font-semibold ${mode === "EXAM" ? "text-maroon-600" : "text-emerald-600"}`}>
                    {mode === "EXAM" ? "Simulasi Ketat" : "Belajar Santai"}
                  </span>
                </div>

                {quota && !activeSession && (
                  <div className="mt-2 flex items-center justify-between text-[12px]">
                    <span className="text-muted">Jatah premium</span>
                    <span className="font-semibold text-ink tabular-nums">Sisa {quota.left} dari {quota.total} {quota.type}</span>
                  </div>
                )}

                {/* Tombol Mulai Utama (desktop); di HP dan tablet tombolnya menempel di bawah layar */}
                <button
                  type="button"
                  onClick={requestStart}
                  disabled={starting}
                  className="mt-4 hidden h-12 w-full items-center justify-center gap-2 rounded-full bg-maroon-600 px-6 text-[14px] lg:inline-flex font-semibold text-white shadow-[0_14px_28px_-12px_rgba(166,51,60,0.65)] transition-all hover:bg-maroon-700 active:scale-[0.99] disabled:opacity-60"
                >
                  <Play aria-hidden className="size-4 fill-current" />
                  <span>{starting ? "Menyiapkan soal…" : startLabel}</span>
                </button>
                <p className="mt-2.5 text-center text-[11.5px] text-muted">
                  {activeSession ? "Waktu mengikuti jam mulai di server." : "Ada konfirmasi dulu sebelum waktu berjalan."}
                </p>
                {startError && (
                  <p role="alert" className="mt-2.5 rounded-xl border border-maroon-200 bg-maroon-50 px-3 py-2 text-center text-[12.5px] text-maroon-700">
                    {startError}
                  </p>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
      <ExamFooter compactPadding />

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/95 px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden">
        <div className="mx-auto max-w-[560px]">
          {startError && !confirming && (
            <p role="alert" className="mb-2 text-center text-[12.5px] text-maroon-700">{startError}</p>
          )}
          <p className="mb-2 text-center text-[11.5px] text-muted tabular-nums">
            {activeSession
              ? `${activeSession.answeredCount} dari ${outline.length} soal terjawab`
              : `1 kesempatan · ${effectiveDuration} menit${quota ? ` · Sisa ${quota.left} dari ${quota.total} ${quota.type}` : ""}`}
          </p>
          <button
            type="button"
            onClick={requestStart}
            disabled={starting}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-maroon-600 px-6 text-[14px] font-semibold text-white transition-colors hover:bg-maroon-700 disabled:opacity-60"
          >
            <Play aria-hidden className="size-4 fill-current" />
            <span>{starting ? "Menyiapkan soal…" : startLabel}</span>
          </button>
        </div>
      </div>

      {confirming && (
        <StartExamDialog
          title={pkg.title}
          questionCount={outline.length}
          minutes={effectiveDuration}
          mode={mode}
          quota={quota}
          starting={starting}
          error={startError}
          onCancel={() => setConfirming(false)}
          onConfirm={() => void beginExam()}
        />
      )}
    </div>
  );
}
