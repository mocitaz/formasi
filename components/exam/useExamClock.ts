import type { ExamPhase } from "@/components/exam/types";
import type { SafeQuestion } from "@/lib/tryout/taxonomy";
import type { ExamAnswers } from "@/lib/tryout/exam-draft";
import { useState, useRef, useEffect } from "react";

export function useExamClock({
  phase, currentQ, currentIdx, totalDurationSec, startedAtRef, setAnswers,
  handleSubmitRef, submitPending, nextAutoSubmitRef,
}: {
  phase: ExamPhase;
  currentQ: SafeQuestion | undefined;
  currentIdx: number;
  totalDurationSec: number;
  startedAtRef: React.RefObject<number>;
  setAnswers: React.Dispatch<React.SetStateAction<ExamAnswers>>;
  handleSubmitRef: React.RefObject<() => Promise<void>>;
  submitPending: React.RefObject<boolean>;
  nextAutoSubmitRef: React.RefObject<number>;
}) {
  const [remainingSec, setRemainingSec] = useState(totalDurationSec);
  const [questionElapsedSec, setQuestionElapsedSec] = useState(0);
  const currentQRef = useRef(currentQ);
  currentQRef.current = currentQ;

  // Countdown timer & per-question pace tracker (stabil tanpa recreate tiap detik)
  useEffect(() => {
    if (phase !== "exam") return;
    const t = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAtRef.current) / 1000);
      const rem = Math.max(0, totalDurationSec - elapsed);
      setRemainingSec(rem);
      setQuestionElapsedSec((s) => s + 1);
      const activeQ = currentQRef.current;
      if (activeQ && rem > 0 && !submitPending.current) {
        setAnswers((prev) => {
          const cur = prev[activeQ.id] ?? { selected: null, timeSpentSec: 0 };
          return { ...prev, [activeQ.id]: { ...cur, timeSpentSec: cur.timeSpentSec + 1 } };
        });
      }
      if ((rem === 0 || submitPending.current) && Date.now() >= nextAutoSubmitRef.current && (navigator.onLine || !submitPending.current)) void handleSubmitRef.current();
    }, 1000);
    return () => clearInterval(t);
  }, [phase, totalDurationSec, startedAtRef, setAnswers, submitPending, nextAutoSubmitRef, handleSubmitRef]);

  // Reset pace timer saat pindah soal
  useEffect(() => {
    setQuestionElapsedSec(0);
  }, [currentIdx]);

  return { remainingSec, setRemainingSec, questionElapsedSec };
}
