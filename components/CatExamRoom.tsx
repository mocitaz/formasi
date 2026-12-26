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
  AlertTriangle,
  X,
  Strikethrough,
  Sparkles,
  ChevronLeft,
  Flag,
  ChevronRight,
  LayoutGrid,
  Clock,
} from "lucide-react";
import { fmtClock } from "@/components/exam/clock";
import { QuestionContent } from "@/components/QuestionContent";
import { Logo, LogoSymbol } from "@/components/Logo";
import { SubmitReview } from "@/components/exam/SubmitReview";
import { ExamNavigation, QuestionGrid } from "@/components/exam/ExamNavigation";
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
  } = useExamSubmit({ backup, phase, pkg, instansiOptions, storageScope, tabKey: `${draftKey}:pindah-tab`, setResult, setPhase });
  const { copyBlockedNotice, tabSwitchCount, isFullscreen, toggleFullscreen } = useExamGuards(phase, mode, `${draftKey}:pindah-tab`);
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

  useEffect(() => {
    if (tabSwitchCount <= dismissedTabWarnAt) return;
    let timer = 0;
    const arm = () => {
      if (!document.hidden) timer = window.setTimeout(() => setDismissedTabWarnAt(tabSwitchCount), 6000);
    };
    arm();
    document.addEventListener("visibilitychange", arm);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", arm);
    };
  }, [tabSwitchCount, dismissedTabWarnAt]);

  // Keyboard shortcuts: A-E, ArrowLeft/Right, R
  useEffect(() => {
    if (phase !== "exam" || confirmSubmit) return;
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
  }, [phase, confirmSubmit, pickOption, toggleFlag, questions.length]);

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
    const isTimeCritical = remainingSec < 300;
    const saveOk = !backup.localFailed && ["pending", "saved"].includes(backup.status);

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
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white">
          <div className="mx-auto grid h-16 max-w-[1300px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-3 sm:px-6">
            {/* Logo tanpa tautan supaya tidak terklik keluar saat ujian */}
            <div className="flex min-w-0 items-center gap-3">
              <Logo size="md" className="max-md:hidden" />
              <LogoSymbol size={22} title="Portal CPNS" className="shrink-0 md:hidden" />
              <span aria-hidden className="hidden h-8 w-px bg-slate-200 md:block" />
              <div className="min-w-0">
                <p className={`text-[11.5px] leading-tight font-bold max-sm:hidden ${mode === "EXAM" ? "text-maroon-600" : "text-emerald-600"}`}>
                  {mode === "EXAM" ? "Simulasi CAT" : "Mode Belajar"}
                </p>
                <p className="hidden truncate text-[12.5px] font-medium text-slate-600 xl:block">{pkg.title}</p>
                <p className="text-[11.5px] font-semibold text-slate-500 tabular-nums xl:hidden">{answeredCount}/{questions.length}</p>
              </div>
            </div>

            <div className={`inline-flex h-11 items-center gap-2 rounded-full pr-4 pl-1.5 text-white sm:gap-2.5 sm:pr-5 ${isTimeCritical ? "bg-red-600" : "bg-maroon-800"}`}>
              <span className="grid size-8 place-items-center rounded-full bg-white/15"><Clock aria-hidden className="size-4" /></span>
              <span className="sr-only">Sisa waktu</span>
              <p role="timer" className="text-lg leading-none font-bold tracking-wide tabular-nums sm:text-[22px]">{fmtClock(remainingSec)}</p>
            </div>

            <div className="flex min-w-0 items-center justify-end gap-2">
              {mode === "EXAM" && tabSwitchCount > 0 && (
                <span title="Pindah tab tercatat" className="hidden sm:inline-flex h-8 items-center gap-1 rounded-full bg-amber-50 px-2 text-[11.5px] font-semibold text-amber-800 tabular-nums">
                  <AlertTriangle aria-hidden className="size-3.5" /> {tabSwitchCount}<span className="sr-only"> kali pindah tab</span>
                </span>
              )}
              <span role="status" title={backup.message} className="hidden items-center gap-1.5 text-[11.5px] font-medium text-slate-500 md:inline-flex">
                <span aria-hidden className={`size-2 shrink-0 rounded-full ${saveOk ? (backup.status === "saved" ? "bg-emerald-500" : "bg-slate-300") : "bg-amber-500"}`} />
                <span className="hidden xl:inline">{saveOk ? (backup.status === "saved" ? "Tersimpan" : "Menyimpan…") : "Belum tersimpan"}</span>
                <span className="sr-only">{backup.message}</span>
              </span>
              <div className="hidden items-center rounded-lg bg-slate-100 p-0.5 sm:inline-flex">
                {(["sm", "md", "lg"] as const).map((sz) => (
                  <button key={sz} type="button" onClick={() => setFontScale(sz)} aria-pressed={fontScale === sz}
                    aria-label={`Ukuran huruf ${sz === "sm" ? "kecil" : sz === "md" ? "sedang" : "besar"}`}
                    className={`h-7 rounded-md px-2 text-[11.5px] font-semibold ${fontScale === sz ? "bg-white text-ink shadow-sm" : "text-slate-500 hover:text-ink"}`}>
                    {sz === "sm" ? "A-" : sz === "md" ? "A" : "A+"}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => void toggleFullscreen()}
                title={isFullscreen ? "Keluar layar penuh" : "Mode layar penuh"} aria-label={isFullscreen ? "Keluar layar penuh" : "Mode layar penuh"}
                className="hidden size-8 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:text-ink sm:grid">
                {isFullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
              </button>
              <button type="button" onClick={() => setConfirmSubmit(true)}
                className={`inline-flex h-8 items-center rounded-full border border-slate-300 px-3 text-[12px] font-semibold text-slate-700 lg:hidden ${confirmSubmit ? "invisible" : ""}`}>
                Selesai
              </button>
            </div>
          </div>
          <div aria-hidden className="h-1 w-full bg-slate-100">
            <div className="h-full bg-maroon-600 transition-all duration-300" style={{ width: `${progressPct}%` }} />
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-[1300px] flex-1 flex-col gap-3 px-3 pt-4 pb-24 sm:px-6 lg:pt-11 lg:pb-8">
          {!saveOk && <p role="status" className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-950">{backup.message}</p>}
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

          {mode === "EXAM" && tabSwitchCount > dismissedTabWarnAt && (
            <div role="alert" className="fixed top-20 left-1/2 z-40 flex w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center gap-2 rounded-full bg-amber-100 py-1.5 pr-1.5 pl-4 text-[12.5px] font-medium text-amber-950 shadow-lg">
              <AlertTriangle aria-hidden className="size-4 shrink-0 text-amber-700" />
              <span>Pindah tab terdeteksi ({tabSwitchCount}×). Tetap di layar ujian.</span>
              <button type="button" onClick={() => setDismissedTabWarnAt(tabSwitchCount)} aria-label="Tutup peringatan" className="grid size-7 shrink-0 place-items-center rounded-full hover:bg-amber-200">
                <X aria-hidden className="size-3.5" />
              </button>
            </div>
          )}

          {confirmSubmit ? (
            <SubmitReview
              questions={questions}
              answers={answers}
              flagged={flagged}
              submitting={submitting}
              disabled={backup.conflicts.length > 0}
              onBack={() => setConfirmSubmit(false)}
              onJump={(index) => { setCurrentIdx(index); setConfirmSubmit(false); }}
              onConfirm={() => void handleSubmit()}
            />
          ) : (
          /* Workspace Utama 2 Kolom */
          <div className="grid w-full grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            {/* KIRI: Lembar Soal Utama */}
            <section className="min-w-0 rounded-[20px] bg-white shadow-[0_3px_18px_#401a2008]">
              {/* Header Soal — Bersih Text-Only Tanpa Tumpukan Badge */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:px-6">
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
                      <span>Sudah lama di soal ini</span>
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
                  ) : null}
                </div>
              </div>

              {/* Isi Soal & Pilihan Jawaban */}
              <div className="px-4 py-4 sm:px-6 sm:py-5">
                <div className={`leading-relaxed text-ink ${textSizeClass}`}>
                  <QuestionContent locked text={currentQ.stem} imageUrl={currentQ.imageUrl} />
                </div>

                <ul
                  // Opsi gambar dan opsi teks tidak berbagi elemen, supaya lebarnya tidak ikut beranimasi saat pindah soal
                  key={currentQ.options.some((o) => Boolean(o.imageUrl)) ? "gambar" : "teks"}
                  className={
                    currentQ.options.some((o) => Boolean(o.imageUrl))
                      ? "mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5"
                      : "mt-4 space-y-2"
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
                                    : "text-slate-400 hover:bg-slate-100 hover:text-slate-800"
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
                              <QuestionContent locked text={opt.text} imageUrl={opt.imageUrl} compact className="w-full" />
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
                            className={`flex min-w-0 flex-1 items-start gap-3 px-3 py-2.5 text-left ${textSizeClass} ${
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
                              <QuestionContent locked text={opt.text} imageUrl={opt.imageUrl} compact />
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
                                : "text-slate-400 hover:bg-slate-100 hover:text-slate-800"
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
                        <QuestionContent locked text={studyData.explanation} className="mt-1.5 text-ink/90" />
                        {studyData.quickTip && (
                          <div className="mt-2.5 rounded-lg bg-amber-50 px-3 py-2 text-[12.5px] text-amber-950">
                            <strong>Trik Cepat:</strong> <QuestionContent locked text={studyData.quickTip} className="inline" />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Footer Navigasi Soal Docked: Sebelumnya · Ragu-ragu · Selanjutnya */}
              <div className="sticky bottom-0 z-10 hidden items-center justify-between gap-3 rounded-b-[20px] border-t border-slate-100 bg-white px-6 py-3 lg:flex">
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
                      ? "border-amber-400 bg-amber-400 text-amber-950"
                      : "border-slate-200/90 bg-white text-slate-600 hover:border-amber-300 hover:text-amber-800"
                  }`}
                >
                  <Flag aria-hidden className={`size-3.5 ${isFlagged ? "fill-amber-950" : ""}`} />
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
          )}
        </div>

        {/* Sticky Action Bar Navigasi Soal khusus Mobile (< lg, desktop 100% tetap sidebar) */}
        {!confirmSubmit && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-2 border-t border-slate-200/90 bg-white/95 px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgba(15,23,42,0.12)] backdrop-blur-md lg:hidden">
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            aria-label="Soal sebelumnya"
            className="inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-[12.5px] font-semibold text-ink transition-colors hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft aria-hidden className="size-4" />
            <span className="sr-only">Sebelumnya</span>
          </button>
          <button type="button" onClick={toggleFlag} aria-pressed={isFlagged}
            className={`inline-flex h-10 items-center justify-center gap-1 rounded-xl border px-3 text-[12.5px] font-semibold ${isFlagged ? "border-amber-400 bg-amber-400 text-amber-950" : "border-slate-200 bg-white text-slate-700"}`}>
            <Flag aria-hidden className="size-3.5" /> Ragu
          </button>
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="inline-flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-2 text-[12.5px] font-semibold text-ink"
          >
            <LayoutGrid aria-hidden className="size-3.5 shrink-0 text-maroon-600" />
            <span className="truncate tabular-nums">No. {currentIdx + 1}</span>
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
        )}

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
              <QuestionGrid questions={questions} flagged={flagged} answers={answers} currentIdx={currentIdx}
                onPick={(idx) => {
                  // Ganti tab subtes tidak menutup laci; memilih nomor menutupnya
                  if (questions[idx]?.category === currentQ.category) setMobileNavOpen(false);
                  setCurrentIdx(idx);
                }} />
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
