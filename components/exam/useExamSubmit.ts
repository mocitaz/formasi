import type { useExamBackup } from "@/components/useExamBackup";
import type { ExamPhase, ExamPackage, InstansiChoice, ExamResult } from "@/components/exam/types";
import { useState, useRef, useCallback, useEffect } from "react";
import { type MistakeItem, saveMistakesToLocal } from "@/components/exam/mistakes";
import { LOADING_MS } from "@/components/exam/ExamLoading";
import { readViolations } from "@/components/exam/useExamGuards";
import type { BankQuestion } from "@/lib/tryout/taxonomy";

export function useExamSubmit({
  backup, phase, pkg, instansiOptions, storageScope, tabKey, setResult, setPhase,
}: {
  tabKey: string;
  backup: ReturnType<typeof useExamBackup>;
  phase: ExamPhase;
  pkg: ExamPackage;
  instansiOptions: InstansiChoice[];
  storageScope: string;
  setResult: (result: ExamResult) => void;
  setPhase: (phase: ExamPhase) => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  /** Layar "Mengumpulkan jawabanmu". Kirim ulang otomatis berjalan di balik ruang ujian tanpa layar ini. */
  const [collecting, setCollecting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  /** Kapan auto-submit (waktu habis) boleh mencoba lagi. Infinity = tunggu aksi peserta. */
  const nextAutoSubmitRef = useRef(0);
  const retryCount = useRef(0);
  const submitPending = useRef(false);
  const { sync, latest, persist: persistDraft, reconcile, finish } = backup;

  const handleSubmit = useCallback(async () => {
    const state = sync.current;
    if (!state || state.done || state.submitting) return;
    if (state.conflicts.length) {
      setConfirmSubmit(false);
      return;
    }
    state.submitting = true;
    submitPending.current = true;
    persistDraft();
    setSubmitting(true);
    const startedAt = Date.now();
    const animated = retryCount.current === 0;
    setCollecting(animated);
    setSubmitError(null);
    setConfirmSubmit(false);
    nextAutoSubmitRef.current = Infinity;
    try {
      // Tunggu pengakuan simpan yang sedang berlangsung agar revisi akhir cocok.
      await state.pending;
      if (state.conflicts.length) {
        nextAutoSubmitRef.current = 0;
        submitPending.current = false;
        return;
      }
      const current = latest.current;
      const inst = instansiOptions.find((i) => i.slug === current.instansiSlug);
      const res = await fetch("/api/tryout/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout?.(25_000),
        body: JSON.stringify({
          packageSlug: pkg.slug,
          sessionId: state.sessionId,
          revision: state.remote.revision,
          instansiSlug: inst?.slug ?? null,
          instansiNama: inst?.nama ?? null,
          jalurKebutuhan: current.jalur,
          answers: current.answers,
          tabSwitches: readViolations(tabKey),
        }),
      });
      if (res.status >= 500 || res.status === 429 || res.status === 408) throw new Error("retry");
      const data = await res.json();
      if (data.conflict) {
        reconcile(data.conflict);
        submitPending.current = state.conflicts.length === 0;
        nextAutoSubmitRef.current = submitPending.current ? Date.now() + 1000 : 0;
        return;
      }
      if (!res.ok) {
        submitPending.current = false;
        setSubmitError(data.error ?? "Gagal mengirim jawaban ke server. Silakan coba lagi.");
        return;
      }
      if (!data.attempt || !Array.isArray(data.questions)) throw new Error("retry");
      finish();

      // Simpan otomatis soal yang salah / TKP < 5 ke Buku Salah (terisolasi per akun)
      const autoMistakes: MistakeItem[] = [];
      const mastered: string[] = [];
      for (const q of data.questions as BankQuestion[]) {
        const a = data.attempt.answers[q.id];
        const score = a?.score ?? 0;
        if (score < 5) {
          autoMistakes.push({
            question: q,
            lastSelected: a?.selected ?? null,
            savedAt: new Date().toISOString(),
          });
        } else mastered.push(q.id);
      }
      saveMistakesToLocal(autoMistakes, storageScope, mastered);
      try {
        localStorage.removeItem(tabKey);
      } catch {
        /* abaikan */
      }

      // Nilai sudah aman di server; hasil hanya menunggu animasinya selesai
      const rest = LOADING_MS - (Date.now() - startedAt);
      if (animated && rest > 0) await new Promise((done) => setTimeout(done, rest));
      setResult(data);
      setPhase("result");
    } catch {
      const delay = Math.min(60, 5 * 2 ** Math.min(retryCount.current++, 4));
      nextAutoSubmitRef.current = Date.now() + delay * 1000;
      setSubmitError("Konfirmasi server belum diterima. Jawaban dikunci dan akan dikirim ulang otomatis. Biarkan halaman ini terbuka.");
    } finally {
      state.submitting = false;
      setSubmitting(false);
      setCollecting(false);
    }
  }, [sync, latest, persistDraft, finish, reconcile, instansiOptions, pkg.slug, storageScope, tabKey, setResult, setPhase]);

  const handleSubmitRef = useRef(handleSubmit);
  handleSubmitRef.current = handleSubmit;
  useEffect(() => {
    if (phase !== "exam") return;
    const retry = () => { if (submitPending.current) void handleSubmitRef.current(); };
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [phase]);

  return {
    submitting, collecting, submitError, confirmSubmit, setConfirmSubmit, handleSubmit,
    handleSubmitRef, submitPending, nextAutoSubmitRef,
  };
}
