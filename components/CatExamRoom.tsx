"use client";

import type { ExamPackage, ExamQuota, QuestionOutline, ActiveExamSession, InstansiChoice, ExamUser, StudyCheckPayload, ExamResult } from "@/components/exam/types";
import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import type { SafeQuestion, JalurKebutuhan } from "@/lib/tryout/taxonomy";
import type { ExamAnswers, ExamDraft, DraftState } from "@/lib/tryout/exam-draft";
import { sendInteraction } from "@/lib/analytics/browser";
import { useExamBackup } from "@/components/useExamBackup";
import { useExamSubmit } from "@/components/exam/useExamSubmit";
import { useExamGuards } from "@/components/exam/useExamGuards";
import { useExamClock } from "@/components/exam/useExamClock";
import { ExamLobby } from "@/components/exam/ExamLobby";
import {
  Minimize2,
  Maximize2,
  Clock,
  AlertTriangle,
  X,
  Strikethrough,
  Sparkles,
  ChevronLeft,
  Flag,
  ChevronRight,
  LayoutGrid,
} from "lucide-react";
import { fmtClock } from "@/components/exam/clock";
import { QuestionContent } from "@/components/QuestionContent";
import { ExamNavigation } from "@/components/exam/ExamNavigation";
import { ExamFooter } from "@/components/exam/ExamFooter";
import { ExamResults } from "@/components/exam/ExamResults";

export type { QuestionOutline, ActiveExamSession } from "@/components/exam/types";
export type { MistakeItem } from "@/components/exam/mistakes";

