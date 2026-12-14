"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  BarChart3,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileCheck2,
  Flag,
  HelpCircle,
  Keyboard,
  LayoutGrid,
  ListChecks,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Strikethrough,
  Target,
  Trophy,
  X,
  XCircle,
} from "lucide-react";
import { QuestionContent } from "./QuestionContent";
import { downloadScoreCardPng, ExamDiagnosisPanel } from "./ExamDiagnosisPanel";
import { UserAvatar } from "./UserAvatar";
import { extendedDurationMinutes, type BankQuestion, type JalurKebutuhan, type SafeQuestion, type TryoutPackage } from "@/lib/tryout/taxonomy";
import type { AttemptRecord } from "@/lib/tryout/runtime";

type InstansiChoice = { slug: string; nama: string; singkatan: string };

/** Komposisi soal untuk layar konfirmasi. Isi soal baru dikirim server setelah ujian dimulai. */
export type QuestionOutline = Pick<BankQuestion, "category" | "subTopic">;

/** Sesi yang sudah berjalan di server, bila peserta pernah menekan Mulai. */
export type ActiveExamSession = { mode: "EXAM" | "STUDY"; remainingSec: number };

type StudyCheckPayload = {
  options: BankQuestion["options"];
  explanation: string;
  quickTip?: string | null;
  reference?: string | null;
};

type LeaderboardRow = {
  rank: number;
  id: string;
  userName: string;
  userAvatarUrl?: string | null;
  instansiSlug: string | null;
  instansiNama: string | null;
  jalurKebutuhan: JalurKebutuhan;
  scoreTwk: number;
  scoreTiu: number;
  scoreTkp: number;
  scoreTotal: number;
  passedPg: boolean;
  durationSec: number;
};

type SavedDraft = {
  mode: "EXAM" | "STUDY";
  jalur: JalurKebutuhan;
  userName: string;
  instansiSlug: string;
  startedAt: number;
  durationSecTotal: number;
  currentIdx: number;
  answers: Record<string, { selected: "A" | "B" | "C" | "D" | "E" | null; timeSpentSec: number }>;
  flagged: string[];
  crossed: Record<string, string[]>;
};

export type MistakeItem = {
  question: BankQuestion;
  lastSelected: string | null;
  savedAt: string;
};

const MISTAKE_KEY_PREFIX = "formasi_mistake_book_v1";

function mistakeKey(scope: string) {
  return `${MISTAKE_KEY_PREFIX}:${scope || "guest"}`;
}

function saveMistakesToLocal(items: MistakeItem[], scope: string) {
  try {
    const key = mistakeKey(scope);
    const raw = localStorage.getItem(key);
    const existing: MistakeItem[] = raw ? JSON.parse(raw) : [];
    const map = new Map(existing.map((m) => [m.question.id, m]));
    for (const item of items) map.set(item.question.id, item);
    localStorage.setItem(key, JSON.stringify([...map.values()]));
  } catch {
    /* abaikan */
  }
}

const JALUR_META: Record<
  JalurKebutuhan,
  { label: string; shortPg: string; twk: string; tiu: string; tkp: string; note: string }
> = {
  UMUM: {
    label: "Kebutuhan Umum",
    shortPg: "65 / 80 / 166",
    twk: "PG 65",
    tiu: "PG 80",
    tkp: "PG 166",
    note: "Wajib memenuhi ambang batas TWK, TIU, dan TKP sekaligus.",
  },
  CUMLAUDE: {
    label: "Lulusan Terbaik (Cumlaude)",
    shortPg: "Total 311 · TIU 85",
    twk: "Bebas PG",
    tiu: "PG 85",
    tkp: "Bebas PG",
    note: "Nilai kumulatif SKD minimal 311 dengan skor TIU minimal 85.",
  },
  DIASPORA: {
    label: "Diaspora",
    shortPg: "Total 311 · TIU 85",
    twk: "Bebas PG",
    tiu: "PG 85",
    tkp: "Bebas PG",
    note: "Nilai kumulatif SKD minimal 311 dengan skor TIU minimal 85.",
  },
  DISABILITAS: {
    label: "Penyandang Disabilitas",
    shortPg: "Total 286 · TIU 60",
    twk: "Bebas PG",
    tiu: "PG 60",
    tkp: "Bebas PG",
    note: "Nilai kumulatif SKD minimal 286 dengan skor TIU minimal 60.",
  },
  PAPUA: {
    label: "Putra/Putri Papua",
    shortPg: "Total 286 · TIU 60",
    twk: "Bebas PG",
    tiu: "PG 60",
    tkp: "Bebas PG",
    note: "Nilai kumulatif SKD minimal 286 dengan skor TIU minimal 60.",
  },
};

function ExamFooter({ compact = false }: { compact?: boolean }) {
  return (
    <footer className={`mt-auto border-t border-slate-200/80 bg-white/90 ${compact ? "pb-20 lg:pb-0" : ""}`}>
      <div className="mx-auto flex max-w-[1300px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3.5 text-[12px] text-slate-500 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <svg aria-hidden viewBox="0 0 18 18" className="size-3.5 shrink-0">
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
          <span className="font-semibold text-ink">Portal CPNS · Simulasi CAT 2026</span>
          <span className="text-slate-300">·</span>
          <span>Acuan PermenPANRB 18/2026 &amp; KepmenPANRB 674/2026</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px]">
          {compact ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-700">
              <span aria-hidden className="size-1.5 rounded-full bg-emerald-500" />
              Auto-save aktif di perangkat
            </span>
          ) : (
            <>
              <Link href="/tryout" className="transition-colors hover:text-ink">
                Katalog Tryout
              </Link>
              <Link href="/dashboard" className="transition-colors hover:text-ink">
                Dashboard
              </Link>
              <Link href="/informasi" className="transition-colors hover:text-ink">
                Jadwal CPNS
              </Link>
            </>
          )}
          <span className="text-slate-400">© 2026 portalcpns.com</span>
        </div>
      </div>
    </footer>
  );
}

