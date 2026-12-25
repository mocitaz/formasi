import type { ExamPhase, ExamMode } from "@/components/exam/types";
import { useState, useRef, useEffect } from "react";

export function useExamGuards(phase: ExamPhase, mode: ExamMode) {
  const [copyBlockedNotice, setCopyBlockedNotice] = useState(false);
  const copyNoticeTimerRef = useRef<number | null>(null);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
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

  // Peringatan pindah tab pada Mode Ujian BKN Asli
  useEffect(() => {
    if (phase !== "exam" || mode !== "EXAM") return;
    const onVis = () => {
      if (document.hidden) setTabSwitchCount((c) => c + 1);
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [phase, mode]);

  // Proteksi anti-copy, klik kanan, drag, print & shortcut salin soal selama ujian aktif
  useEffect(() => {
    if (phase !== "exam") return;
    const isEditable = (target: EventTarget | null) =>
      target instanceof HTMLElement &&
      (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);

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
      flashCopyNotice();
    };

    const blockDragSelect = (e: Event) => {
      if (isEditable(e.target)) return;
      e.preventDefault();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditable(e.target)) return;
      const key = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      const blockedCombo =
        (mod && (key === "c" || key === "x" || key === "a" || key === "p" || key === "u" || key === "s")) ||
        (mod && e.shiftKey && (key === "i" || key === "j" || key === "c")) ||
        e.key === "F12";
      if (blockedCombo) {
        e.preventDefault();
        e.stopPropagation();
        flashCopyNotice();
      }
    };

    // Fase capture di window supaya berjalan sebelum penangan lain di halaman
    window.addEventListener("copy", blockCopy, true);
    window.addEventListener("cut", blockCopy, true);
    document.addEventListener("contextmenu", blockCopy);
    document.addEventListener("dragstart", blockDragSelect);
    document.addEventListener("selectstart", blockDragSelect);
    document.addEventListener("keydown", onKeyDown, true);

    return () => {
      window.removeEventListener("copy", blockCopy, true);
      window.removeEventListener("cut", blockCopy, true);
      document.removeEventListener("contextmenu", blockCopy);
      document.removeEventListener("dragstart", blockDragSelect);
      document.removeEventListener("selectstart", blockDragSelect);
      document.removeEventListener("keydown", onKeyDown, true);
      if (copyNoticeTimerRef.current) window.clearTimeout(copyNoticeTimerRef.current);
    };
  }, [phase]);

  return { copyBlockedNotice, tabSwitchCount, isFullscreen, toggleFullscreen };
}
