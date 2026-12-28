"use client";

import type { ExamPackage, ExamQuota, QuestionOutline, ActiveExamSession, InstansiChoice, ExamUser, StudyCheckPayload, ExamResult } from "@/components/exam/types";
import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import type { SafeQuestion, JalurKebutuhan } from "@/lib/tryout/taxonomy";
import type { ProOffer } from "@/lib/tryout/offer";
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
  ChevronLeft,
  Flag,
  ChevronRight,
  LayoutGrid,
} from "lucide-react";
import { fmtClock } from "@/components/exam/clock";
import { QuestionContent } from "@/components/QuestionContent";
import { LogoSymbol } from "@/components/Logo";
import { SubmitReview } from "@/components/exam/SubmitReview";
import { AnswerCounts, ExamClock, ExamNavigation, QuestionGrid } from "@/components/exam/ExamNavigation";
import { ViolationNotice } from "@/components/exam/ViolationNotice";
import { ExamLoading } from "@/components/exam/ExamLoading";
import { ExamOptions } from "@/components/exam/ExamOptions";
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
  proOffer = null,
}: {
  pkg: ExamPackage;
  quota: ExamQuota;
  outline: QuestionOutline[];
  activeSession: ActiveExamSession | null;
  instansiOptions: InstansiChoice[];
  defaultUser: ExamUser;
  /** Tawaran untuk akun gratis di layar hasil. */
  proOffer?: ProOffer | null;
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
  const [fontScale, setFontScale] = useState<"sm" | "md" | "lg">("sm");
  const [revealedStudy, setRevealedStudy] = useState<Record<string, StudyCheckPayload>>({});
  const [checkingStudy, setCheckingStudy] = useState(false);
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
    submitting, collecting, submitError, confirmSubmit, setConfirmSubmit, handleSubmit,
    handleSubmitRef, submitPending, nextAutoSubmitRef,
  } = useExamSubmit({ backup, phase, pkg, instansiOptions, storageScope, tabKey: `${draftKey}:pindah-tab`, setResult, setPhase });
  const { copyBlockedNotice, violation, violationCount, shielded, dismissViolation, isFullscreen, toggleFullscreen } = useExamGuards(phase, mode, `${draftKey}:pindah-tab`, submitting);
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
    if (phase !== "exam" || confirmSubmit || violation) return;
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
  }, [phase, confirmSubmit, violation, pickOption, toggleFlag, questions.length]);

  // Soal baru selalu dibaca dari atas, terutama di HP
  useEffect(() => {
    if (phase === "exam") window.scrollTo({ top: 0, behavior: "instant" });
  }, [phase, currentIdx]);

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

  if (phase === "exam" && collecting) {
    return (
      <ExamLoading slug={pkg.slug} isSkb={isSkb} title={pkg.title} heading={remainingSec <= 0 ? "Waktu habis" : "Mengumpulkan jawabanmu"}
        steps={[`Mengirim ${answeredCount} jawaban`, "Menghitung skor", "Menyiapkan hasil"]} note="Jangan tutup halaman ini dulu, ya." />
    );
  }

  /* -------------------- PHASE 2: ACTIVE CAT EXAM ROOM -------------------- */
  if (phase === "exam" && currentQ) {
    const selectedOpt = answers[currentQ.id]?.selected ?? null;
    const crossedOpts = crossed[currentQ.id] ?? [];
    const isFlagged = flagged.has(currentQ.id);
    const studyData = mode === "STUDY" ? revealedStudy[currentQ.id] : undefined;
    const textSizeClass = fontScale === "sm" ? "text-[14px]" : fontScale === "lg" ? "text-[18px]" : "text-[16px]";
    const progressPct = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;
    const unansweredCount = Math.max(0, questions.length - answeredCount);
    const isTimeCritical = remainingSec < 300;
    const fontSizes = (
      <div role="group" aria-label="Ukuran huruf" className="inline-flex items-center rounded-full border border-slate-200 p-0.5">
        {(["sm", "md", "lg"] as const).map((sz) => (
          <button key={sz} type="button" onClick={() => setFontScale(sz)} aria-pressed={fontScale === sz}
            aria-label={`Ukuran huruf ${sz === "sm" ? "kecil" : sz === "md" ? "sedang" : "besar"}`}
            className={`h-7 min-w-8 rounded-full px-2 font-semibold max-lg:h-9 max-lg:min-w-11 ${sz === "sm" ? "text-[11px]" : sz === "md" ? "text-[13px]" : "text-[15px]"} ${fontScale === sz ? "bg-slate-100 text-ink" : "text-slate-400 hover:text-ink"}`}>
            A
          </button>
        ))}
      </div>
    );
    const clock = <ExamClock remainingSec={remainingSec} critical={isTimeCritical} violations={mode === "EXAM" ? violationCount : 0} />;
    const saveOk = !backup.localFailed && ["pending", "saved"].includes(backup.status);

    return (
      <div
        className="flex min-h-dvh select-none flex-col bg-white text-slate-900 print:hidden"
        style={{ WebkitTouchCallout: "none" }}
      >
        {shielded && !violation && <div aria-hidden className="fixed inset-0 z-[60] bg-white" />}
        {violation && <ViolationNotice kind={violation} count={violationCount} onClose={dismissViolation} />}
        {copyBlockedNotice && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-[12.5px] font-medium text-white shadow-lg ring-1 ring-white/15 lg:bottom-6"
          >
            Menyalin soal &amp; klik kanan dinonaktifkan selama ujian berlangsung.
          </div>
        )}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
          <div className="mx-auto grid h-16 max-w-[1200px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_auto]">
            {/* Logo tanpa tautan supaya tidak terklik keluar saat ujian */}
            <div className="flex min-w-0 items-center gap-3">
              <LogoSymbol size={24} title="Portal CPNS" className="shrink-0" />
              <div className="min-w-0">
                <p className="truncate text-[13.5px] leading-snug font-semibold max-lg:hidden">{pkg.title.replace(/\s*\(Gratis\)$/, "")}</p>
                <p className="text-[12px] leading-snug text-slate-500 max-lg:hidden">{mode === "EXAM" ? "Simulasi Ketat" : "Belajar Santai"}</p>
                <p className="text-[13px] text-slate-500 tabular-nums lg:hidden"><span className="font-semibold text-ink">{answeredCount}</span>/{questions.length}<span className="sr-only"> terjawab</span></p>
              </div>
            </div>

            {/* Di desktop waktu ada di kotak kanan */}
            <p role="timer" aria-label={`Sisa waktu ${fmtClock(remainingSec)}`}
              className={`inline-flex h-10 items-center rounded-full px-5 text-[18px] font-semibold tracking-wide text-white tabular-nums sm:text-[20px] lg:hidden ${isTimeCritical ? "bg-red-600" : "bg-maroon-700"}`}>
              {fmtClock(remainingSec)}
            </p>

            <div className="flex min-w-0 items-center justify-end gap-3">
              {mode === "EXAM" && violationCount > 0 && (
                <span title="Pelanggaran tercatat" className="inline-flex items-center gap-1 text-[12px] font-semibold text-maroon-700 tabular-nums lg:hidden">
                  <AlertTriangle aria-hidden className="size-3.5" /> {violationCount}<span className="sr-only"> pelanggaran</span>
                </span>
              )}
              <span role="status" title={backup.message} className="hidden items-center gap-1.5 text-[12px] text-slate-500 md:inline-flex">
                <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${saveOk ? (backup.status === "saved" ? "bg-emerald-500" : "bg-slate-300") : "bg-amber-500"}`} />
                <span className="hidden xl:inline">{saveOk ? (backup.status === "saved" ? "Tersimpan" : "Menyimpan…") : "Belum tersimpan"}</span>
                <span className="sr-only">{backup.message}</span>
              </span>
              <div className="hidden sm:block">{fontSizes}</div>
              <button type="button" onClick={() => void toggleFullscreen()}
                title={isFullscreen ? "Keluar layar penuh" : "Layar penuh"} aria-label={isFullscreen ? "Keluar layar penuh" : "Layar penuh"}
                className="hidden size-8 place-items-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-ink sm:grid">
                {isFullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
              </button>
              <button type="button" onClick={() => setConfirmSubmit(true)}
                className={`inline-flex h-10 items-center text-[13.5px] font-semibold text-maroon-700 lg:hidden ${confirmSubmit ? "invisible" : ""}`}>
                Selesai
              </button>
            </div>
          </div>
          <div aria-hidden className="-mb-px h-0.5 w-full">
            <div className="h-full bg-maroon-600 transition-all duration-300" style={{ width: `${progressPct}%` }} />
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-4 px-4 pt-6 pb-28 sm:px-6 lg:pt-6 lg:pb-0">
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

          {confirmSubmit ? (
            <SubmitReview
              clock={clock}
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
          <div className="grid w-full flex-1 grid-cols-1 items-start gap-x-14 lg:grid-cols-[minmax(0,1fr)_300px]">
            {/* KIRI: soal. Di desktop tinggi minimalnya selayar, supaya tombol pindah soal selalu di tempat yang sama */}
            <section className="flex min-w-0 flex-col lg:min-h-[calc(100dvh-91px)]">
              <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
                <div className="min-w-0">
                  <p className="text-[13px] text-slate-500"><span className="font-semibold text-maroon-700">{currentQ.category}</span> · {currentQ.subTopic}</p>
                  <h1 className="mt-0.5 text-[22px] leading-snug font-semibold tracking-tight tabular-nums">
                    Soal {currentIdx + 1} <span className="text-[14px] font-normal tracking-normal text-slate-500">dari {questions.length}</span>
                  </h1>
                </div>
                {questionElapsedSec >= 90 && dismissedPaceQId !== currentQ.id && (
                  <p className="flex items-center gap-2 text-[12.5px] text-amber-800">
                    Sudah lama di soal ini
                    <button type="button"
                      onClick={() => {
                        if (!isFlagged) toggleFlag();
                        if (currentIdx < questions.length - 1) setCurrentIdx((i) => i + 1);
                      }}
                      className="h-8 rounded-full bg-amber-100 px-3 font-semibold hover:bg-amber-200">
                      Ragu dan lanjut
                    </button>
                    <button type="button" onClick={() => setDismissedPaceQId(currentQ.id)} aria-label="Tutup pengingat waktu" className="grid size-8 place-items-center rounded-full hover:bg-amber-100">
                      <X aria-hidden className="size-3.5" />
                    </button>
                  </p>
                )}
              </div>

              <div className="pt-6 pb-10">
                <QuestionContent locked text={currentQ.stem} imageUrl={currentQ.imageUrl} className={`max-w-[72ch] text-ink ${textSizeClass}`} />
                <ExamOptions question={currentQ} selected={selectedOpt} crossed={crossedOpts} study={studyData} textSize={textSizeClass}
                  onPick={pickOption} onCross={(key) => toggleCross(currentQ.id, key)} />

                {mode === "STUDY" && (studyData ? (
                  <div className="mt-8 border-t border-slate-200 pt-6 text-[14.5px]">
                    <h2 className="text-[14px] font-semibold">Pembahasan</h2>
                    <QuestionContent locked text={studyData.explanation} className="mt-2 max-w-[72ch] text-slate-700" />
                    {studyData.quickTip && (
                      <>
                        <h3 className="mt-5 text-[14px] font-semibold">Trik cepat</h3>
                        <QuestionContent locked text={studyData.quickTip} className="mt-2 max-w-[72ch] text-slate-700" />
                      </>
                    )}
                  </div>
                ) : (
                  <button type="button" disabled={checkingStudy} onClick={() => void revealStudyAnswer(currentQ.id)}
                    className="mt-7 h-11 rounded-full border border-maroon-200 px-5 text-[13.5px] font-semibold text-maroon-700 transition-colors hover:bg-maroon-50 disabled:opacity-50">
                    {checkingStudy ? "Memuat pembahasan…" : "Cek jawaban dan pembahasan"}
                  </button>
                ))}
              </div>

              <div className="sticky bottom-0 z-10 mt-auto hidden grid-cols-3 items-center border-t border-slate-200 bg-white py-4 lg:grid">
                <button type="button" disabled={currentIdx === 0} onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="-ml-3 inline-flex h-11 items-center gap-1.5 justify-self-start rounded-full px-3 text-[13.5px] font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-ink disabled:pointer-events-none disabled:opacity-35">
                  <ChevronLeft aria-hidden className="size-4" /> Sebelumnya
                </button>
                <button type="button" onClick={toggleFlag} aria-pressed={isFlagged}
                  className={`inline-flex h-11 items-center gap-2 justify-self-center rounded-full px-5 text-[13.5px] font-semibold transition-colors ${isFlagged ? "bg-amber-200 text-amber-950" : "text-slate-600 hover:bg-slate-100 hover:text-ink"}`}>
                  <Flag aria-hidden className={`size-4 ${isFlagged ? "fill-amber-950" : ""}`} /> {isFlagged ? "Ditandai ragu" : "Tandai ragu"}
                </button>
                {currentIdx < questions.length - 1 ? (
                  <button type="button" onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                    className="inline-flex h-11 items-center gap-1.5 justify-self-end rounded-full bg-maroon-600 pr-4.5 pl-6 text-[13.5px] font-semibold text-white transition-colors hover:bg-maroon-700">
                    Selanjutnya <ChevronRight aria-hidden className="size-4" />
                  </button>
                ) : (
                  <button type="button" onClick={() => setConfirmSubmit(true)}
                    className="inline-flex h-11 items-center justify-self-end rounded-full bg-maroon-600 px-6 text-[13.5px] font-semibold text-white transition-colors hover:bg-maroon-700">
                    Selesai
                  </button>
                )}
              </div>
            </section>

            {/* KANAN: jumlah jawaban, nomor soal, dan tombol selesai (desktop) */}
            <ExamNavigation
              clock={clock}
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

        {/* Bar tombol di HP dan tablet */}
        {!confirmSubmit && (
          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 lg:hidden">
            <div className="flex items-center gap-2">
              <button type="button" disabled={currentIdx === 0} onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))} aria-label="Soal sebelumnya"
                className="grid size-11 shrink-0 place-items-center rounded-full border border-slate-200 text-ink disabled:opacity-35">
                <ChevronLeft aria-hidden className="size-5" />
              </button>
              <button type="button" onClick={toggleFlag} aria-pressed={isFlagged} aria-label={isFlagged ? "Batalkan tanda ragu" : "Tandai ragu"}
                className={`grid size-11 shrink-0 place-items-center rounded-full border ${isFlagged ? "border-amber-200 bg-amber-200 text-amber-950" : "border-slate-200 text-slate-600"}`}>
                <Flag aria-hidden className={`size-4 ${isFlagged ? "fill-amber-950" : ""}`} />
              </button>
              <button type="button" onClick={() => setMobileNavOpen(true)} aria-label={`Buka daftar nomor, sekarang soal ${currentIdx + 1}`}
                className="grid size-11 shrink-0 place-items-center rounded-full border border-slate-200 text-slate-600">
                <LayoutGrid aria-hidden className="size-4" />
              </button>
              <button type="button"
                onClick={() => (currentIdx < questions.length - 1 ? setCurrentIdx((i) => Math.min(questions.length - 1, i + 1)) : setConfirmSubmit(true))}
                className="inline-flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-maroon-600 px-4 text-[14px] font-semibold text-white">
                {currentIdx < questions.length - 1 ? <>Selanjutnya <ChevronRight aria-hidden className="size-4" /></> : "Selesai"}
              </button>
            </div>
          </div>
        )}

        {/* Drawer Navigasi Nomor Mobile */}
        {mobileNavOpen && (
          <div
            className="fixed inset-0 z-50 flex items-end bg-slate-900/40 lg:hidden"
            onClick={() => setMobileNavOpen(false)}
          >
            <div
              role="dialog" aria-modal="true" aria-label="Daftar nomor soal"
              className="max-h-[85dvh] w-full overflow-y-auto rounded-t-3xl bg-white px-5 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between">
                <p className="text-[15px] font-semibold">Daftar soal</p>
                <button type="button" onClick={() => setMobileNavOpen(false)} aria-label="Tutup daftar soal" className="-mr-2.5 grid size-11 place-items-center rounded-full text-slate-500">
                  <X aria-hidden className="size-5" />
                </button>
              </div>
              <div className="mb-4"><AnswerCounts done={answeredCount} doubt={flagged.size} empty={unansweredCount} /></div>
              <QuestionGrid questions={questions} flagged={flagged} answers={answers} currentIdx={currentIdx}
                onPick={(idx) => {
                  // Ganti tab subtes tidak menutup laci; memilih nomor menutupnya
                  if (questions[idx]?.category === currentQ.category) setMobileNavOpen(false);
                  setCurrentIdx(idx);
                }} />
              <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4 text-[13.5px] text-slate-600 sm:hidden">
                Ukuran huruf {fontSizes}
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
        result={result}
        storageScope={storageScope}
        proOffer={proOffer}
      />
    );
  }

  return null;
}