export function CatExamRoom({
  pkg,
  quota,
  outline,
  activeSession,
  instansiOptions,
  defaultUser,
}: {
  pkg: ExamPackage;
  quota: ExamQuota;
  outline: QuestionOutline[];
  activeSession: ActiveExamSession | null;
  instansiOptions: InstansiChoice[];
  defaultUser: ExamUser;
}) {
  const storageScope = (defaultUser?.email ?? "guest").toLowerCase();
  const draftKey = `formasi_cat_draft_${pkg.slug}:${storageScope}`;
  const isSkb = pkg.examType === "SKB";

  const [phase, setPhase] = useState<"lobby" | "exam" | "result">("lobby");
  const [mode, setMode] = useState<"EXAM" | "STUDY">(activeSession?.mode ?? "EXAM");
  const [questions, setQuestions] = useState<SafeQuestion[]>([]);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [jalur, setJalur] = useState<JalurKebutuhan>(defaultUser?.jalur ?? "UMUM");
  const [userName] = useState(defaultUser?.name ?? "");
  const [instansiSlug, setInstansiSlug] = useState(defaultUser?.instansiSlug ?? "");
  const [netraExtra, setNetraExtra] = useState(false);


  // Exam state
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<ExamAnswers>({});
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [crossed, setCrossed] = useState<Record<string, string[]>>({});
  const [totalDurationSec, setTotalDurationSec] = useState(pkg.durationMinutes * 60);
  const [fontScale, setFontScale] = useState<"sm" | "md" | "lg">("md");
  const [revealedStudy, setRevealedStudy] = useState<Record<string, StudyCheckPayload>>({});
  const [checkingStudy, setCheckingStudy] = useState(false);
  const [dismissedTabWarnAt, setDismissedTabWarnAt] = useState(0);
  const [dismissedPaceQId, setDismissedPaceQId] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const allowLeaveRef = useRef(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Result state
  const [result, setResult] = useState<ExamResult | null>(null);
  useEffect(() => {
    if (phase === "result" && result?.attempt.id && pkg.isFree) {
      sendInteraction("score_report_viewed", result.attempt.id);
    }
  }, [phase, result?.attempt.id, pkg.isFree]);
  const startedAtRef = useRef<number>(Date.now());
  const currentQ = questions[currentIdx];

  const backup = useExamBackup(draftKey, phase === "exam", {
    answers, flagged: [...flagged], crossed, currentIdx, jalur, instansiSlug,
  }, (restored: ExamDraft) => {
    setAnswers(restored.answers);
    setFlagged(new Set(restored.flagged));
    setCrossed(restored.crossed);
    setCurrentIdx(restored.currentIdx);
    setJalur(restored.jalur);
    setInstansiSlug(restored.instansiSlug);
  });
  const { sync, persist: persistDraft } = backup;

  useEffect(() => {
    if (phase !== "exam") return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      persistDraft();
      if (allowLeaveRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    const onPopState = () => {
      if (allowLeaveRef.current) return;
      window.history.pushState({ catExamGuard: true }, "", window.location.href);
      setConfirmLeave(true);
    };
    window.history.pushState({ catExamGuard: true }, "", window.location.href);
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("popstate", onPopState);
    };
  }, [phase, persistDraft]);

  const {
    submitting, submitError, confirmSubmit, setConfirmSubmit, handleSubmit,
    handleSubmitRef, submitPending, nextAutoSubmitRef,
  } = useExamSubmit({ backup, phase, pkg, instansiOptions, storageScope, setResult, setPhase });
  const { copyBlockedNotice, tabSwitchCount, isFullscreen, toggleFullscreen } = useExamGuards(phase, mode);
  const { remainingSec, setRemainingSec, questionElapsedSec } = useExamClock({
    phase, currentQ, currentIdx, totalDurationSec, startedAtRef, setAnswers,
    handleSubmitRef, submitPending, nextAutoSubmitRef,
  });

  const pickOption = useCallback(
    (optKey: "A" | "B" | "C" | "D" | "E") => {
      if (!currentQ || submitPending.current) return;
      if (Date.now() - startedAtRef.current >= totalDurationSec * 1000) return; // waktu habis: jawaban terkunci
      setAnswers((prev) => {
        const cur = prev[currentQ.id] ?? { selected: null, timeSpentSec: 0 };
        return { ...prev, [currentQ.id]: { ...cur, selected: optKey } };
      });
    },
    [currentQ, totalDurationSec, submitPending],
  );

  const toggleFlag = useCallback(() => {
    if (!currentQ) return;
    setFlagged((prev) => {
      const next = new Set(prev);
      if (next.has(currentQ.id)) next.delete(currentQ.id);
      else next.add(currentQ.id);
      return next;
    });
  }, [currentQ]);

  const toggleCross = (qId: string, optKey: string) => {
    setCrossed((prev) => {
      const cur = prev[qId] ?? [];
      const next = cur.includes(optKey) ? cur.filter((k) => k !== optKey) : [...cur, optKey];
      return { ...prev, [qId]: next };
    });
  };

  // Keyboard shortcuts: A-E, ArrowLeft/Right, R
  useEffect(() => {
    if (phase !== "exam") return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const k = e.key.toUpperCase();
      if (["A", "B", "C", "D", "E"].includes(k)) {
        e.preventDefault();
        pickOption(k as "A" | "B" | "C" | "D" | "E");
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setCurrentIdx((i) => Math.min(questions.length - 1, i + 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setCurrentIdx((i) => Math.max(0, i - 1));
      } else if (k === "R") {
        e.preventDefault();
        toggleFlag();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pickOption, toggleFlag, questions.length]);

  /** Mulai ujian baru atau lanjutkan sesi berjalan. Server menentukan mode, soal, dan sisa waktu. */
  const beginExam = async () => {
    if (starting) return;
    setStarting(true);
    setStartError(null);
    try {
      const res = await fetch("/api/tryout/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageSlug: pkg.slug, mode, extendedTime: netraExtra }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        session?: DraftState & { id: string; mode: "EXAM" | "STUDY"; durationSec: number; elapsedSec: number };
        questions?: SafeQuestion[];
      };
      if (!res.ok || !data.session || !data.questions?.length) {
        setStartError(data.error ?? "Gagal memulai ujian. Silakan coba lagi.");
        return;
      }
      const { session, questions: loaded } = data;
      startedAtRef.current = Date.now() - session.elapsedSec * 1000;
      nextAutoSubmitRef.current = 0;
      setQuestions(loaded);
      setMode(session.mode);
      setTotalDurationSec(session.durationSec);
      setRemainingSec(Math.max(0, session.durationSec - session.elapsedSec));
      backup.begin(session, loaded.map(q => q.id), startedAtRef.current);
      setRevealedStudy({});
      setPhase("exam");
    } catch {
      setStartError("Koneksi terputus. Periksa internet lalu coba lagi.");
    } finally {
      setStarting(false);
    }
  };

  const revealStudyAnswer = async (questionId: string) => {
    if (checkingStudy || revealedStudy[questionId]) return;
    setCheckingStudy(true);
    try {
      const res = await fetch("/api/tryout/check-study", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageSlug: pkg.slug, questionId }),
      });
      if (res.ok) {
        const d = (await res.json()) as StudyCheckPayload;
        setRevealedStudy((prev) => ({ ...prev, [questionId]: d }));
      }
    } finally {
      setCheckingStudy(false);
    }
  };

  const answeredCount = useMemo(
    () => questions.filter((q) => Boolean(answers[q.id]?.selected)).length,
    [questions, answers],
  );

  /* -------------------- PHASE 1: LOBBY (STANDALONE BRIEFING & KONFIRMASI) -------------------- */
  if (phase === "lobby") {
    return (
      <ExamLobby
        pkg={pkg}
        quota={quota}
        defaultUser={defaultUser}
        isSkb={isSkb}
        copyBlockedNotice={copyBlockedNotice}
        outline={outline}
        activeSession={activeSession}
        instansiOptions={instansiOptions}
        mode={mode}
        setMode={setMode}
        jalur={jalur}
        setJalur={setJalur}
        netraExtra={netraExtra}
        setNetraExtra={setNetraExtra}
        userName={userName}
        instansiSlug={instansiSlug}
        setInstansiSlug={setInstansiSlug}
        starting={starting}
        startError={startError}
        beginExam={beginExam}
      />
    );
  }

  /* -------------------- PHASE 2: ACTIVE CAT EXAM ROOM -------------------- */
  if (phase === "exam" && currentQ) {
    const selectedOpt = answers[currentQ.id]?.selected ?? null;
    const crossedOpts = crossed[currentQ.id] ?? [];
    const isFlagged = flagged.has(currentQ.id);
    const studyData = mode === "STUDY" ? revealedStudy[currentQ.id] : undefined;
    const isStudyRevealed = Boolean(studyData);
    const textSizeClass = fontScale === "sm" ? "text-[14px]" : fontScale === "lg" ? "text-[17px]" : "text-[15.5px]";
    const progressPct = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;
    const unansweredCount = Math.max(0, questions.length - answeredCount);
    const isTimeCritical = remainingSec < 120;
    const isTimeWarning = remainingSec >= 120 && remainingSec < 300;

    return (
      <div
        className="flex min-h-dvh select-none flex-col bg-[#F3F5F9] text-slate-900 print:hidden"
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
        {/* Topbar Ujian Minimalis — Hanya Identitas + Ukuran Teks & Layar Penuh (Desktop) */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex h-12 max-w-[1300px] items-center justify-between gap-2 px-3 sm:h-14 sm:gap-3 sm:px-6">
            {/* Kiri: Identitas Ujian */}
            <div className="flex min-w-0 items-center gap-2.5">
              <svg aria-hidden viewBox="0 0 18 18" className="hidden size-4 shrink-0 sm:block">
                <circle cx="3" cy="3" r="1.7" fill="#0F172A" />
                <circle cx="9" cy="3" r="1.7" fill="#0F172A" />
                <circle cx="15" cy="3" r="1.7" fill="#0F172A" />
                <circle cx="3" cy="9" r="1.7" fill="#0F172A" />
                <circle cx="9" cy="9" r="1.7" fill="#0F172A" />
                <circle cx="15" cy="9" r="1.7" fill="#0F172A" />
                <circle cx="3" cy="15" r="1.7" fill="#0F172A" />
                <circle cx="9" cy="15" r="1.7" fill="#0F172A" />
                <circle cx="15" cy="15" r="1.7" fill="#a6333c" />
              </svg>
              <span
                className={`shrink-0 font-mono text-[11px] font-bold uppercase tracking-[0.1em] ${
                  mode === "EXAM" ? "text-maroon-600" : "text-emerald-600"
                }`}
              >
                {mode === "EXAM" ? "Simulasi CAT" : "Mode Belajar"}
              </span>
              <span aria-hidden className="hidden text-slate-300 md:inline">/</span>
              <span className="hidden truncate text-[13.5px] font-semibold text-ink md:inline">
                {pkg.title}
              </span>
            </div>

            {/* Kanan: Hanya Ukuran Teks & Layar Penuh di Desktop (Timer & Selesai pindah ke Sidebar Navigasi) */}
            <div className="flex shrink-0 items-center gap-2">
              <div className="hidden items-center rounded-lg border border-slate-200/80 bg-slate-50 p-0.5 sm:inline-flex">
                {(["sm", "md", "lg"] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setFontScale(sz)}
                    className={`h-7 rounded-md px-2 text-[11.5px] font-semibold transition-colors ${
                      fontScale === sz ? "bg-white text-ink shadow-2xs" : "text-slate-500 hover:text-ink"
                    }`}
                  >
                    {sz === "sm" ? "A-" : sz === "md" ? "A" : "A+"}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                title={isFullscreen ? "Keluar layar penuh" : "Mode layar penuh"}
                aria-label={isFullscreen ? "Keluar layar penuh" : "Mode layar penuh"}
                className="hidden h-8 items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white px-2.5 text-[12px] font-medium text-slate-600 transition-colors hover:border-slate-300 hover:text-ink sm:inline-flex"
              >
                {isFullscreen ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
                <span className="hidden lg:inline">{isFullscreen ? "Keluar" : "Layar Penuh"}</span>
              </button>

              {/* Timer & Selesai ringkas khusus layar mobile (< lg) karena sidebar tersembunyi */}
              <div
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 font-mono text-[12.5px] font-bold tabular-nums lg:hidden ${
                  isTimeCritical
                    ? "border-maroon-200 bg-maroon-50 text-maroon-600"
                    : isTimeWarning
                      ? "border-amber-200 bg-amber-50 text-amber-800"
                      : "border-slate-200/90 bg-slate-50 text-ink"
                }`}
              >
                <Clock aria-hidden className="size-3.5" />
                {fmtClock(remainingSec)}
              </div>
              <button
                type="button"
                onClick={() => setConfirmSubmit(true)}
                className="inline-flex h-8 items-center rounded-lg bg-maroon-600 px-3 text-[12px] font-semibold text-white transition-colors hover:bg-maroon-700 lg:hidden"
              >
                Selesai
              </button>
            </div>
          </div>
          {/* Progress Bar Tipis di Bawah Topbar */}
          <div className="h-[2.5px] w-full bg-slate-100">
            <div
              className="h-full bg-maroon-600 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </header>

        <div className="mx-auto w-full max-w-[1300px] flex-1 space-y-4 px-3.5 pb-24 pt-3.5 sm:px-6 sm:pt-5 lg:pb-8 lg:pt-6">
          <p role="status" className={backup.localFailed || !["pending", "saved"].includes(backup.status)
            ? "rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-950" : "text-xs text-slate-600"}>
            {backup.message}
          </p>
          {backup.conflicts.length > 0 && (
            <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
              <p className="font-semibold">Jawaban berbeda di perangkat lain. Pilih sebelum melanjutkan sinkronisasi dan pengumpulan.</p>
              {backup.conflicts.map(id => (
                <p key={id}>Soal {questions.findIndex(q => q.id === id) + 1} · Perangkat ini {answers[id]?.selected} · Server {sync.current?.remote.draft?.answers[id]?.selected}</p>
              ))}
              <div className="mt-2 flex flex-wrap gap-3">
                <button type="button" className="rounded-full border border-amber-400 px-3 py-2" onClick={() => backup.resolve(false)}>Pakai jawaban perangkat ini</button>
                <button type="button" className="rounded-full bg-slate-900 px-3 py-2 text-white" onClick={() => backup.resolve(true)}>Pakai jawaban server</button>
              </div>
            </div>
          )}
          {submitting && <p role="status" className="text-sm text-slate-700">Mengirim jawaban. Tunggu konfirmasi server sebelum menutup halaman.</p>}
          {/* Error Submit Banner + Retry */}
          {submitError && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-maroon-200 bg-maroon-50 px-4 py-2.5 text-[13px] text-maroon-700">
              <span>{submitError}</span>
              <button
                type="button"
                onClick={() => void handleSubmit()}
                className="rounded-lg bg-maroon-600 px-3 py-1 text-[12px] font-semibold text-white hover:bg-maroon-700"
              >
                Coba Kirim Lagi
              </button>
            </div>
          )}

          {/* Peringatan Pindah Tab — Kuning Amber Standar Ujian dengan Tanda Seru */}
          {mode === "EXAM" && tabSwitchCount > dismissedTabWarnAt && (
            <div
              role="status"
              className="flex items-center justify-between gap-3 rounded-xl border border-amber-300/90 bg-amber-50 px-4 py-2.5 text-[12.5px] text-amber-950"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-lg bg-amber-200/75 text-amber-800">
                  <AlertTriangle aria-hidden className="size-3.5" />
                </span>
                <p className="min-w-0 truncate">
                  <strong className="font-semibold">Peringatan: Pindah tab terdeteksi ({tabSwitchCount}×)</strong>
                  <span className="mx-1.5 text-amber-400">·</span>
                  <span className="text-amber-900">Tetap fokus di layar ujian CAT.</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDismissedTabWarnAt(tabSwitchCount)}
                aria-label="Tutup peringatan"
                title="Tutup peringatan"
                className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-amber-700/70 transition-colors hover:bg-amber-100 hover:text-amber-950"
              >
                <X aria-hidden className="size-3.5" />
              </button>
            </div>
          )}

          {/* Workspace Utama 2 Kolom */}
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_320px]">
            {/* KIRI: Lembar Soal Utama */}
            <section className="overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-[0_8px_28px_-20px_rgba(15,23,42,0.12)]">
              {/* Header Soal — Bersih Text-Only Tanpa Tumpukan Badge */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-[#FAFAFB]/75 px-5 py-3.5 sm:px-7">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[14.5px] font-bold text-ink tabular-nums">
                    Soal {currentIdx + 1}
                    <span className="font-normal text-slate-400"> / {questions.length}</span>
                  </span>
                  <span aria-hidden className="text-slate-300">·</span>
                  <span className="font-mono text-[11.5px] font-bold uppercase tracking-[0.08em] text-maroon-600">
                    {currentQ.category}
                  </span>
                  <span aria-hidden className="text-slate-300">·</span>
                  <span className="text-[12.5px] font-medium text-muted">
                    {currentQ.subTopic}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {questionElapsedSec >= 90 && dismissedPaceQId !== currentQ.id ? (
                    <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/80 bg-amber-50 py-1 pl-2.5 pr-1.5 text-[11.5px] font-medium text-amber-950">
                      <AlertTriangle aria-hidden className="size-3.5 text-amber-600" />
                      <span className="font-mono font-semibold tabular-nums">{fmtClock(questionElapsedSec)}</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (!isFlagged) toggleFlag();
                          if (currentIdx < questions.length - 1) setCurrentIdx((i) => i + 1);
                        }}
                        className="rounded-full bg-amber-200/80 px-2 py-0.5 text-[11px] font-semibold text-amber-950 transition-colors hover:bg-amber-300/80"
                      >
                        Ragu &amp; Lanjut
                      </button>
                      <button
                        type="button"
                        onClick={() => setDismissedPaceQId(currentQ.id)}
                        aria-label="Tutup pengingat waktu"
                        className="inline-flex size-5 items-center justify-center rounded-full text-amber-700 hover:bg-amber-200/60"
                      >
                        <X aria-hidden className="size-3" />
                      </button>
                    </div>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 font-mono text-[12px] text-slate-400 tabular-nums">
                      <Clock aria-hidden className="size-3.5" />
                      {fmtClock(questionElapsedSec)}
                    </span>
                  )}
                </div>
              </div>

              {/* Isi Soal & Pilihan Jawaban */}
              <div className="px-5 py-6 sm:px-7 sm:py-7">
                <div className={`leading-relaxed text-ink ${textSizeClass}`}>
                  <QuestionContent text={currentQ.stem} imageUrl={currentQ.imageUrl} />
                </div>

                <ul
                  className={
                    currentQ.options.some((o) => Boolean(o.imageUrl))
                      ? "mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5"
                      : "mt-6 space-y-2.5"
                  }
                >
                  {currentQ.options.map((opt) => {
                    const picked = selectedOpt === opt.key;
                    const isCrossed = crossedOpts.includes(opt.key);
                    const studyOpt = isStudyRevealed ? studyData?.options.find((o) => o.key === opt.key) : null;
                    const isImgGrid = currentQ.options.some((o) => Boolean(o.imageUrl));
                    if (isImgGrid) {
                      return (
                        <li key={opt.key} className="group relative">
                          <div
                            className={`flex h-full flex-col rounded-2xl border p-2.5 transition-all ${
                              picked
                                ? "border-maroon-600 bg-maroon-50/55 ring-2 ring-maroon-600/20"
                                : "border-slate-200/85 bg-white hover:border-slate-300 hover:bg-[#FAFAFB]"
                            }`}
                          >
                            <div className="mb-2 flex items-center justify-between">
                              <span
                                className={`inline-flex size-6 items-center justify-center rounded-lg text-[12px] font-bold transition-colors ${
                                  picked
                                    ? "bg-maroon-600 text-white"
                                    : "bg-[#F3F5F9] text-ink group-hover:bg-slate-200/80"
                                }`}
                              >
                                {opt.key}
                              </span>
                              <button
                                type="button"
                                onClick={() => toggleCross(currentQ.id, opt.key)}
                                title={isCrossed ? "Batalkan coretan opsi" : "Coret opsi (eliminasi)"}
                                aria-label={`Coret opsi ${opt.key}`}
                                className={`inline-flex size-6 items-center justify-center rounded-md transition-all ${
                                  isCrossed
                                    ? "bg-slate-800 text-white"
                                    : "text-slate-300 hover:bg-slate-100 hover:text-slate-700"
                                }`}
                              >
                                <Strikethrough className="size-3" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => pickOption(opt.key)}
                              onContextMenu={(e) => {
                                e.preventDefault();
                                toggleCross(currentQ.id, opt.key);
                              }}
                              className={`flex flex-1 flex-col items-center justify-center text-center ${
                                isCrossed ? "opacity-35 grayscale" : ""
                              }`}
                            >
                              <QuestionContent text={opt.text} imageUrl={opt.imageUrl} compact className="w-full" />
                              {studyOpt && (
                                <p className="mt-1.5 text-[11px] font-semibold text-emerald-700">
                                  Poin {studyOpt.score}
                                </p>
                              )}
                            </button>
                          </div>
                        </li>
                      );
                    }
                    return (
                      <li key={opt.key} className="group relative">
                        <div
                          className={`flex items-center rounded-xl border transition-all ${
                            picked
                              ? "border-maroon-600 bg-maroon-50/55 ring-1 ring-maroon-600/20"
                              : "border-slate-200/85 bg-white hover:border-slate-300 hover:bg-[#FAFAFB]"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => pickOption(opt.key)}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              toggleCross(currentQ.id, opt.key);
                            }}
                            className={`flex min-w-0 flex-1 items-start gap-3.5 px-4 py-3.5 text-left ${textSizeClass} ${
                              isCrossed ? "opacity-45 line-through" : ""
                            }`}
                          >
                            <span
                              className={`mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-[12.5px] font-bold transition-colors ${
                                picked
                                  ? "bg-maroon-600 text-white"
                                  : "bg-[#F3F5F9] text-ink group-hover:bg-slate-200/80"
                              }`}
                            >
                              {opt.key}
                            </span>
                            <div className="min-w-0 flex-1 pt-0.5">
                              <QuestionContent text={opt.text} imageUrl={opt.imageUrl} compact />
                              {studyOpt && (
                                <p className="mt-1.5 text-[12px] font-semibold text-emerald-700">
                                  Poin {studyOpt.score} {studyOpt.rationale ? `— ${studyOpt.rationale}` : ""}
                                </p>
                              )}
                            </div>
                          </button>

                          {/* Tombol coret eliminasi rapi di dalam sisi kanan opsi */}
                          <button
                            type="button"
                            onClick={() => toggleCross(currentQ.id, opt.key)}
                            title={isCrossed ? "Batalkan coretan opsi" : "Coret opsi (eliminasi)"}
                            aria-label={`Coret opsi ${opt.key}`}
                            className={`mr-2.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg transition-all ${
                              isCrossed
                                ? "bg-slate-800 text-white"
                                : "text-slate-300 opacity-70 hover:bg-slate-100 hover:text-slate-700 group-hover:opacity-100"
                            }`}
                          >
                            <Strikethrough className="size-3.5" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {mode === "STUDY" && (
                  <div className="mt-5">
                    {!studyData ? (
                      <button
                        type="button"
                        disabled={checkingStudy}
                        onClick={() => void revealStudyAnswer(currentQ.id)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-50 px-3.5 text-[12.5px] font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 disabled:opacity-50"
                      >
                        <Sparkles aria-hidden className="size-3.5" /> {checkingStudy ? "Memuat pembahasan…" : "Cek Jawaban & Pembahasan"}
                      </button>
                    ) : (
                      <div className="rounded-xl border border-slate-200/80 bg-[#F8F9FB] p-4 text-[13px]">
                        <p className="font-semibold text-ink">Pembahasan</p>
                        <QuestionContent text={studyData.explanation} className="mt-1.5 text-ink/90" />
                        {studyData.quickTip && (
                          <div className="mt-2.5 rounded-lg bg-amber-50 px-3 py-2 text-[12.5px] text-amber-950">
                            <strong>Trik Cepat:</strong> <QuestionContent text={studyData.quickTip} className="inline" />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Footer Navigasi Soal Docked: Sebelumnya · Ragu-ragu · Selanjutnya */}
              <div className="flex items-center justify-between gap-2.5 border-t border-slate-100 bg-[#FAFAFB]/80 px-4 py-3 sm:gap-3 sm:px-7 sm:py-3.5">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-4 text-[13px] font-semibold text-ink transition-colors hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft aria-hidden className="size-4" />
                  <span className="hidden sm:inline">Sebelumnya</span>
                </button>

                <button
                  type="button"
                  onClick={toggleFlag}
                  className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-[12.5px] font-semibold transition-colors ${
                    isFlagged
                      ? "border-amber-300 bg-amber-50 text-amber-900"
                      : "border-slate-200/90 bg-white text-slate-600 hover:border-amber-300 hover:text-amber-800"
                  }`}
                >
                  <Flag aria-hidden className={`size-3.5 ${isFlagged ? "fill-amber-400 text-amber-600" : ""}`} />
                  <span>{isFlagged ? "Ditandai Ragu" : "Tandai Ragu"}</span>
                </button>

                {currentIdx < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-maroon-600 px-5 text-[13px] font-semibold text-white transition-colors hover:bg-maroon-700"
                  >
                    <span>Selanjutnya</span>
                    <ChevronRight aria-hidden className="size-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmSubmit(true)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-maroon-600 px-5 text-[13px] font-semibold text-white transition-colors hover:bg-maroon-700"
                  >
                    <span>Selesai &amp; Kumpulkan</span>
                  </button>
                )}
              </div>
            </section>

            {/* KANAN: Panel Konsol Ujian — Jam Digital + Navigasi Soal + Tombol Selesai (Desktop) */}
            <ExamNavigation
              isTimeCritical={isTimeCritical}
              isTimeWarning={isTimeWarning}
              remainingSec={remainingSec}
              progressPct={progressPct}
              answeredCount={answeredCount}
              unansweredCount={unansweredCount}
              questions={questions}
              flagged={flagged}
              answers={answers}
              currentIdx={currentIdx}
              setCurrentIdx={setCurrentIdx}
              setConfirmSubmit={setConfirmSubmit}
            />
          </div>
        </div>

        {/* Sticky Action Bar Navigasi Soal khusus Mobile (< lg, desktop 100% tetap sidebar) */}
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-2 border-t border-slate-200/90 bg-white/95 px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgba(15,23,42,0.12)] backdrop-blur-md lg:hidden">
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            aria-label="Soal sebelumnya"
            className="inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-[12.5px] font-semibold text-ink transition-colors hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft aria-hidden className="size-4" />
            <span className="hidden xs:inline">Prev</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-3 text-[12.5px] font-semibold text-white shadow-sm"
          >
            <LayoutGrid aria-hidden className="size-3.5 text-maroon-400" />
            <span className="truncate">Nomor ({answeredCount}/{questions.length})</span>
          </button>
          {currentIdx < questions.length - 1 ? (
            <button
              type="button"
              onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
              className="inline-flex h-10 items-center justify-center gap-1 rounded-xl bg-maroon-600 px-3.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-maroon-700"
            >
              <span>Lanjut</span>
              <ChevronRight aria-hidden className="size-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmSubmit(true)}
              className="inline-flex h-10 items-center justify-center gap-1 rounded-xl bg-maroon-600 px-3.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-maroon-700"
            >
              <span>Selesai</span>
            </button>
          )}
        </div>

        {/* Drawer Navigasi Nomor Mobile */}
        {mobileNavOpen && (
          <div
            className="fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-xs lg:hidden"
            onClick={() => setMobileNavOpen(false)}
          >
            <div
              className="max-h-[80vh] w-full overflow-y-auto rounded-t-[28px] bg-white px-5 pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3">
                <p className="text-[14px] font-semibold text-ink">
                  Navigasi Nomor ({answeredCount}/{questions.length} terjawab)
                </p>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Tutup navigasi"
                  className="rounded-lg p-1.5 text-muted hover:bg-[#F5F5F7] hover:text-ink"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="-mx-1.5 mt-2 grid grid-cols-6 gap-2 p-1.5">
                {questions.map((q, idx) => {
                  const isAns = Boolean(answers[q.id]?.selected);
                  const isFlg = flagged.has(q.id);
                  const isCur = idx === currentIdx;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setCurrentIdx(idx);
                        setMobileNavOpen(false);
                      }}
                      className={`h-10 rounded-xl text-[13px] font-bold tabular-nums ${
                        isFlg
                          ? "bg-amber-400 text-amber-950"
                          : isAns
                            ? "bg-emerald-500 text-white"
                            : "bg-[#F5F5F7] text-ink"
                      } ${isCur ? "ring-2 ring-maroon-600 ring-offset-2" : ""}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Modal Konfirmasi Keluar Saat Kepencet Back */}
        {confirmLeave && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-[24px] border border-slate-200/80 bg-white p-6 shadow-2xl">
              <div className="flex items-start gap-3.5">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <AlertTriangle aria-hidden className="size-5" />
                </span>
                <div>
                  <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-ink">
                    Yakin ingin keluar dari ujian?
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                    Waktu ujian tetap berjalan di server meski halaman ditutup. Terjawab {answeredCount}/{questions.length}. {backup.message}
                  </p>
                </div>
              </div>
              <div className="mt-6 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    allowLeaveRef.current = true;
                    window.location.href = "/tryout";
                  }}
                  className="inline-flex h-10 items-center rounded-full border border-slate-200 bg-white px-4 text-[13px] font-semibold text-ink transition-colors hover:bg-slate-50"
                >
                  Keluar ke Daftar Tryout
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmLeave(false)}
                  className="inline-flex h-10 items-center rounded-full bg-maroon-600 px-5 text-[13px] font-semibold text-white transition-colors hover:bg-maroon-700"
                >
                  Tetap di Ruang Ujian
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Konfirmasi Submit */}
        {confirmSubmit && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-[28px] bg-white p-6 shadow-2xl">
              <h3 className="text-[18px] font-semibold text-ink">Kumpulkan Jawaban Sekarang?</h3>
              <p className="mt-2 text-[13.5px] text-muted">
                Kamu telah menjawab <strong className="text-ink">{answeredCount}</strong> dari{" "}
                <strong className="text-ink">{questions.length}</strong> soal
                {flagged.size > 0 ? ` (${flagged.size} ditandai ragu-ragu)` : ""}. Nilai akan langsung dihitung di server sesuai aturan BKN 2026.
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmSubmit(false)}
                  className="h-10 rounded-xl bg-[#F5F5F7] px-4 text-[13px] font-semibold text-ink"
                >
                  Cek Lagi
                </button>
                <button
                  type="button"
                  disabled={submitting || backup.conflicts.length > 0}
                  onClick={() => void handleSubmit()}
                  className="h-10 rounded-xl bg-maroon-600 px-5 text-[13px] font-semibold text-white hover:bg-maroon-700 disabled:opacity-50"
                >
                  {submitting ? "Menghitung Skor…" : "Ya, Kumpulkan"}
                </button>
              </div>
            </div>
          </div>
        )}
        <ExamFooter compact />
      </div>
    );
  }

  /* -------------------- PHASE 3: HASIL, PEMBAHASAN & RANKING BKN -------------------- */
  if (phase === "result" && result) {
    return (
      <ExamResults
        pkg={pkg}
        defaultUser={defaultUser}
        isSkb={isSkb}
        copyBlockedNotice={copyBlockedNotice}
        result={result}
        storageScope={storageScope}
      />
    );
  }

  return null;
}