function fmtClock(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export function CatExamRoom({
  pkg,
  outline,
  activeSession,
  instansiOptions,
  defaultUser,
}: {
  pkg: Omit<TryoutPackage, "questionIds">;
  outline: QuestionOutline[];
  activeSession: ActiveExamSession | null;
  instansiOptions: InstansiChoice[];
  defaultUser: { name: string; email: string; avatarUrl?: string | null; jalur: JalurKebutuhan; instansiSlug: string } | null;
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
  const [draft, setDraft] = useState<SavedDraft | null>(null);

  // Exam state
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, { selected: "A" | "B" | "C" | "D" | "E" | null; timeSpentSec: number }>>({});
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [crossed, setCrossed] = useState<Record<string, string[]>>({});
  const [remainingSec, setRemainingSec] = useState(pkg.durationMinutes * 60);
  const [totalDurationSec, setTotalDurationSec] = useState(pkg.durationMinutes * 60);
  const [questionElapsedSec, setQuestionElapsedSec] = useState(0);
  const [fontScale, setFontScale] = useState<"sm" | "md" | "lg">("md");
  const [revealedStudy, setRevealedStudy] = useState<Record<string, StudyCheckPayload>>({});
  const [checkingStudy, setCheckingStudy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [copyBlockedNotice, setCopyBlockedNotice] = useState(false);
  const copyNoticeTimerRef = useRef<number | null>(null);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [dismissedTabWarnAt, setDismissedTabWarnAt] = useState(0);
  const [dismissedPaceQId, setDismissedPaceQId] = useState<string | null>(null);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Result state
  const [result, setResult] = useState<{
    attempt: AttemptRecord;
    questions: BankQuestion[];
    leaderboard: LeaderboardRow[];
    pgSummary: string;
    isFullSkd: boolean;
  } | null>(null);
  const [resultTab, setResultTab] = useState<"diagnosis" | "review" | "ranking">("diagnosis");
  const [reviewFilter, setReviewFilter] = useState<"ALL" | "WRONG" | "TWK" | "TIU" | "TKP">("ALL");
  const [rankScope, setRankScope] = useState<"NATIONAL" | "INSTANSI">("NATIONAL");
  const [bookmarked, setBookmarked] = useState<Set<string>>(new Set());
  const [reportMsg, setReportMsg] = useState<string | null>(null);
  const [reportTargetId, setReportTargetId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [reportBusy, setReportBusy] = useState(false);

  const startedAtRef = useRef<number>(Date.now());
  /** Kapan auto-submit (waktu habis) boleh mencoba lagi. Infinity = tunggu aksi peserta. */
  const nextAutoSubmitRef = useRef(0);
  const currentQ = questions[currentIdx];

  // Cek apakah ada draft tersimpan (Resume Otomatis)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        // Draft tidak dihapus walau waktunya habis: jawaban tetap harus bisa dikumpulkan
        setDraft(JSON.parse(raw) as SavedDraft);
      }
    } catch {
      /* abaikan */
    }
  }, [draftKey]);

  // Simpan referensi terbaru agar timer & auto-save tidak bongkar-pasang tiap detik
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const currentQRef = useRef(currentQ);
  currentQRef.current = currentQ;

  // Auto-save ke localStorage selama ujian (tiap 5 detik + saat pindah soal/flag/tutup tab)
  const persistDraft = useCallback(() => {
    if (phase !== "exam") return;
    const draft: SavedDraft = {
      mode,
      jalur,
      userName,
      instansiSlug,
      startedAt: startedAtRef.current,
      durationSecTotal: totalDurationSec,
      currentIdx,
      answers: answersRef.current,
      flagged: [...flagged],
      crossed,
    };
    try {
      localStorage.setItem(draftKey, JSON.stringify(draft));
    } catch {
      /* abaikan */
    }
  }, [phase, mode, jalur, userName, instansiSlug, totalDurationSec, currentIdx, flagged, crossed, draftKey]);

  useEffect(() => {
    if (phase !== "exam") return;
    persistDraft();
    const interval = window.setInterval(persistDraft, 5000);
    window.addEventListener("beforeunload", persistDraft);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("beforeunload", persistDraft);
    };
  }, [phase, persistDraft]);

  const handleSubmit = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    setConfirmSubmit(false);
    nextAutoSubmitRef.current = Infinity;
    const inst = instansiOptions.find((i) => i.slug === instansiSlug);
    try {
      const res = await fetch("/api/tryout/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageSlug: pkg.slug,
          instansiSlug: inst?.slug ?? null,
          instansiNama: inst?.nama ?? null,
          jalurKebutuhan: jalur,
          answers: answersRef.current,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSubmitError(data.error ?? "Gagal mengirim jawaban ke server. Silakan coba lagi.");
        return;
      }

      // Simpan otomatis soal yang salah / TKP < 5 ke Buku Salah (terisolasi per akun)
      const autoMistakes: MistakeItem[] = [];
      for (const q of data.questions as BankQuestion[]) {
        const a = data.attempt.answers[q.id];
        const score = a?.score ?? 0;
        if (score < 5) {
          autoMistakes.push({
            question: q,
            lastSelected: a?.selected ?? null,
            savedAt: new Date().toISOString(),
          });
        }
      }
      if (autoMistakes.length) saveMistakesToLocal(autoMistakes, storageScope);
      localStorage.removeItem(draftKey);
      setResult(data);
      setPhase("result");
    } catch {
      nextAutoSubmitRef.current = Date.now() + 10_000;
      setSubmitError("Koneksi terputus saat mengirim jawaban. Jawabanmu masih aman tersimpan — klik Coba Kirim Lagi.");
    } finally {
      setSubmitting(false);
    }
  }, [submitting, instansiOptions, instansiSlug, pkg.slug, jalur, draftKey, storageScope]);

  const handleSubmitRef = useRef(handleSubmit);
  handleSubmitRef.current = handleSubmit;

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

    document.addEventListener("copy", blockCopy);
    document.addEventListener("cut", blockCopy);
    document.addEventListener("contextmenu", blockCopy);
    document.addEventListener("dragstart", blockDragSelect);
    document.addEventListener("selectstart", blockDragSelect);
    document.addEventListener("keydown", onKeyDown, true);

    return () => {
      document.removeEventListener("copy", blockCopy);
      document.removeEventListener("cut", blockCopy);
      document.removeEventListener("contextmenu", blockCopy);
      document.removeEventListener("dragstart", blockDragSelect);
      document.removeEventListener("selectstart", blockDragSelect);
      document.removeEventListener("keydown", onKeyDown, true);
      if (copyNoticeTimerRef.current) window.clearTimeout(copyNoticeTimerRef.current);
    };
  }, [phase]);

  // Countdown timer & per-question pace tracker (stabil tanpa recreate tiap detik)
  useEffect(() => {
    if (phase !== "exam") return;
    const t = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAtRef.current) / 1000);
      const rem = Math.max(0, totalDurationSec - elapsed);
      setRemainingSec(rem);
      setQuestionElapsedSec((s) => s + 1);
      const activeQ = currentQRef.current;
      if (activeQ && rem > 0) {
        setAnswers((prev) => {
          const cur = prev[activeQ.id] ?? { selected: null, timeSpentSec: 0 };
          return { ...prev, [activeQ.id]: { ...cur, timeSpentSec: cur.timeSpentSec + 1 } };
        });
      }
      if (rem === 0 && Date.now() >= nextAutoSubmitRef.current) void handleSubmitRef.current();
    }, 1000);
    return () => clearInterval(t);
  }, [phase, totalDurationSec]);

  // Reset pace timer saat pindah soal
  useEffect(() => {
    setQuestionElapsedSec(0);
  }, [currentIdx]);

  const pickOption = useCallback(
    (optKey: "A" | "B" | "C" | "D" | "E") => {
      if (!currentQ) return;
      if (Date.now() - startedAtRef.current >= totalDurationSec * 1000) return; // waktu habis: jawaban terkunci
      setAnswers((prev) => {
        const cur = prev[currentQ.id] ?? { selected: null, timeSpentSec: 0 };
        return { ...prev, [currentQ.id]: { ...cur, selected: optKey } };
      });
    },
    [currentQ, totalDurationSec],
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
        session?: { mode: "EXAM" | "STUDY"; durationSec: number; elapsedSec: number };
        questions?: SafeQuestion[];
      };
      if (!res.ok || !data.session || !data.questions?.length) {
        setStartError(data.error ?? "Gagal memulai ujian. Silakan coba lagi.");
        return;
      }
      const { session, questions: loaded } = data;
      const ids = new Set(loaded.map((q) => q.id));
      const restored = draft ? Object.entries(draft.answers).filter(([id]) => ids.has(id)) : [];

      startedAtRef.current = Date.now() - session.elapsedSec * 1000;
      nextAutoSubmitRef.current = 0;
      setQuestions(loaded);
      setMode(session.mode);
      setTotalDurationSec(session.durationSec);
      setRemainingSec(Math.max(0, session.durationSec - session.elapsedSec));
      setAnswers(Object.fromEntries(restored));
      setFlagged(new Set((draft?.flagged ?? []).filter((id) => ids.has(id))));
      setCrossed(draft?.crossed ?? {});
      setCurrentIdx(draft ? Math.min(loaded.length - 1, Math.max(0, draft.currentIdx)) : 0);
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

  const submitReportQuestion = async () => {
    if (!reportTargetId || reportReason.trim().length < 5) return;
    setReportBusy(true);
    try {
      const res = await fetch("/api/tryout/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: reportTargetId, reason: reportReason.trim() }),
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok) {
        setReportMsg("Terima kasih! Laporan soal masuk antrean review Editor.");
        setReportTargetId(null);
        setReportReason("");
        setTimeout(() => setReportMsg(null), 3500);
      } else {
        setReportMsg(d.error ?? "Gagal mengirim laporan soal.");
        setTimeout(() => setReportMsg(null), 3500);
      }
    } finally {
      setReportBusy(false);
    }
  };

  /* -------------------- PHASE 1: LOBBY (STANDALONE BRIEFING & KONFIRMASI) -------------------- */
  if (phase === "lobby") {
    const effectiveDuration = !isSkb && netraExtra ? extendedDurationMinutes(pkg.durationMinutes) : pkg.durationMinutes;
    const draftAnswered = draft ? Object.values(draft.answers).filter((a) => a.selected).length : 0;
    const timeIsUp = activeSession !== null && activeSession.remainingSec <= 0;
    const startLabel = timeIsUp ? "Kumpulkan Jawaban" : activeSession ? "Lanjutkan Ujian" : "Mulai Simulasi CAT Sekarang";
    const maxScore = outline.length * 5;
    const avgSecPerQ = outline.length > 0 ? Math.round((effectiveDuration * 60) / outline.length) : 0;
    const jalurMeta = JALUR_META[jalur];
    const selectedInstansi = instansiOptions.find((i) => i.slug === instansiSlug);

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
        barColor: "bg-[#DC2626]",
        badgeClass: "bg-red-50 text-[#DC2626]",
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
        className="flex min-h-dvh select-none flex-col bg-[#F3F5F9] text-[#0F172A] print:hidden"
        style={{ WebkitTouchCallout: "none" }}
      >
        {copyBlockedNotice && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#0F172A] px-4 py-2 text-[12.5px] font-medium text-white shadow-lg ring-1 ring-white/15 lg:bottom-6"
          >
            Menyalin soal &amp; klik kanan dinonaktifkan selama ujian berlangsung.
          </div>
        )}
        {/* Topbar Khusus Ruang Simulasi CAT (terpisah dari navigasi publik) */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-[1160px] items-center justify-between gap-4 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <Link
                href="/tryout"
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12.5px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-ink"
              >
                <ArrowLeft aria-hidden className="size-3.5" />
                <span>Katalog Tryout</span>
              </Link>
              <span aria-hidden className="hidden h-4 w-px bg-slate-200 sm:inline-block" />
              <div className="hidden items-center gap-2 sm:flex">
                <svg aria-hidden viewBox="0 0 18 18" className="size-4">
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
                <span className="text-[12.5px] font-semibold tracking-[-0.01em] text-ink">
                  Ruang Konfirmasi Simulasi CAT 2026
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              <Link
                href="/dashboard"
                className="hidden rounded-full px-3 py-1.5 text-[12px] font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-ink sm:inline-flex"
              >
                Dashboard
              </Link>
              <div className="flex items-center gap-2 rounded-full border border-slate-200/80 bg-[#F8F9FB] py-1 pl-1.5 pr-3">
                <UserAvatar name={defaultUser?.name || userName || "Peserta"} avatarUrl={defaultUser?.avatarUrl} size="xs" tone="dark" />
                <span className="max-w-[140px] truncate text-[12px] font-semibold text-ink">
                  {defaultUser?.name || userName || "Peserta"}
                </span>
              </div>
            </div>
          </div>
        </header>

        <div className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {/* Banner Lanjutkan Sesi jika ada draft tersimpan */}
          {activeSession && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-5 py-3.5 text-[13.5px] text-amber-950 shadow-2xs">
              <div className="flex items-center gap-3">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                  <RotateCcw aria-hidden className="size-4" />
                </span>
                <div>
                  <p className="font-semibold text-amber-950">{timeIsUp ? "Waktu ujian sudah habis" : "Ujianmu masih berjalan"}</p>
                  <p className="text-[12.5px] text-amber-800">
                    {draftAnswered} dari {outline.length} soal terjawab di perangkat ini.{" "}
                    {timeIsUp
                      ? "Kumpulkan sekarang supaya skor dan pembahasannya tersimpan."
                      : `Sisa waktu saat halaman dibuka: ${fmtClock(activeSession.remainingSec)}. Waktu terus berjalan walau halaman ditutup.`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void beginExam()}
                disabled={starting}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-amber-900 px-4 text-[13px] font-semibold text-white transition-colors hover:bg-amber-800 disabled:opacity-60"
              >
                <Play aria-hidden className="size-3.5 fill-current" />
                {startLabel}
              </button>
            </div>
          )}

          {/* Grid 2 Kolom Lebar: Kiri Briefing Detail, Kanan Panel Konfirmasi & Mulai */}
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_390px]">
            {/* KOLOM KIRI */}
            <div className="min-w-0 space-y-5">
              {/* 1. Kartu Hero Briefing Paket + 4 Metrik Utama */}
              <section className="overflow-hidden rounded-[24px] border border-slate-200/80 bg-white shadow-[0_12px_32px_-24px_rgba(15,23,42,0.16)]">
                <div
                  className="relative px-6 py-6 sm:px-7 sm:py-7"
                  style={{
                    background:
                      "radial-gradient(55% 85% at 6% 24%, rgba(217, 249, 157, 0.72) 0%, transparent 62%), radial-gradient(48% 80% at 96% 16%, rgba(167, 243, 208, 0.72) 0%, transparent 60%), radial-gradient(50% 75% at 88% 105%, rgba(196, 181, 253, 0.55) 0%, transparent 60%), linear-gradient(135deg, #f7fee7 0%, #f0f9ff 52%, #eef2ff 100%)",
                  }}
                >
                  <div className="flex flex-wrap items-center gap-2 text-[11.5px] font-semibold">
                    <span className="rounded-md bg-white/90 px-2.5 py-1 text-[#DC2626] ring-1 ring-white">
                      {isSkb ? "SIMULASI SKB CAT 2026" : "SIMULASI SKD CAT 2026"}
                    </span>
                    <span className="rounded-md bg-white/80 px-2.5 py-1 text-ink/80 ring-1 ring-white/80">
                      {pkg.isFree ? "Paket Gratis · Starter" : "Paket Premium"}
                    </span>
                    <span className="rounded-md bg-white/80 px-2.5 py-1 text-ink/75 ring-1 ring-white/80">
                      Acuan PermenPANRB 18/2026
                    </span>
                  </div>
                  <h1 className="mt-3.5 text-[23px] font-semibold leading-[1.2] tracking-[-0.03em] text-ink sm:text-[28px]">
                    {pkg.title}
                  </h1>
                  <p className="mt-2 max-w-[65ch] text-[13.5px] leading-relaxed text-ink/75">
                    {pkg.description}
                  </p>
                </div>

                {/* Strip 4 Spesifikasi Utama */}
                <dl className="grid grid-cols-2 divide-y divide-slate-100 border-t border-slate-100 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                  <div className="px-5 py-4">
                    <dt className="text-[11px] font-semibold uppercase tracking-[0.07em] text-slate-400">
                      Jumlah Soal
                    </dt>
                    <dd className="mt-1 text-[20px] font-bold tracking-[-0.02em] text-ink tabular-nums">
                      {outline.length} <span className="text-[12.5px] font-medium text-slate-500">butir</span>
                    </dd>
                  </div>
                  <div className="px-5 py-4">
                    <dt className="text-[11px] font-semibold uppercase tracking-[0.07em] text-slate-400">
                      Durasi Ujian
                    </dt>
                    <dd className="mt-1 text-[20px] font-bold tracking-[-0.02em] text-ink tabular-nums">
                      {effectiveDuration} <span className="text-[12.5px] font-medium text-slate-500">menit</span>
                    </dd>
                  </div>
                  <div className="px-5 py-4">
                    <dt className="text-[11px] font-semibold uppercase tracking-[0.07em] text-slate-400">
                      Skor Maksimal
                    </dt>
                    <dd className="mt-1 text-[20px] font-bold tracking-[-0.02em] text-ink tabular-nums">
                      {maxScore} <span className="text-[12.5px] font-medium text-slate-500">poin</span>
                    </dd>
                  </div>
                  <div className="px-5 py-4">
                    <dt className="text-[11px] font-semibold uppercase tracking-[0.07em] text-slate-400">
                      {isSkb ? "Bobot Integrasi" : "Ambang Batas"}
                    </dt>
                    <dd className="mt-1 text-[15px] font-bold leading-tight tracking-[-0.01em] text-[#DC2626] tabular-nums">
                      {isSkb ? "60% Nilai Akhir" : jalurMeta.shortPg}
                    </dd>
                  </div>
                </dl>
              </section>

              {/* 2. Komposisi Sub-Tes & Pembobotan */}
              <section className="rounded-[24px] border border-slate-200/80 bg-white p-6 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ListChecks aria-hidden className="size-4 text-[#DC2626]" />
                    <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
                      {isSkb ? "Cakupan Rumpun & Topik SKB" : "Komposisi Soal & Ambang Batas (PG)"}
                    </h2>
                  </div>
                  <span className="text-[12px] text-slate-500">
                    Rata-rata <strong className="font-semibold text-ink tabular-nums">{avgSecPerQ} detik</strong> / soal
                  </span>
                </div>

                {!isSkb ? (
                  <>
                    {/* Bar proporsi halus */}
                    <div className="mt-4 flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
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

                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {subTestCards.map((st) => (
                        <div
                          key={st.code}
                          className="rounded-2xl border border-slate-200/75 bg-[#FAFAFB] p-4"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${st.badgeClass}`}>
                              {st.code}
                            </span>
                            <span className="text-[12px] font-semibold text-ink tabular-nums">
                              {st.count} soal · {st.pct}%
                            </span>
                          </div>
                          <p className="mt-2 text-[13px] font-semibold text-ink">{st.name}</p>
                          <div className="mt-2.5 flex items-center justify-between border-t border-slate-200/70 pt-2 text-[11.5px]">
                            <span className="text-slate-500">{st.rule}</span>
                            <span className="font-semibold text-ink">{st.pg}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <p className="mt-3 text-[12px] text-slate-500">
                      Jalur aktif: <strong className="font-semibold text-ink">{jalurMeta.label}</strong> — {jalurMeta.note}
                    </p>
                  </>
                ) : (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {skbTopics.map(([topic, count]) => (
                      <span
                        key={topic}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-[#FAFAFB] px-3 py-2 text-[12.5px] font-medium text-ink"
                      >
                        <span>{topic}</span>
                        <span className="rounded-md bg-white px-1.5 py-0.5 text-[11px] font-bold text-[#DC2626] ring-1 ring-slate-200/70 tabular-nums">
                          {count}
                        </span>
                      </span>
                    ))}
                  </div>
                )}
              </section>

              {/* 3. Pilihan Mode Simulasi */}
              <section className="rounded-[24px] border border-slate-200/80 bg-white p-6 shadow-2xs">
                <div className="flex items-center gap-2">
                  <BookOpen aria-hidden className="size-4 text-[#DC2626]" />
                  <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
                    Pilih Mode Pengerjaan
                  </h2>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={activeSession !== null}
                    onClick={() => setMode("EXAM")}
                    className={`group relative rounded-2xl border p-4 text-left transition-all ${
                      mode === "EXAM"
                        ? "border-[#DC2626] bg-red-50/45 ring-2 ring-[#DC2626]/15"
                        : "border-slate-200/80 bg-[#FAFAFB] hover:border-slate-300 hover:bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[14px] font-semibold text-ink">Mode Simulasi Ketat</span>
                      <span
                        className={`inline-flex size-4 items-center justify-center rounded-full border ${
                          mode === "EXAM" ? "border-[#DC2626] bg-[#DC2626]" : "border-slate-300 bg-white"
                        }`}
                      >
                        {mode === "EXAM" && <span className="size-1.5 rounded-full bg-white" />}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-600">
                      Simulasi ketat seperti hari-H tanpa bocoran kunci jawaban. Skormu tercatat di{" "}
                      <strong className="font-semibold text-ink">Leaderboard Simulasi Tie-Breaker</strong>.
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={activeSession !== null}
                    onClick={() => setMode("STUDY")}
                    className={`group relative rounded-2xl border p-4 text-left transition-all ${
                      mode === "STUDY"
                        ? "border-emerald-600 bg-emerald-50/45 ring-2 ring-emerald-600/15"
                        : "border-slate-200/80 bg-[#FAFAFB] hover:border-slate-300 hover:bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[14px] font-semibold text-ink">Mode Belajar Santai</span>
                      <span
                        className={`inline-flex size-4 items-center justify-center rounded-full border ${
                          mode === "STUDY" ? "border-emerald-600 bg-emerald-600" : "border-slate-300 bg-white"
                        }`}
                      >
                        {mode === "STUDY" && <span className="size-1.5 rounded-full bg-white" />}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-600">
                      Cocok untuk pemanasan. Kamu bisa klik <strong className="font-semibold text-ink">Cek Jawaban</strong> &amp; membaca pembahasan TKP 5→1 langsung per soal.
                    </p>
                  </button>
                </div>
                <p className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-amber-900">
                  <AlertTriangle aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                  <span>
                    Paket ini hanya bisa dikerjakan <strong className="font-semibold">1 kali</strong>, apa pun modenya. Jika memilih Mode Belajar, kamu tidak bisa mengulangnya di Mode Simulasi Ketat dan skormu tidak masuk peringkat.
                  </span>
                </p>
              </section>

              {/* 4. Tata Tertib & Pintasan Keyboard */}
              <section className="rounded-[24px] border border-slate-200/80 bg-white p-6 shadow-2xs">
                <div className="flex items-center gap-2">
                  <ShieldCheck aria-hidden className="size-4 text-slate-700" />
                  <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
                    Ketentuan &amp; Pintasan Ruang Ujian
                  </h2>
                </div>
                <ul className="mt-4 grid grid-cols-1 gap-3 text-[12.5px] leading-relaxed text-slate-600 sm:grid-cols-2">
                  <li className="flex items-start gap-2.5 rounded-xl bg-[#FAFAFB] p-3">
                    <Clock aria-hidden className="mt-0.5 size-4 shrink-0 text-[#DC2626]" />
                    <span>Timer mundur berjalan otomatis sejak tombol mulai ditekan dan sistem mengumpulkan jawaban otomatis saat waktu habis.</span>
                  </li>
                  <li className="flex items-start gap-2.5 rounded-xl bg-[#FAFAFB] p-3">
                    <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                    <span>Setiap jawaban tersimpan otomatis di perangkat sehingga aman jika browser tertutup atau koneksi terputus sementara.</span>
                  </li>
                  <li className="flex items-start gap-2.5 rounded-xl bg-[#FAFAFB] p-3">
                    <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-600" />
                    <span>Pada Mode Simulasi Ketat, perpindahan tab/jendela dicatat sebagai peringatan simulasi pengawasan ujian.</span>
                  </li>
                  <li className="flex items-start gap-2.5 rounded-xl bg-[#FAFAFB] p-3">
                    <Keyboard aria-hidden className="mt-0.5 size-4 shrink-0 text-slate-600" />
                    <span>
                      Pintasan keyboard: <kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink ring-1 ring-slate-200">A–E</kbd> pilih opsi ·{" "}
                      <kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink ring-1 ring-slate-200">←/→</kbd> pindah soal ·{" "}
                      <kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink ring-1 ring-slate-200">R</kbd> tandai ragu.
                    </span>
                  </li>
                </ul>
              </section>
            </div>

            {/* KOLOM KANAN: Kartu Konfirmasi Peserta & Tombol Mulai (Sticky) */}
            <aside className="lg:sticky lg:top-20">
              <div className="rounded-[24px] border border-slate-200/80 bg-white p-6 shadow-[0_16px_42px_-26px_rgba(15,23,42,0.2)]">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-ink">
                    Konfirmasi Sebelum Mulai
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    <CheckCircle2 aria-hidden className="size-3" /> Siap
                  </span>
                </div>
                <p className="mt-1 text-[12.5px] text-slate-500">
                  Pastikan profil peserta dan target instansi sudah sesuai untuk pemeringkatan.
                </p>

                {/* Identitas Peserta Terverifikasi */}
                <div className="mt-4 flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-[#F8F9FB] p-3.5">
                  <UserAvatar
                    name={defaultUser?.name || userName || "Peserta"}
                    avatarUrl={defaultUser?.avatarUrl}
                    size="md"
                    tone="dark"
                    className="size-10"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold text-ink">
                      {defaultUser?.name || userName || "Peserta"}
                    </p>
                    <p className="truncate text-[12px] text-slate-500">{defaultUser?.email ?? ""}</p>
                  </div>
                </div>

                {/* Pengaturan Jalur & Instansi Target */}
                <div className="mt-4 space-y-3.5">
                  {isSkb ? (
                    <div className="rounded-xl border border-slate-200/80 bg-[#FAFAFB] px-3.5 py-2.5">
                      <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-400">
                        Skema Penilaian
                      </span>
                      <span className="mt-0.5 block text-[13px] font-semibold text-ink">
                        Simulasi SKB CAT · Bobot 60% Nilai Akhir
                      </span>
                    </div>
                  ) : (
                    <div>
                      <label htmlFor="cat-jalur" className="mb-1.5 block text-[12px] font-semibold text-ink">
                        Jalur Kebutuhan (Passing Grade)
                      </label>
                      <div className="relative">
                        <select
                          id="cat-jalur"
                          value={jalur}
                          onChange={(e) => setJalur(e.target.value as JalurKebutuhan)}
                          className="h-10 w-full appearance-none rounded-xl border border-slate-200/90 bg-[#F8F9FB] pl-3.5 pr-9 text-[13px] font-medium text-ink transition-colors focus:border-ink/40 focus:bg-white focus:outline-none"
                        >
                          <option value="UMUM">Umum (TWK 65 · TIU 80 · TKP 166)</option>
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
                    <label htmlFor="cat-instansi" className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-ink">
                      <Target aria-hidden className="size-3.5 text-[#DC2626]" />
                      Instansi Target (Simulasi Ranking)
                    </label>
                    <div className="relative">
                      <select
                        id="cat-instansi"
                        value={instansiSlug}
                        onChange={(e) => setInstansiSlug(e.target.value)}
                        className="h-10 w-full appearance-none rounded-xl border border-slate-200/90 bg-[#F8F9FB] pl-3.5 pr-9 text-[13px] font-medium text-ink transition-colors focus:border-ink/40 focus:bg-white focus:outline-none"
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
                    <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200/75 bg-[#FAFAFB] p-3 text-[12px] leading-snug text-slate-600 transition-colors hover:border-slate-300">
                      <input
                        type="checkbox"
                        checked={netraExtra}
                        onChange={(e) => setNetraExtra(e.target.checked)}
                        className="mt-0.5 size-4 shrink-0 accent-[#DC2626]"
                      />
                      <span>
                        Aktifkan durasi aksesibilitas <strong className="font-semibold text-ink">{extendedDurationMinutes(pkg.durationMinutes)} menit</strong> (khusus disabilitas sensorik netra · KepmenPANRB 674/2026)
                      </span>
                    </label>
                  )}
                </div>

                {/* Ringkasan Final Sebelum Start */}
                <dl className="mt-5 space-y-2 rounded-2xl bg-[#F8F9FB] p-4 text-[12.5px]">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-500">Mode pengerjaan</dt>
                    <dd className={`font-semibold ${mode === "EXAM" ? "text-[#DC2626]" : "text-emerald-700"}`}>
                      {mode === "EXAM" ? "Simulasi Ketat" : "Belajar Santai"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-500">Total soal &amp; waktu</dt>
                    <dd className="font-semibold text-ink tabular-nums">
                      {outline.length} soal · {effectiveDuration} menit
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-500">Instansi ranking</dt>
                    <dd className="max-w-[180px] truncate font-semibold text-ink">
                      {selectedInstansi ? selectedInstansi.singkatan || selectedInstansi.nama : "Nasional"}
                    </dd>
                  </div>
                </dl>

                {/* Tombol Mulai Utama */}
                <button
                  type="button"
                  onClick={() => void beginExam()}
                  disabled={starting}
                  className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-6 text-[14.5px] font-semibold text-white shadow-[0_12px_26px_-12px_rgba(220,38,38,0.65)] transition-all hover:bg-[#B91C1C] active:scale-[0.99] disabled:opacity-60"
                >
                  <Play aria-hidden className="size-4 fill-current" />
                  <span>{starting ? "Menyiapkan soal…" : startLabel}</span>
                </button>
                <p className="mt-2.5 text-center text-[11.5px] text-slate-400">
                  {activeSession ? "Waktu mengikuti jam mulai yang tercatat di server." : "Waktu langsung berjalan begitu tombol ditekan, dan tetap berjalan walau halaman ditutup."}
                </p>
                {startError && (
                  <p role="alert" className="mt-2.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-center text-[12.5px] text-[#B91C1C]">
                    {startError}
                  </p>
                )}
              </div>
            </aside>
          </div>
        </div>
        <ExamFooter />
      </div>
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
        className="flex min-h-dvh select-none flex-col bg-[#F3F5F9] text-[#0F172A] print:hidden"
        style={{ WebkitTouchCallout: "none" }}
      >
        {copyBlockedNotice && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#0F172A] px-4 py-2 text-[12.5px] font-medium text-white shadow-lg ring-1 ring-white/15 lg:bottom-6"
          >
            Menyalin soal &amp; klik kanan dinonaktifkan selama ujian berlangsung.
          </div>
        )}
        {/* Topbar Ujian Full-Width Profesional */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-[1300px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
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
                <circle cx="15" cy="15" r="1.7" fill="#DC2626" />
              </svg>
              <span
                className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-bold tracking-wide ${
                  mode === "EXAM" ? "bg-red-50 text-[#DC2626]" : "bg-emerald-50 text-emerald-700"
                }`}
              >
                {mode === "EXAM" ? "SIMULASI CAT" : "BELAJAR"}
              </span>
              <span className="hidden truncate text-[13.5px] font-semibold text-ink md:inline">
                {pkg.title}
              </span>
            </div>

            {/* Kanan: Kontrol Font, Fullscreen, Timer, Selesai */}
            <div className="flex shrink-0 items-center gap-2">
              <div className="hidden items-center rounded-lg border border-slate-200/80 bg-[#F8F9FB] p-0.5 sm:inline-flex">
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

              {/* Countdown Timer */}
              <div
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 font-mono text-[12.5px] font-bold tabular-nums sm:px-3 sm:text-[13.5px] ${
                  isTimeCritical
                    ? "border-red-200 bg-red-50 text-[#DC2626]"
                    : isTimeWarning
                      ? "border-amber-200 bg-amber-50 text-amber-800"
                      : "border-slate-200/90 bg-[#F8F9FB] text-ink"
                }`}
              >
                <Clock aria-hidden className="size-3.5" />
                {fmtClock(remainingSec)}
              </div>

              <button
                type="button"
                onClick={() => setConfirmSubmit(true)}
                className="inline-flex h-8 items-center rounded-lg bg-[#0F172A] px-3 text-[12px] font-semibold text-white transition-colors hover:bg-[#1E293B] sm:px-3.5 sm:text-[12.5px]"
              >
                Selesai
              </button>
            </div>
          </div>
          {/* Progress Bar Tipis di Bawah Topbar */}
          <div className="h-[2.5px] w-full bg-slate-100">
            <div
              className="h-full bg-[#DC2626] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </header>

        <div className="mx-auto w-full max-w-[1300px] flex-1 space-y-4 px-4 pb-8 pt-5 sm:px-6 lg:pt-6">
          {/* Error Submit Banner + Retry */}
          {submitError && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-[#B91C1C]">
              <span>{submitError}</span>
              <button
                type="button"
                onClick={() => void handleSubmit()}
                className="rounded-lg bg-[#DC2626] px-3 py-1 text-[12px] font-semibold text-white hover:bg-[#B91C1C]"
              >
                Coba Kirim Lagi
              </button>
            </div>
          )}

          {/* Anti-Cheat Tab Switch Warning (Mode Ujian BKN Asli) — Rapi & Bisa Ditutup */}
          {mode === "EXAM" && tabSwitchCount > dismissedTabWarnAt && (
            <div
              role="status"
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/85 border-l-[3px] border-l-[#DC2626] bg-white px-3.5 py-2.5 text-[12.5px] text-slate-600 shadow-[0_4px_14px_-10px_rgba(15,23,42,0.14)]"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-lg bg-red-50 text-[#DC2626]">
                  <AlertTriangle aria-hidden className="size-3.5" />
                </span>
                <p className="min-w-0 truncate">
                  <strong className="font-semibold text-ink">Pindah tab terdeteksi ({tabSwitchCount}×)</strong>
                  <span className="mx-1.5 text-slate-300">·</span>
                  <span>Tetap fokus di layar ujian CAT.</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDismissedTabWarnAt(tabSwitchCount)}
                aria-label="Tutup peringatan"
                title="Tutup peringatan"
                className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-ink"
              >
                <X aria-hidden className="size-3.5" />
              </button>
            </div>
          )}

          {/* Pace Warning (> 90s on one question) — Selaras & Bisa Ditutup */}
          {questionElapsedSec >= 90 && dismissedPaceQId !== currentQ.id && (
            <div
              role="status"
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/85 border-l-[3px] border-l-amber-500 bg-white px-3.5 py-2.5 text-[12.5px] text-slate-600 shadow-[0_4px_14px_-10px_rgba(15,23,42,0.14)]"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                  <Clock aria-hidden className="size-3.5" />
                </span>
                <p className="min-w-0 truncate">
                  <strong className="font-semibold text-ink">Waktu soal {fmtClock(questionElapsedSec)}</strong>
                  <span className="mx-1.5 text-slate-300">·</span>
                  <span>Tandai ragu-ragu &amp; lanjut dulu agar waktu efisien.</span>
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (!isFlagged) toggleFlag();
                    if (currentIdx < questions.length - 1) setCurrentIdx((i) => i + 1);
                  }}
                  className="rounded-lg bg-amber-50 px-2.5 py-1 text-[11.5px] font-semibold text-amber-800 transition-colors hover:bg-amber-100"
                >
                  Tandai &amp; Lanjut
                </button>
                <button
                  type="button"
                  onClick={() => setDismissedPaceQId(currentQ.id)}
                  aria-label="Tutup pengingat waktu"
                  title="Tutup pengingat waktu"
                  className="inline-flex size-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-ink"
                >
                  <X aria-hidden className="size-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Workspace Utama 2 Kolom */}
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_312px]">
            {/* KIRI: Lembar Soal Utama */}
            <section className="overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-[0_8px_28px_-20px_rgba(15,23,42,0.14)]">
              {/* Header Soal */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-[#FAFAFB]/75 px-5 py-3.5 sm:px-7">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[14.5px] font-bold text-ink tabular-nums">
                    Soal {currentIdx + 1}
                    <span className="font-normal text-slate-400"> / {questions.length}</span>
                  </span>
                  <span className="rounded-md bg-red-50 px-2 py-0.5 text-[11px] font-bold text-[#DC2626]">
                    {currentQ.category}
                  </span>
                  <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200/70">
                    {currentQ.subTopic}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="hidden font-mono text-[11.5px] text-slate-400 tabular-nums sm:inline">
                    {fmtClock(questionElapsedSec)}
                  </span>
                  <button
                    type="button"
                    onClick={toggleFlag}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[12px] font-semibold transition-colors ${
                      isFlagged
                        ? "border-amber-300 bg-amber-50 text-amber-900"
                        : "border-slate-200/80 bg-white text-slate-600 hover:border-slate-300 hover:text-ink"
                    }`}
                  >
                    <Flag aria-hidden className={`size-3.5 ${isFlagged ? "fill-amber-400 text-amber-600" : ""}`} />
                    <span>{isFlagged ? "Ditandai Ragu" : "Ragu-ragu"}</span>
                  </button>
                </div>
              </div>

              {/* Isi Soal & Pilihan Jawaban */}
              <div className="px-5 py-6 sm:px-7 sm:py-7">
                <div className={`leading-relaxed text-ink ${textSizeClass}`}>
                  <QuestionContent text={currentQ.stem} imageUrl={currentQ.imageUrl} />
                </div>

                <ul className="mt-6 space-y-2.5">
                  {currentQ.options.map((opt) => {
                    const picked = selectedOpt === opt.key;
                    const isCrossed = crossedOpts.includes(opt.key);
                    const studyOpt = isStudyRevealed ? studyData?.options.find((o) => o.key === opt.key) : null;
                    return (
                      <li key={opt.key} className="group relative">
                        <div
                          className={`flex items-center rounded-xl border transition-all ${
                            picked
                              ? "border-[#DC2626] bg-red-50/55 ring-1 ring-[#DC2626]/20"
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
                                  ? "bg-[#DC2626] text-white"
                                  : "bg-[#F3F5F9] text-ink group-hover:bg-slate-200/80"
                              }`}
                            >
                              {opt.key}
                            </span>
                            <div className="min-w-0 flex-1 pt-0.5">
                              <QuestionContent text={opt.text} imageUrl={opt.imageUrl} />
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

              {/* Footer Navigasi Soal Docked */}
              <div className="flex items-center justify-between gap-2.5 border-t border-slate-100 bg-[#FAFAFB]/80 px-4 py-3 sm:gap-3 sm:px-7 sm:py-3.5">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 text-[13px] font-semibold text-ink transition-colors hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 sm:h-10 sm:px-4"
                >
                  <ChevronLeft aria-hidden className="size-4" />
                  <span>Sebelumnya</span>
                </button>

                <span className="hidden text-[12px] text-slate-400 sm:inline">
                  Tekan <kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200">A–E</kbd> untuk menjawab cepat
                </span>

                {currentIdx < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#1E293B] sm:h-10 sm:px-5"
                  >
                    <span>Selanjutnya</span>
                    <ChevronRight aria-hidden className="size-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmSubmit(true)}
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#B91C1C] sm:h-10 sm:px-5"
                  >
                    <span>Selesai &amp; Kumpulkan</span>
                  </button>
                )}
              </div>
            </section>

            {/* KANAN: Panel Navigasi Nomor Profesional (Desktop) */}
            <aside className="hidden rounded-2xl border border-slate-200/85 bg-white p-5 shadow-[0_8px_28px_-20px_rgba(15,23,42,0.14)] lg:sticky lg:top-[76px] lg:block">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[13px] font-semibold tracking-[-0.01em] text-ink">Navigasi Soal</h2>
                <span className="rounded-md bg-[#F3F5F9] px-2 py-0.5 text-[11.5px] font-bold text-ink tabular-nums">
                  {answeredCount}/{questions.length}
                </span>
              </div>

              {/* Ringkasan Status 3 Kolom */}
              <div className="mt-3 grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-emerald-50/70 px-2.5 py-2 text-center">
                  <p className="text-[15px] font-bold leading-none text-emerald-700 tabular-nums">{answeredCount}</p>
                  <p className="mt-1 text-[10.5px] font-medium text-emerald-800/80">Terjawab</p>
                </div>
                <div className="rounded-xl bg-amber-50/80 px-2.5 py-2 text-center">
                  <p className="text-[15px] font-bold leading-none text-amber-700 tabular-nums">{flagged.size}</p>
                  <p className="mt-1 text-[10.5px] font-medium text-amber-800/80">Ragu</p>
                </div>
                <div className="rounded-xl bg-slate-100/80 px-2.5 py-2 text-center">
                  <p className="text-[15px] font-bold leading-none text-slate-700 tabular-nums">{unansweredCount}</p>
                  <p className="mt-1 text-[10.5px] font-medium text-slate-500">Belum</p>
                </div>
              </div>

              {/* Grid Nomor 5 Kolom */}
              <div className="-mx-1.5 mt-3 grid max-h-[360px] grid-cols-5 gap-2 overflow-y-auto p-1.5">
                {questions.map((q, idx) => {
                  const isAns = Boolean(answers[q.id]?.selected);
                  const isFlg = flagged.has(q.id);
                  const isCur = idx === currentIdx;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIdx(idx)}
                      className={`h-9 rounded-lg border text-[12.5px] font-bold tabular-nums transition-all ${
                        isFlg
                          ? "border-amber-400 bg-amber-400 text-amber-950"
                          : isAns
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-slate-200/90 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50"
                      } ${isCur ? "ring-2 ring-[#DC2626] ring-offset-2 ring-offset-white" : ""}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {/* Footer Pintasan */}
              <div className="mt-4 border-t border-slate-100 pt-3 text-[11px] text-slate-400">
                Pintasan: <span className="font-mono font-semibold text-slate-600">A–E</span> pilih ·{" "}
                <span className="font-mono font-semibold text-slate-600">←/→</span> pindah ·{" "}
                <span className="font-mono font-semibold text-slate-600">R</span> ragu
              </div>
            </aside>
          </div>
        </div>

        {/* Tombol Floating Navigasi Soal khusus Mobile */}
        <div className="fixed inset-x-0 bottom-4 z-30 flex justify-center px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-[13px] font-semibold text-white shadow-xl"
          >
            <LayoutGrid aria-hidden className="size-4 text-red-400" />
            Daftar Nomor ({answeredCount}/{questions.length})
          </button>
        </div>

        {/* Drawer Navigasi Nomor Mobile */}
        {mobileNavOpen && (
          <div
            className="fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-xs lg:hidden"
            onClick={() => setMobileNavOpen(false)}
          >
            <div
              className="max-h-[80vh] w-full overflow-y-auto rounded-t-[28px] bg-white p-5 shadow-2xl"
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
                      } ${isCur ? "ring-2 ring-[#DC2626] ring-offset-2" : ""}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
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
                  disabled={submitting}
                  onClick={() => void handleSubmit()}
                  className="h-10 rounded-xl bg-[#DC2626] px-5 text-[13px] font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-50"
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
    const { attempt, questions: fullQuestions, leaderboard, isFullSkd } = result;
    const maxTotalScore = fullQuestions.length * 5;
    const accuracyPct = maxTotalScore > 0 ? Math.round((attempt.scoreTotal / maxTotalScore) * 100) : 0;
    const wrongCount = fullQuestions.filter((q) => (attempt.answers[q.id]?.score ?? 0) < 5).length;

    const twkMax = fullQuestions.filter((q) => q.category === "TWK").length * 5;
    const tiuMax = fullQuestions.filter((q) => q.category === "TIU").length * 5;
    const tkpMax = fullQuestions.filter((q) => q.category === "TKP").length * 5;

    const filteredReview = fullQuestions.filter((q) => {
      const a = attempt.answers[q.id];
      if (reviewFilter === "WRONG") return (a?.score ?? 0) < 5;
      if (reviewFilter === "TWK" || reviewFilter === "TIU" || reviewFilter === "TKP") return q.category === reviewFilter;
      return true;
    });

    const shownLeaderboard =
      rankScope === "INSTANSI" && attempt.instansiSlug
        ? leaderboard.filter((r) => r.instansiSlug === attempt.instansiSlug)
        : leaderboard;

    const myRankIdx = shownLeaderboard.findIndex((r) => r.id === attempt.id);
    const correctCount = fullQuestions.length - wrongCount;
    const ringRadius = 54;
    const ringCircumference = 2 * Math.PI * ringRadius;
    const ringDashOffset = ringCircumference * (1 - Math.min(100, Math.max(0, accuracyPct)) / 100);

    const skdSubCards = [
      {
        code: "TWK",
        name: "Wawasan Kebangsaan",
        score: attempt.scoreTwk,
        max: twkMax || 150,
        pgLabel: isFullSkd ? "PG 65" : `Maks ${twkMax}`,
        passed: isFullSkd ? attempt.scoreTwk >= 65 : twkMax > 0 ? attempt.scoreTwk / twkMax >= 0.43 : true,
      },
      {
        code: "TIU",
        name: "Intelegensia Umum",
        score: attempt.scoreTiu,
        max: tiuMax || 175,
        pgLabel: isFullSkd ? "PG 80" : `Maks ${tiuMax}`,
        passed: isFullSkd ? attempt.scoreTiu >= 80 : tiuMax > 0 ? attempt.scoreTiu / tiuMax >= 0.45 : true,
      },
      {
        code: "TKP",
        name: "Karakteristik Pribadi",
        score: attempt.scoreTkp,
        max: tkpMax || 225,
        pgLabel: isFullSkd ? "PG 166" : `Maks ${tkpMax}`,
        passed: isFullSkd ? attempt.scoreTkp >= 166 : tkpMax > 0 ? attempt.scoreTkp / tkpMax >= 0.73 : true,
      },
    ];

    return (
      <div
        className="flex min-h-dvh select-none flex-col bg-[#F3F5F9] text-[#0F172A] print:hidden"
        style={{ WebkitTouchCallout: "none" }}
      >
        {copyBlockedNotice && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#0F172A] px-4 py-2 text-[12.5px] font-medium text-white shadow-lg ring-1 ring-white/15 lg:bottom-6"
          >
            Menyalin soal &amp; klik kanan dinonaktifkan selama ujian berlangsung.
          </div>
        )}
        {/* Topbar Hasil */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-[1120px] items-center justify-between gap-4 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <Link
                href="/tryout"
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12.5px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-ink"
              >
                <ArrowLeft aria-hidden className="size-3.5" />
                <span>Katalog Tryout</span>
              </Link>
              <span aria-hidden className="hidden h-4 w-px bg-slate-200 sm:inline-block" />
              <span className="hidden text-[12.5px] font-semibold text-ink sm:inline">
                Hasil Simulasi CAT
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/tryout"
                className="hidden h-8 items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3 text-[12px] font-semibold text-ink transition-colors hover:bg-slate-50 sm:inline-flex"
              >
                <span>Tryout Lain</span>
              </Link>
              <Link
                href="/dashboard?tab=riwayat"
                className="inline-flex h-8 items-center rounded-full bg-[#0F172A] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#1E293B]"
              >
                Dashboard
              </Link>
            </div>
          </div>
        </header>

        <div className="mx-auto w-full max-w-[1120px] flex-1 space-y-6 px-4 pb-12 pt-6 sm:px-6">
          {/* 1. Unified Clean Scorecard Hero (White Bento + Circular Score Ring) */}
          <section className="overflow-hidden rounded-[24px] border border-slate-200/80 bg-white shadow-[0_10px_32px_-24px_rgba(15,23,42,0.16)]">
            <div className="grid grid-cols-1 md:grid-cols-[1fr_260px]">
              {/* Kiri: Status, Judul, 3 Sub-tes, dan Aksi */}
              <div className="flex flex-col justify-between p-6 sm:p-7">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-[11.5px] font-semibold">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 ${
                        attempt.passedPg
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-red-50 text-[#DC2626]"
                      }`}
                    >
                      {attempt.passedPg ? <CheckCircle2 className="size-3.5" /> : <XCircle className="size-3.5" />}
                      {attempt.passedPg ? "Lolos Passing Grade" : "Belum Lolos PG"}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="text-slate-500">{attempt.isFirstAttempt ? "First Attempt" : "Retake"}</span>
                    <span className="text-slate-300">·</span>
                    <span className="inline-flex items-center gap-1 font-mono text-slate-500 tabular-nums">
                      <Clock aria-hidden className="size-3" />
                      {fmtClock(attempt.durationSec)}
                    </span>
                    {myRankIdx >= 0 && (
                      <>
                        <span className="text-slate-300">·</span>
                        <span className="inline-flex items-center gap-1 text-ink tabular-nums">
                          <Trophy aria-hidden className="size-3 text-amber-500" />
                          Rank #{myRankIdx + 1}
                        </span>
                      </>
                    )}
                  </div>

                  <h1 className="mt-2.5 text-[21px] font-semibold leading-snug tracking-[-0.025em] text-ink sm:text-[24px]">
                    {pkg.title}
                  </h1>

                  {/* 3 Sub-Tes Ringkas & Selaras */}
                  {isSkb ? (
                    <div className="mt-5 grid grid-cols-3 gap-2 border-t border-slate-100 pt-5 sm:gap-3">
                      <div>
                        <p className="text-[11px] font-medium text-slate-400">Skor SKB CAT</p>
                        <p className="mt-1 text-[19px] font-bold text-ink tabular-nums sm:text-[22px]">
                          {attempt.scoreSkb ?? attempt.scoreTotal}
                          <span className="ml-1 text-[12px] font-normal text-slate-400">/{maxTotalScore}</span>
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-medium text-slate-400">Skala 100</p>
                        <p className="mt-1 text-[19px] font-bold text-ink tabular-nums sm:text-[22px]">
                          {maxTotalScore > 0 ? (((attempt.scoreSkb ?? attempt.scoreTotal) / maxTotalScore) * 100).toFixed(1) : "0.0"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-medium text-slate-400">Kontribusi 60%</p>
                        <p className="mt-1 text-[19px] font-bold text-emerald-700 tabular-nums sm:text-[22px]">
                          {maxTotalScore > 0 ? (((attempt.scoreSkb ?? attempt.scoreTotal) / maxTotalScore) * 60).toFixed(1) : "0.0"}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-5 grid grid-cols-3 gap-2.5 border-t border-slate-100 pt-5 sm:gap-4">
                      {skdSubCards.map((s) => {
                        const pct = s.max > 0 ? Math.min(100, Math.round((s.score / s.max) * 100)) : 0;
                        return (
                          <div key={s.code}>
                            <div className="flex items-center justify-between text-[11px] sm:text-[11.5px]">
                              <span className="font-semibold text-ink">{s.code}</span>
                              <span className="text-slate-400 tabular-nums">{s.pgLabel}</span>
                            </div>
                            <p className="mt-1 text-[19px] font-bold leading-none text-ink tabular-nums sm:text-[22px]">
                              {s.score}
                            </p>
                            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={`h-full rounded-full ${s.passed ? "bg-emerald-500" : "bg-[#DC2626]"}`}
                                style={{ width: `${Math.max(4, pct)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Bar Aksi Rapi */}
                <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-5">
                  <Link
                    href={`/dashboard/riwayat/${attempt.id}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#1E293B]"
                  >
                    <Award aria-hidden className="size-3.5" />
                    <span>Rapor &amp; Sertifikat</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => downloadScoreCardPng(attempt, pkg.title, fullQuestions.length)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 text-[12.5px] font-semibold text-ink transition-colors hover:border-slate-300 hover:bg-slate-50"
                  >
                    <Download aria-hidden className="size-3.5 text-slate-500" />
                    <span>Unduh PNG</span>
                  </button>
                  <Link
                    href={`/dashboard/riwayat/${result.attempt.id}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 text-[12.5px] font-semibold text-ink transition-colors hover:border-slate-300 hover:bg-slate-50"
                  >
                    <FileCheck2 aria-hidden className="size-3.5 text-emerald-600" />
                    <span>Rapor &amp; Sertifikat</span>
                  </Link>
                  <Link
                    href="/dashboard?tab=buku-salah"
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 text-[12.5px] font-semibold text-ink transition-colors hover:border-slate-300 hover:bg-slate-50"
                  >
                    <BookmarkCheck aria-hidden className="size-3.5 text-[#DC2626]" />
                    <span>Buku Salah</span>
                  </Link>
                </div>
              </div>

              {/* Kanan: Circular Score Ring Focal Point */}
              <div className="flex flex-col items-center justify-center border-t border-slate-100 bg-[#FAFAFB] px-6 py-6 md:border-l md:border-t-0">
                <div className="relative flex size-36 items-center justify-center">
                  <svg viewBox="0 0 128 128" className="size-full -rotate-90">
                    <circle
                      cx="64"
                      cy="64"
                      r={ringRadius}
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="9"
                    />
                    <circle
                      cx="64"
                      cy="64"
                      r={ringRadius}
                      fill="none"
                      stroke={attempt.passedPg ? "#10B981" : "#DC2626"}
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringDashOffset}
                      className="transition-all duration-700"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                      Skor
                    </span>
                    <span className="text-[32px] font-bold leading-none tracking-[-0.04em] text-ink tabular-nums">
                      {attempt.scoreTotal}
                    </span>
                    <span className="mt-0.5 text-[11px] font-medium text-slate-400 tabular-nums">
                      dari {maxTotalScore}
                    </span>
                  </div>
                </div>
                <p className="mt-3 text-[12.5px] font-semibold text-ink tabular-nums">
                  Akurasi {accuracyPct}%
                </p>
                <p className="text-[11.5px] text-slate-400 tabular-nums">
                  {correctCount}/{fullQuestions.length} soal tepat
                </p>
              </div>
            </div>
          </section>

          {/* 2. Clean Underline Tab Navigation */}
          <div className="flex items-center gap-6 border-b border-slate-200/90">
            <button
              type="button"
              onClick={() => setResultTab("diagnosis")}
              className={`-mb-px inline-flex items-center gap-2 border-b-2 pb-3 text-[13.5px] font-semibold transition-colors ${
                resultTab === "diagnosis"
                  ? "border-[#0F172A] text-ink"
                  : "border-transparent text-slate-500 hover:text-ink"
              }`}
            >
              <BarChart3 aria-hidden className="size-4" />
              <span>Diagnosis</span>
            </button>
            <button
              type="button"
              onClick={() => setResultTab("review")}
              className={`-mb-px inline-flex items-center gap-2 border-b-2 pb-3 text-[13.5px] font-semibold transition-colors ${
                resultTab === "review"
                  ? "border-[#0F172A] text-ink"
                  : "border-transparent text-slate-500 hover:text-ink"
              }`}
            >
              <ShieldCheck aria-hidden className="size-4" />
              <span>Pembahasan</span>
              <span className="rounded-md bg-slate-200/70 px-1.5 py-0.5 text-[11px] font-bold text-slate-700 tabular-nums">
                {fullQuestions.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setResultTab("ranking")}
              className={`-mb-px inline-flex items-center gap-2 border-b-2 pb-3 text-[13.5px] font-semibold transition-colors ${
                resultTab === "ranking"
                  ? "border-[#0F172A] text-ink"
                  : "border-transparent text-slate-500 hover:text-ink"
              }`}
            >
              <Trophy aria-hidden className="size-4" />
              <span>Peringkat</span>
              <span className="rounded-md bg-slate-200/70 px-1.5 py-0.5 text-[11px] font-bold text-slate-700 tabular-nums">
                {leaderboard.length}
              </span>
            </button>
          </div>

          {reportMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[13px] font-medium text-emerald-800">
              {reportMsg}
            </div>
          )}

          {/* TAB 1: DIAGNOSIS & KARTU SKOR */}
          {resultTab === "diagnosis" && (
            <ExamDiagnosisPanel attempt={attempt} questions={fullQuestions} pkgTitle={pkg.title} />
          )}

          {/* TAB 2: PEMBAHASAN & KUNCI */}
          {resultTab === "review" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {(isSkb
                    ? (["ALL", "WRONG"] as const)
                    : (["ALL", "WRONG", "TWK", "TIU", "TKP"] as const)
                  ).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setReviewFilter(f)}
                      className={`h-8 rounded-lg border px-3 text-[12px] font-semibold transition-colors ${
                        reviewFilter === f
                          ? "border-[#0F172A] bg-[#0F172A] text-white"
                          : "border-slate-200/85 bg-white text-slate-600 hover:border-slate-300 hover:text-ink"
                      }`}
                    >
                      {f === "ALL" ? `Semua (${fullQuestions.length})` : f === "WRONG" ? `Perlu Evaluasi (${wrongCount})` : f}
                    </button>
                  ))}
                </div>
                <span className="text-[12px] text-slate-400 tabular-nums">
                  Menampilkan {filteredReview.length} soal
                </span>
              </div>

              {filteredReview.map((q, i) => {
                const userAns = attempt.answers[q.id];
                const isSaved = bookmarked.has(q.id);
                const gotFull = (userAns?.score ?? 0) === 5;
                return (
                  <article
                    key={q.id}
                    className="overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-[0_6px_22px_-18px_rgba(15,23,42,0.12)]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-[#FAFAFB]/75 px-5 py-3">
                      <div className="flex flex-wrap items-center gap-2 text-[12px] font-semibold">
                        <span className="text-ink tabular-nums">Soal #{i + 1}</span>
                        <span className="rounded-md bg-red-50 px-2 py-0.5 text-[11px] font-bold text-[#DC2626]">
                          {q.category}
                        </span>
                        <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200/70">
                          {q.subTopic}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                            gotFull ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          +{userAns?.score ?? 0} poin
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            saveMistakesToLocal(
                              [{ question: q, lastSelected: userAns?.selected ?? null, savedAt: new Date().toISOString() }],
                              storageScope,
                            );
                            setBookmarked((s) => new Set(s).add(q.id));
                          }}
                          className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11.5px] font-semibold transition-colors ${
                            isSaved
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-slate-200/80 bg-white text-slate-600 hover:border-slate-300 hover:text-ink"
                          }`}
                        >
                          {isSaved ? <BookmarkCheck className="size-3.5" /> : <Bookmark className="size-3.5" />}
                          <span>{isSaved ? "Tersimpan" : "Buku Salah"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setReportTargetId(q.id);
                            setReportReason("");
                          }}
                          title="Laporkan kendala soal"
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200/80 bg-white px-2.5 text-[11.5px] font-medium text-slate-500 transition-colors hover:border-red-200 hover:text-[#DC2626]"
                        >
                          <HelpCircle className="size-3.5" />
                          <span className="hidden sm:inline">Laporkan</span>
                        </button>
                      </div>
                    </div>

                    <div className="p-5">
                      <div className="text-[14.5px] leading-relaxed text-ink">
                        <QuestionContent text={q.stem} imageUrl={q.imageUrl} />
                      </div>

                      <ul className="mt-4 space-y-2">
                        {q.options.map((opt) => {
                          const isUserPick = userAns?.selected === opt.key;
                          const isBest = opt.score === 5;
                          return (
                            <li
                              key={opt.key}
                              className={`rounded-xl border px-3.5 py-2.5 text-[13px] ${
                                isBest
                                  ? "border-emerald-300 bg-emerald-50/60"
                                  : isUserPick
                                    ? "border-red-200 bg-red-50/60"
                                    : "border-slate-100 bg-[#FAFAFB]"
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-2.5">
                                  <span
                                    className={`mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded text-[11px] font-bold ${
                                      isBest
                                        ? "bg-emerald-600 text-white"
                                        : isUserPick
                                          ? "bg-[#DC2626] text-white"
                                          : "bg-white text-slate-600 ring-1 ring-slate-200"
                                    }`}
                                  >
                                    {opt.key}
                                  </span>
                                  <QuestionContent text={opt.text} />
                                </div>
                                <span className="shrink-0 rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-slate-700 ring-1 ring-slate-200/80 tabular-nums">
                                  +{opt.score}{isUserPick ? " · Pilihanmu" : ""}
                                </span>
                              </div>
                              {opt.rationale && <p className="mt-1 pl-7 text-[12px] text-slate-500">{opt.rationale}</p>}
                            </li>
                          );
                        })}
                      </ul>

                      <div className="mt-4 rounded-xl border border-slate-200/75 bg-[#F8F9FB] p-4 text-[13px]">
                        <p className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-slate-500">Pembahasan</p>
                        <QuestionContent text={q.explanation} className="mt-1.5 text-ink/90" />
                        {q.quickTip && (
                          <div className="mt-2.5 rounded-lg bg-amber-50 px-3 py-2 text-[12.5px] text-amber-950">
                            <strong>Trik Cepat:</strong> <QuestionContent text={q.quickTip} className="inline" />
                          </div>
                        )}
                        {q.reference && <p className="mt-2 text-[11.5px] text-slate-400">Ref: {q.reference}</p>}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* TAB 3: PERINGKAT BKN */}
          {resultTab === "ranking" && (
            <section className="overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-[0_6px_22px_-18px_rgba(15,23,42,0.12)]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
                <div>
                  <h2 className="flex items-center gap-2 text-[15px] font-semibold text-ink">
                    <Award aria-hidden className="size-4 text-[#DC2626]" />
                    <span>Peringkat Simulasi (Tie-Breaker)</span>
                  </h2>
                  <p className="mt-0.5 text-[12px] text-slate-400">
                    Lolos PG → Total → TKP → TIU → TWK → Waktu tercepat
                  </p>
                </div>
                <div className="inline-flex rounded-xl bg-[#F3F5F9] p-1 text-[12px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setRankScope("NATIONAL")}
                    className={`rounded-lg px-3 py-1 transition-colors ${
                      rankScope === "NATIONAL" ? "bg-white text-ink shadow-2xs" : "text-slate-500 hover:text-ink"
                    }`}
                  >
                    Nasional
                  </button>
                  <button
                    type="button"
                    disabled={!attempt.instansiSlug}
                    onClick={() => setRankScope("INSTANSI")}
                    className={`rounded-lg px-3 py-1 transition-colors disabled:opacity-40 ${
                      rankScope === "INSTANSI" ? "bg-white text-ink shadow-2xs" : "text-slate-500 hover:text-ink"
                    }`}
                  >
                    Instansi {attempt.instansiNama ? `(${attempt.instansiNama.slice(0, 16)})` : ""}
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="border-b border-slate-100 bg-[#FAFAFB] text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-400">
                    <tr>
                      <th className="py-3 pl-5 pr-3 sm:pl-6">Rank</th>
                      <th className="py-3 pr-3">Peserta</th>
                      <th className="py-3 pr-3">Status</th>
                      {!isSkb && (
                        <>
                          <th className="py-3 pr-3 text-right">TWK</th>
                          <th className="py-3 pr-3 text-right">TIU</th>
                          <th className="py-3 pr-3 text-right">TKP</th>
                        </>
                      )}
                      <th className="py-3 pr-3 text-right">Total</th>
                      <th className="py-3 pl-2 pr-5 text-right sm:pr-6">Waktu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {shownLeaderboard.map((row, idx) => {
                      const isMe = row.id === attempt.id;
                      return (
                        <tr key={row.id} className={isMe ? "bg-red-50/55 font-semibold" : "hover:bg-slate-50/70"}>
                          <td className="py-3 pl-5 pr-3 tabular-nums sm:pl-6">
                            <span
                              className={`inline-flex size-6 items-center justify-center rounded-full text-[11.5px] font-bold ${
                                idx === 0
                                  ? "bg-amber-100 text-amber-800"
                                  : idx === 1
                                    ? "bg-slate-200 text-slate-700"
                                    : idx === 2
                                      ? "bg-orange-100 text-orange-800"
                                      : "text-slate-500"
                              }`}
                            >
                              {idx + 1}
                            </span>
                          </td>
                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-2.5">
                              <UserAvatar
                                name={row.userName}
                                avatarUrl={row.userAvatarUrl ?? (isMe ? defaultUser?.avatarUrl : null)}
                                size="sm"
                                tone={isMe ? "crimson" : "soft"}
                              />
                              <div className="min-w-0">
                                <span className="text-ink">{row.userName}</span>
                                {isMe && (
                                  <span className="ml-1.5 rounded bg-[#DC2626] px-1.5 py-0.5 text-[10px] font-bold text-white">
                                    Kamu
                                  </span>
                                )}
                                {row.instansiNama && (
                                  <span className="block text-[11px] font-normal text-slate-400">{row.instansiNama}</span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-3 pr-3">
                            <span
                              className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                row.passedPg ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-[#DC2626]"
                              }`}
                            >
                              {isSkb ? "Selesai" : row.passedPg ? "Lolos PG" : "Belum PG"}
                            </span>
                          </td>
                          {!isSkb && (
                            <>
                              <td className="py-3 pr-3 text-right text-slate-600 tabular-nums">{row.scoreTwk}</td>
                              <td className="py-3 pr-3 text-right text-slate-600 tabular-nums">{row.scoreTiu}</td>
                              <td className="py-3 pr-3 text-right text-slate-600 tabular-nums">{row.scoreTkp}</td>
                            </>
                          )}
                          <td className="py-3 pr-3 text-right font-bold text-ink tabular-nums">{row.scoreTotal}</td>
                          <td className="py-3 pl-2 pr-5 text-right font-mono text-[12px] text-slate-400 tabular-nums sm:pr-6">
                            {fmtClock(row.durationSec)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

        {/* Modal Laporkan Soal */}
        {reportTargetId && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
            onClick={() => !reportBusy && setReportTargetId(null)}
          >
            <div
              className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-[16px] font-semibold text-ink">Laporkan Kendala Soal</h3>
                  <p className="mt-0.5 text-[12.5px] text-muted">
                    Pilih jenis kendala atau tuliskan catatan untuk tim Editor Bank Soal.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={reportBusy}
                  onClick={() => setReportTargetId(null)}
                  aria-label="Tutup modal"
                  className="rounded-lg p-1 text-muted hover:bg-[#F5F5F7] hover:text-ink"
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="mt-3.5 flex flex-wrap gap-1.5">
                {[
                  "Typo / kesalahan ejaan",
                  "Rumus atau gambar tidak jelas",
                  "Kunci jawaban perlu dicek ulang",
                  "Pembahasan kurang jelas",
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setReportReason(preset)}
                    className={`rounded-lg px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                      reportReason === preset
                        ? "bg-ink text-white"
                        : "bg-[#F5F5F7] text-muted hover:text-ink"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <textarea
                rows={3}
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Jelaskan detail kendala soal (minimal 5 karakter)…"
                className="mt-3 w-full rounded-xl border border-[#EDEDF0] bg-[#FAFAFB] p-3 text-[13px] text-ink placeholder:text-muted focus:border-ink/30 focus:bg-white focus:outline-none"
              />

              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  disabled={reportBusy}
                  onClick={() => setReportTargetId(null)}
                  className="h-9 rounded-xl bg-[#F5F5F7] px-4 text-[13px] font-semibold text-ink hover:bg-[#EDEDF0]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={reportBusy || reportReason.trim().length < 5}
                  onClick={() => void submitReportQuestion()}
                  className="h-9 rounded-xl bg-[#DC2626] px-4 text-[13px] font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-45"
                >
                  {reportBusy ? "Mengirim…" : "Kirim Laporan"}
                </button>
              </div>
            </div>
          </div>
        )}
        </div>
        <ExamFooter />
      </div>
    );
  }

  return null;
}
