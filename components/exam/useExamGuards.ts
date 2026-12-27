import type { ExamPhase, ExamMode } from "@/components/exam/types";
import { useState, useRef, useEffect, useCallback } from "react";
import { isCopyCombo, watchViolations, type ViolationKind } from "@/components/exam/violations";

/** Jumlah pelanggaran. Kunci dan kolomnya masih bernama "pindah tab" supaya data lama tetap terbaca. */
export function readViolations(storageKey: string): number {
  try {
    return Number(localStorage.getItem(storageKey)) || 0;
  } catch {
    return 0;
  }
}

export function useExamGuards(phase: ExamPhase, mode: ExamMode, storageKey: string, submitting: boolean) {
  const [copyBlockedNotice, setCopyBlockedNotice] = useState(false);
  const copyNoticeTimerRef = useRef<number | null>(null);
  const [violationCount, setViolationCount] = useState(0);
  const [violation, setViolation] = useState<ViolationKind | null>(null);
  const [shielded, setShielded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  // Sinkronisasi status Mode Layar Penuh (Fullscreen)
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      /* abaikan bila browser membatasi fullscreen */
    }
  };

  const report = useCallback((kind: ViolationKind) => {
    // Bertahan walau halaman dimuat ulang; dikirim bersama jawaban
    const next = readViolations(storageKey) + 1;
    try {
      localStorage.setItem(storageKey, String(next));
    } catch {
      /* penyimpanan penuh: hitungan hanya di memori */
    }
    setViolationCount((c) => Math.max(c + 1, next));
    setViolation(kind);
  }, [storageKey]);

  // Pindah tab atau aplikasi dan tangkapan layar hanya dicatat di Simulasi Ketat, sampai jawaban dikirim
  useEffect(() => {
    if (phase !== "exam" || mode !== "EXAM" || submitting) return;
    setViolationCount(readViolations(storageKey));
    const stop = watchViolations(window, document, { report, shield: setShielded });
    return () => {
      stop();
      setViolation(null);
    };
  }, [phase, mode, storageKey, submitting, report]);

  // Proteksi anti-copy, klik kanan, drag, print & shortcut salin soal selama ujian aktif
  useEffect(() => {
    if (phase !== "exam") return;
    const isEditable = (target: EventTarget | null) =>
      target instanceof HTMLElement &&
      (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);

    const refuseCopy = () => {
      if (mode === "EXAM") report("copy");
      else flashCopyNotice();
    };
    const flashCopyNotice = () => {
      setCopyBlockedNotice(true);
      if (copyNoticeTimerRef.current) window.clearTimeout(copyNoticeTimerRef.current);
      copyNoticeTimerRef.current = window.setTimeout(() => setCopyBlockedNotice(false), 2800);
    };

    const blockCopy = (e: Event) => {
      if (isEditable(e.target)) return;
      e.preventDefault();
      // Papan klip ikut dikosongkan, kalau-kalau ada extension yang membatalkan preventDefault
      (e as ClipboardEvent).clipboardData?.setData("text/plain", "");
      refuseCopy();
    };

    // Tekan lama di HP juga memicu ini, jadi cukup diblokir tanpa dihitung. Klik kanan di opsi dipakai untuk mencoret.
    const blockMenu = (e: Event) => {
      if (isEditable(e.target) || e.defaultPrevented) return;
      e.preventDefault();
      flashCopyNotice();
    };

    const blockDragSelect = (e: Event) => {
      if (isEditable(e.target)) return;
      e.preventDefault();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditable(e.target)) return;
      // Ctrl/Cmd+Shift+S adalah tangkapan layar, dicatat oleh watchViolations
      const screenshot = mode === "EXAM" && e.shiftKey && e.code === "KeyS";
      if (screenshot) e.preventDefault();
      else if (isCopyCombo(e)) {
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) refuseCopy();
      }
    };

    // Fase capture di window supaya berjalan sebelum penangan lain di halaman
    window.addEventListener("copy", blockCopy, true);
    window.addEventListener("cut", blockCopy, true);
    document.addEventListener("contextmenu", blockMenu);
    document.addEventListener("dragstart", blockDragSelect);
    document.addEventListener("selectstart", blockDragSelect);
    document.addEventListener("keydown", onKeyDown, true);

    return () => {
      window.removeEventListener("copy", blockCopy, true);
      window.removeEventListener("cut", blockCopy, true);
      document.removeEventListener("contextmenu", blockMenu);
      document.removeEventListener("dragstart", blockDragSelect);
      document.removeEventListener("selectstart", blockDragSelect);
      document.removeEventListener("keydown", onKeyDown, true);
      if (copyNoticeTimerRef.current) window.clearTimeout(copyNoticeTimerRef.current);
    };
  }, [phase, mode, report]);

  return { copyBlockedNotice, violation, violationCount, shielded, dismissViolation: () => setViolation(null), isFullscreen, toggleFullscreen };
}
