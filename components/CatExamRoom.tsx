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
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Flag,
  HelpCircle,
  Keyboard,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Strikethrough,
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
  const [confirmLeave, setConfirmLeave] = useState(false);
  const allowLeaveRef = useRef(false);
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
      window.clearInterval(interval);
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("popstate", onPopState);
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
        className="flex min-h-dvh select-none flex-col bg-[#F7F9FC] text-[#0F172A] print:hidden"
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
                <span className="inline-flex size-5 items-center justify-center rounded-full bg-[#DC2626] font-mono text-[10px] font-bold text-white">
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
              <div className="flex items-center gap-2 rounded-full border border-slate-200/80 bg-[#F8FAFC] py-1 pl-1.5 pr-3">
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
                      {draftAnswered} dari {outline.length} soal terjawab.{" "}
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
                <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-1.5 sm:size-16">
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
                    <span className="text-[#DC2626]">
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
                    <span className="font-mono text-[11.5px] font-semibold text-[#DC2626] tabular-nums">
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
                                st.code === "TKP" ? "text-[#DC2626]" : "text-ink"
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
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-[#F8FAFC] px-3 py-2 text-[12.5px] font-medium text-ink"
                      >
                        <span>{topic}</span>
                        <span className="font-mono text-[11.5px] font-bold text-[#DC2626] tabular-nums">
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
                        ? "border-[#DC2626] bg-red-50/30 ring-2 ring-[#DC2626]/12"
                        : "border-slate-200/85 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[14px] font-semibold text-ink">Simulasi Ketat</span>
                      <span
                        className={`inline-flex size-4 items-center justify-center rounded-full border ${
                          mode === "EXAM" ? "border-[#DC2626] bg-[#DC2626]" : "border-slate-300 bg-white"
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
                    <Clock aria-hidden className="mt-0.5 size-4 shrink-0 text-[#DC2626]" />
                    <span>Timer berjalan otomatis dan mengumpulkan jawaban saat waktu habis.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                    <span>Progres tersimpan otomatis di perangkat bila koneksi terputus.</span>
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
                      <div className="flex items-center justify-between rounded-xl bg-[#F8FAFC] px-3.5 py-2.5 text-[12.5px]">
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
                            className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-[#F8FAFC] pl-3.5 pr-9 text-[13px] font-medium text-ink transition-colors focus:border-ink/40 focus:bg-white focus:outline-none"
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
                          className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-[#F8FAFC] pl-3.5 pr-9 text-[13px] font-medium text-ink transition-colors focus:border-ink/40 focus:bg-white focus:outline-none"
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
                          className="mt-0.5 size-4 shrink-0 accent-[#DC2626]"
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
                    <span className={`font-semibold ${mode === "EXAM" ? "text-[#DC2626]" : "text-emerald-600"}`}>
                      {mode === "EXAM" ? "Simulasi Ketat" : "Belajar Santai"}
                    </span>
                  </div>

                  {/* Tombol Mulai Utama */}
                  <button
                    type="button"
                    onClick={() => void beginExam()}
                    disabled={starting}
                    className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#DC2626] px-6 text-[14px] font-semibold text-white shadow-[0_14px_28px_-12px_rgba(220,38,38,0.65)] transition-all hover:bg-[#B91C1C] active:scale-[0.99] disabled:opacity-60"
                  >
                    <Play aria-hidden className="size-4 fill-current" />
                    <span>{starting ? "Menyiapkan soal…" : startLabel}</span>
                  </button>
                  <p className="mt-2.5 text-center text-[11.5px] text-muted">
                    {activeSession ? "Waktu mengikuti jam mulai di server." : "Waktu langsung berjalan begitu tombol ditekan."}
                  </p>
                  {startError && (
                    <p role="alert" className="mt-2.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-center text-[12.5px] text-[#B91C1C]">
                      {startError}
                    </p>
                  )}
                </div>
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
                <circle cx="15" cy="15" r="1.7" fill="#DC2626" />
              </svg>
              <span
                className={`shrink-0 font-mono text-[11px] font-bold uppercase tracking-[0.1em] ${
                  mode === "EXAM" ? "text-[#DC2626]" : "text-emerald-600"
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
              <div className="hidden items-center rounded-lg border border-slate-200/80 bg-[#F8FAFC] p-0.5 sm:inline-flex">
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
                    ? "border-red-200 bg-red-50 text-[#DC2626]"
                    : isTimeWarning
                      ? "border-amber-200 bg-amber-50 text-amber-800"
                      : "border-slate-200/90 bg-[#F8FAFC] text-ink"
                }`}
              >
                <Clock aria-hidden className="size-3.5" />
                {fmtClock(remainingSec)}
              </div>
              <button
                type="button"
                onClick={() => setConfirmSubmit(true)}
                className="inline-flex h-8 items-center rounded-lg bg-[#0F172A] px-3 text-[12px] font-semibold text-white transition-colors hover:bg-[#1E293B] lg:hidden"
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

        <div className="mx-auto w-full max-w-[1300px] flex-1 space-y-4 px-3.5 pb-24 pt-3.5 sm:px-6 sm:pt-5 lg:pb-8 lg:pt-6">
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
                  <span className="font-mono text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#DC2626]">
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
                                ? "border-[#DC2626] bg-red-50/55 ring-2 ring-[#DC2626]/20"
                                : "border-slate-200/85 bg-white hover:border-slate-300 hover:bg-[#FAFAFB]"
                            }`}
                          >
                            <div className="mb-2 flex items-center justify-between">
                              <span
                                className={`inline-flex size-6 items-center justify-center rounded-lg text-[12px] font-bold transition-colors ${
                                  picked
                                    ? "bg-[#DC2626] text-white"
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
                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0F172A] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#1E293B]"
                  >
                    <span>Selanjutnya</span>
                    <ChevronRight aria-hidden className="size-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmSubmit(true)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#DC2626] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
                  >
                    <span>Selesai &amp; Kumpulkan</span>
                  </button>
                )}
              </div>
            </section>

            {/* KANAN: Panel Konsol Ujian — Jam Digital + Navigasi Soal + Tombol Selesai (Desktop) */}
            <aside className="hidden overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-[0_8px_28px_-20px_rgba(15,23,42,0.12)] lg:sticky lg:top-[76px] lg:block">
              {/* Blok Jam Digital Sisa Waktu */}
              <div
                className={`border-b px-5 py-4 ${
                  isTimeCritical
                    ? "border-red-200 bg-red-50/70"
                    : isTimeWarning
                      ? "border-amber-200 bg-amber-50/70"
                      : "border-slate-100 bg-[#F8FAFC]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                    Sisa Waktu Ujian
                  </span>
                  <span
                    className={`font-mono text-[11px] font-semibold tabular-nums ${
                      isTimeCritical ? "text-[#DC2626]" : isTimeWarning ? "text-amber-700" : "text-muted"
                    }`}
                  >
                    {answeredCount}/{questions.length}
                  </span>
                </div>
                <p
                  className={`mt-1 font-mono text-[30px] font-bold leading-none tracking-[-0.03em] tabular-nums ${
                    isTimeCritical ? "text-[#DC2626]" : isTimeWarning ? "text-amber-900" : "text-ink"
                  }`}
                >
                  {fmtClock(remainingSec)}
                </p>
              </div>

              <div className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[13px] font-semibold tracking-[-0.01em] text-ink">Navigasi Soal</h2>
                  <span className="font-mono text-[11px] text-muted tabular-nums">{progressPct}%</span>
                </div>

                {/* Ringkasan Status 3 Kolom */}
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <div className="rounded-xl bg-emerald-50/70 px-2.5 py-2 text-center">
                    <p className="font-mono text-[15px] font-bold leading-none text-emerald-700 tabular-nums">{answeredCount}</p>
                    <p className="mt-1 text-[10.5px] font-medium text-emerald-800/80">Terjawab</p>
                  </div>
                  <div className="rounded-xl bg-amber-50/80 px-2.5 py-2 text-center">
                    <p className="font-mono text-[15px] font-bold leading-none text-amber-700 tabular-nums">{flagged.size}</p>
                    <p className="mt-1 text-[10.5px] font-medium text-amber-800/80">Ragu</p>
                  </div>
                  <div className="rounded-xl bg-slate-100/80 px-2.5 py-2 text-center">
                    <p className="font-mono text-[15px] font-bold leading-none text-slate-700 tabular-nums">{unansweredCount}</p>
                    <p className="mt-1 text-[10.5px] font-medium text-slate-500">Belum</p>
                  </div>
                </div>

                {/* Grid Nomor 5 Kolom */}
                <div className="-mx-1.5 mt-3 grid max-h-[300px] grid-cols-5 gap-2 overflow-y-auto p-1.5">
                  {questions.map((q, idx) => {
                    const isAns = Boolean(answers[q.id]?.selected);
                    const isFlg = flagged.has(q.id);
                    const isCur = idx === currentIdx;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setCurrentIdx(idx)}
                        className={`h-9 rounded-lg border font-mono text-[12px] font-bold tabular-nums transition-all ${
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

                {/* Tombol Selesai di Bawah Navigasi */}
                <button
                  type="button"
                  onClick={() => setConfirmSubmit(true)}
                  className={`mt-4 inline-flex h-10 w-full items-center justify-center rounded-full text-[13px] font-semibold text-white transition-colors ${
                    unansweredCount === 0
                      ? "bg-[#DC2626] hover:bg-[#B91C1C]"
                      : "bg-[#0F172A] hover:bg-[#1E293B]"
                  }`}
                >
                  Selesai &amp; Kumpulkan
                </button>

                {/* Footer Pintasan */}
                <div className="mt-3 text-center text-[11px] text-slate-400">
                  <span className="font-mono font-semibold text-slate-600">A–E</span> pilih ·{" "}
                  <span className="font-mono font-semibold text-slate-600">←/→</span> pindah ·{" "}
                  <span className="font-mono font-semibold text-slate-600">R</span> ragu
                </div>
              </div>
            </aside>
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
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-3 text-[12.5px] font-semibold text-white shadow-sm"
          >
            <LayoutGrid aria-hidden className="size-3.5 text-red-400" />
            <span className="truncate">Nomor ({answeredCount}/{questions.length})</span>
          </button>
          {currentIdx < questions.length - 1 ? (
            <button
              type="button"
              onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
              className="inline-flex h-10 items-center justify-center gap-1 rounded-xl bg-[#DC2626] px-3.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
            >
              <span>Lanjut</span>
              <ChevronRight aria-hidden className="size-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmSubmit(true)}
              className="inline-flex h-10 items-center justify-center gap-1 rounded-xl bg-[#DC2626] px-3.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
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
                    Waktu ujian tetap berjalan di server meski halaman ditutup. Jawaban yang sudah dipilih ({answeredCount}/{questions.length}) tersimpan otomatis.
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
                  className="inline-flex h-10 items-center rounded-full bg-[#0F172A] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#1E293B]"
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
        pgVal: 65,
        pgLabel: isFullSkd ? "PG 65" : `Maks ${twkMax}`,
        passed: isFullSkd ? attempt.scoreTwk >= 65 : twkMax > 0 ? attempt.scoreTwk / twkMax >= 0.43 : true,
      },
      {
        code: "TIU",
        name: "Intelegensia Umum",
        score: attempt.scoreTiu,
        max: tiuMax || 175,
        pgVal: 80,
        pgLabel: isFullSkd ? "PG 80" : `Maks ${tiuMax}`,
        passed: isFullSkd ? attempt.scoreTiu >= 80 : tiuMax > 0 ? attempt.scoreTiu / tiuMax >= 0.45 : true,
      },
      {
        code: "TKP",
        name: "Karakteristik Pribadi",
        score: attempt.scoreTkp,
        max: tkpMax || 225,
        pgVal: 166,
        pgLabel: isFullSkd ? "PG 166" : `Maks ${tkpMax}`,
        passed: isFullSkd ? attempt.scoreTkp >= 166 : tkpMax > 0 ? attempt.scoreTkp / tkpMax >= 0.73 : true,
      },
    ];

    const pkgIconSrc = isSkb
      ? "/tryout/icon-skb.webp"
      : pkg.isScheduled
        ? "/tryout/icon-nasional.webp"
        : pkg.isFree
          ? "/tryout/icon-starter.webp"
          : "/tryout/icon-hots.webp";

    return (
      <div
        className="flex min-h-dvh select-none flex-col bg-[#F7F9FC] text-[#0F172A] print:hidden"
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

        {/* 1. TOPBAR RESMI + STEPPER TAHAP 3 AKTIF */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
            <Link
              href="/tryout"
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12.5px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-ink"
            >
              <ArrowLeft aria-hidden className="size-3.5" />
              <span>Daftar Tryout</span>
            </Link>

            <ol aria-label="Tahapan ujian" className="hidden items-center gap-3 text-[12px] md:flex">
              <li className="flex items-center gap-1.5 text-emerald-600">
                <CheckCircle2 aria-hidden className="size-4" />
                <span>Konfirmasi</span>
              </li>
              <span aria-hidden className="h-px w-6 bg-emerald-200" />
              <li className="flex items-center gap-1.5 text-emerald-600">
                <CheckCircle2 aria-hidden className="size-4" />
                <span>Ruang CAT</span>
              </li>
              <span aria-hidden className="h-px w-6 bg-slate-200" />
              <li className="flex items-center gap-2 font-semibold text-ink">
                <span className="inline-flex size-5 items-center justify-center rounded-full bg-[#DC2626] font-mono text-[10px] font-bold text-white">
                  3
                </span>
                <span>Rapor &amp; Pembahasan</span>
              </li>
            </ol>

            <div className="flex items-center gap-2">
              <Link
                href="/tryout"
                className="hidden h-8 items-center rounded-full border border-slate-200 bg-white px-3.5 text-[12px] font-semibold text-ink transition-colors hover:bg-slate-50 sm:inline-flex"
              >
                Tryout Lain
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

        {/* 2. FRAMED EDITORIAL SCORE HERO + TABS */}
        <div className="mx-auto w-full max-w-[1200px] flex-1 space-y-6 px-4 pb-16 pt-6 sm:px-6">
          <section className="overflow-hidden rounded-[26px] border border-slate-200/85 bg-white shadow-[0_18px_46px_-30px_rgba(15,23,42,0.16)]">
            <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_0.65fr]">
              {/* Kiri: Identitas Paket, 3 Kartu Metrik Rapi, dan Tombol Aksi */}
              <div
                className="flex flex-col justify-between p-6 sm:p-8"
                style={{
                  background:
                    "radial-gradient(60% 95% at 96% 8%, rgba(219, 234, 254, 0.52) 0%, transparent 68%), radial-gradient(45% 85% at 4% 100%, rgba(254, 226, 226, 0.28) 0%, transparent 65%), linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 100%)",
                }}
              >
                <div>
                  <div className="flex items-start gap-4">
                    <div className="flex size-13 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-2xs">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={pkgIconSrc} alt="" width={44} height={44} className="size-full object-contain" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em]">
                        <span
                          className={`inline-flex items-center gap-1 ${
                            isSkb || attempt.passedPg ? "text-emerald-600" : "text-[#DC2626]"
                          }`}
                        >
                          {isSkb || attempt.passedPg ? (
                            <CheckCircle2 className="size-3.5" />
                          ) : (
                            <XCircle className="size-3.5" />
                          )}
                          {isSkb
                            ? "Simulasi SKB Selesai"
                            : attempt.passedPg
                              ? "Lolos Passing Grade"
                              : "Belum Memenuhi PG"}
                        </span>
                        <span aria-hidden className="text-slate-300">·</span>
                        <span className="text-muted tabular-nums">{fmtClock(attempt.durationSec)}</span>
                        {myRankIdx >= 0 && (
                          <>
                            <span aria-hidden className="text-slate-300">·</span>
                            <span className="text-ink tabular-nums">Rank #{myRankIdx + 1}</span>
                          </>
                        )}
                      </div>
                      <h1 className="mt-1.5 text-[22px] font-semibold leading-[1.2] tracking-[-0.03em] text-ink sm:text-[28px]">
                        {pkg.title}
                      </h1>
                    </div>
                  </div>

                  {/* 3 Micro-Card Metrik yang Solid & Terstruktur */}
                  {isSkb ? (
                    <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-2xs">
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                          Skor SKB CAT
                        </p>
                        <p className="mt-1.5 font-mono text-[22px] font-bold leading-none text-ink tabular-nums">
                          {attempt.scoreSkb ?? attempt.scoreTotal}
                          <span className="ml-1 text-[12px] font-normal text-muted">/ {maxTotalScore}</span>
                        </p>
                      </div>
                      <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-2xs">
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                          Skala 100
                        </p>
                        <p className="mt-1.5 font-mono text-[22px] font-bold leading-none text-ink tabular-nums">
                          {maxTotalScore > 0
                            ? (((attempt.scoreSkb ?? attempt.scoreTotal) / maxTotalScore) * 100).toFixed(1)
                            : "0.0"}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-2xs">
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                          Kontribusi 60%
                        </p>
                        <p className="mt-1.5 font-mono text-[22px] font-bold leading-none text-emerald-600 tabular-nums">
                          {maxTotalScore > 0
                            ? (((attempt.scoreSkb ?? attempt.scoreTotal) / maxTotalScore) * 60).toFixed(1)
                            : "0.0"}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {skdSubCards.map((s) => {
                        const pct = s.max > 0 ? Math.min(100, Math.round((s.score / s.max) * 100)) : 0;
                        const diff = s.score - s.pgVal;
                        return (
                          <div
                            key={s.code}
                            className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-2xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-ink">
                                {s.code}
                              </span>
                              <span
                                className={`font-mono text-[10.5px] font-semibold tabular-nums ${
                                  s.passed ? "text-emerald-600" : "text-[#DC2626]"
                                }`}
                              >
                                {isFullSkd ? (diff >= 0 ? `+${diff} PG` : `${diff} PG`) : s.pgLabel}
                              </span>
                            </div>
                            <p className="mt-1.5 font-mono text-[22px] font-bold leading-none text-ink tabular-nums">
                              {s.score}
                              <span className="ml-1 text-[11.5px] font-normal text-muted">/ {s.max}</span>
                            </p>
                            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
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
                <div className="mt-6 flex flex-wrap items-center gap-2">
                  <Link
                    href={`/dashboard/riwayat/${attempt.id}`}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-[#DC2626] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
                  >
                    <Award aria-hidden className="size-4" />
                    <span>Rapor &amp; Sertifikat</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => downloadScoreCardPng(attempt, pkg.title, fullQuestions.length)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-[13px] font-semibold text-ink transition-colors hover:bg-slate-50"
                  >
                    <Download aria-hidden className="size-3.5 text-muted" />
                    <span>Unduh PNG</span>
                  </button>
                  <Link
                    href="/dashboard?tab=buku-salah"
                    className="inline-flex h-10 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-[13px] font-semibold text-ink transition-colors hover:bg-slate-50"
                  >
                    <BookmarkCheck aria-hidden className="size-3.5 text-[#DC2626]" />
                    <span>Buku Salah</span>
                  </Link>
                </div>
              </div>

              {/* Kanan: Focal Ring Skor Tunggal yang Proporsional */}
              <div className="flex flex-col items-center justify-center border-t border-slate-200/75 bg-white px-6 py-7 lg:border-l lg:border-t-0">
                <div className="relative flex size-40 items-center justify-center">
                  <svg viewBox="0 0 128 128" className="size-full -rotate-90">
                    <circle cx="64" cy="64" r={ringRadius} fill="none" stroke="#F1F5F9" strokeWidth="9" />
                    <circle
                      cx="64"
                      cy="64"
                      r={ringRadius}
                      fill="none"
                      stroke={isSkb || attempt.passedPg ? "#10B981" : "#DC2626"}
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringDashOffset}
                      className="transition-all duration-700"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted">
                      Skor Total
                    </span>
                    <span className="mt-0.5 font-mono text-[36px] font-bold leading-none tracking-[-0.04em] text-ink tabular-nums">
                      {attempt.scoreTotal}
                    </span>
                    <span className="mt-1 font-mono text-[11px] font-medium text-muted tabular-nums">
                      dari {maxTotalScore}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-3 text-[12.5px]">
                  <span className="font-semibold text-ink tabular-nums">Akurasi {accuracyPct}%</span>
                  <span aria-hidden className="text-slate-300">·</span>
                  <span className="text-muted tabular-nums">
                    {correctCount}/{fullQuestions.length} tepat
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* 3. KONTEN TABS (Segmented Pill Navigation) */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-full border border-slate-200/80 bg-white p-1 shadow-2xs">
              <button
                type="button"
                onClick={() => setResultTab("diagnosis")}
                className={`inline-flex h-9 items-center gap-2 rounded-full px-4 text-[13px] font-semibold transition-all ${
                  resultTab === "diagnosis"
                    ? "bg-[#0F172A] text-white shadow-xs"
                    : "text-muted hover:text-ink"
                }`}
              >
                <BarChart3 aria-hidden className="size-3.5" />
                <span>Diagnosis</span>
              </button>
              <button
                type="button"
                onClick={() => setResultTab("review")}
                className={`inline-flex h-9 items-center gap-2 rounded-full px-4 text-[13px] font-semibold transition-all ${
                  resultTab === "review"
                    ? "bg-[#0F172A] text-white shadow-xs"
                    : "text-muted hover:text-ink"
                }`}
              >
                <ShieldCheck aria-hidden className="size-3.5" />
                <span>Pembahasan</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    resultTab === "review" ? "text-white/75" : "text-muted"
                  }`}
                >
                  {fullQuestions.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setResultTab("ranking")}
                className={`inline-flex h-9 items-center gap-2 rounded-full px-4 text-[13px] font-semibold transition-all ${
                  resultTab === "ranking"
                    ? "bg-[#0F172A] text-white shadow-xs"
                    : "text-muted hover:text-ink"
                }`}
              >
                <Trophy aria-hidden className="size-3.5" />
                <span>Peringkat</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    resultTab === "ranking" ? "text-white/75" : "text-muted"
                  }`}
                >
                  {leaderboard.length}
                </span>
              </button>
            </div>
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
                      className={`h-8 rounded-full border px-3.5 text-[12px] font-semibold transition-colors ${
                        reviewFilter === f
                          ? "border-[#0F172A] bg-[#0F172A] text-white"
                          : "border-slate-200/85 bg-white text-muted hover:border-slate-300 hover:text-ink"
                      }`}
                    >
                      {f === "ALL" ? `Semua (${fullQuestions.length})` : f === "WRONG" ? `Perlu Evaluasi (${wrongCount})` : f}
                    </button>
                  ))}
                </div>
                <span className="font-mono text-[11.5px] text-muted tabular-nums">
                  {filteredReview.length} soal ditampilkan
                </span>
              </div>

              {filteredReview.map((q, i) => {
                const userAns = attempt.answers[q.id];
                const isSaved = bookmarked.has(q.id);
                const gotFull = (userAns?.score ?? 0) === 5;
                return (
                  <article
                    key={q.id}
                    className="overflow-hidden rounded-[22px] border border-slate-200/85 bg-white shadow-[0_6px_22px_-18px_rgba(15,23,42,0.1)]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-[#FAFAFB]/80 px-5 py-3.5 sm:px-6">
                      <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
                        <span className="font-mono font-bold text-ink tabular-nums">Soal #{i + 1}</span>
                        <span aria-hidden className="text-slate-300">·</span>
                        <span className="font-mono text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#DC2626]">
                          {q.category}
                        </span>
                        <span aria-hidden className="text-slate-300">·</span>
                        <span className="font-medium text-muted">{q.subTopic}</span>
                        <span aria-hidden className="text-slate-300">·</span>
                        <span
                          className={`font-mono text-[11.5px] font-bold tabular-nums ${
                            gotFull ? "text-emerald-600" : "text-amber-700"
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
                          className={`inline-flex h-8 items-center gap-1 rounded-full border px-3 text-[11.5px] font-semibold transition-colors ${
                            isSaved
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-slate-200 bg-white text-muted hover:border-slate-300 hover:text-ink"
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
                          className="inline-flex h-8 items-center gap-1 rounded-full border border-slate-200 bg-white px-3 text-[11.5px] font-medium text-muted transition-colors hover:border-red-200 hover:text-[#DC2626]"
                        >
                          <HelpCircle className="size-3.5" />
                          <span className="hidden sm:inline">Laporkan</span>
                        </button>
                      </div>
                    </div>

                    <div className="p-5 sm:p-6">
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
                                  ? "border-emerald-300/90 bg-emerald-50/50"
                                  : isUserPick
                                    ? "border-red-200 bg-red-50/50"
                                    : "border-slate-100 bg-[#F8FAFC]"
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-2.5">
                                  <span
                                    className={`mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded font-mono text-[11px] font-bold ${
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
                                <span
                                  className={`shrink-0 font-mono text-[11.5px] font-bold tabular-nums ${
                                    isBest ? "text-emerald-700" : isUserPick ? "text-[#DC2626]" : "text-muted"
                                  }`}
                                >
                                  +{opt.score}{isUserPick ? " · Pilihanmu" : ""}
                                </span>
                              </div>
                              {opt.rationale && <p className="mt-1 pl-7 text-[12px] text-muted">{opt.rationale}</p>}
                            </li>
                          );
                        })}
                      </ul>

                      <div className="mt-4 rounded-2xl border border-slate-200/75 bg-[#F8FAFC] p-4 text-[13px]">
                        <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.1em] text-muted">
                          Pembahasan
                        </p>
                        <QuestionContent text={q.explanation} className="mt-1.5 text-ink/90" />
                        {q.quickTip && (
                          <div className="mt-2.5 rounded-xl border border-amber-200/80 bg-amber-50/80 px-3.5 py-2 text-[12.5px] text-amber-950">
                            <strong>Trik Cepat:</strong> <QuestionContent text={q.quickTip} className="inline" />
                          </div>
                        )}
                        {q.reference && <p className="mt-2 text-[11.5px] text-muted">Ref: {q.reference}</p>}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* TAB 3: PERINGKAT BKN */}
          {resultTab === "ranking" && (
            <section className="overflow-hidden rounded-[24px] border border-slate-200/85 bg-white shadow-[0_12px_32px_-24px_rgba(15,23,42,0.12)]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-5">
                <div>
                  <h2 className="flex items-center gap-2 text-[15.5px] font-semibold tracking-[-0.02em] text-ink">
                    <Trophy aria-hidden className="size-4 text-[#DC2626]" />
                    <span>Peringkat Simulasi (Tie-Breaker BKN)</span>
                  </h2>
                  <p className="mt-0.5 text-[12px] text-muted">
                    Urutan resmi: Lolos PG → Total → TKP → TIU → TWK → Waktu tercepat.
                  </p>
                </div>
                <div className="inline-flex rounded-full border border-slate-200/80 bg-[#F8FAFC] p-1 text-[12px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setRankScope("NATIONAL")}
                    className={`rounded-full px-3.5 py-1 transition-colors ${
                      rankScope === "NATIONAL" ? "bg-[#0F172A] text-white" : "text-muted hover:text-ink"
                    }`}
                  >
                    Nasional
                  </button>
                  <button
                    type="button"
                    disabled={!attempt.instansiSlug}
                    onClick={() => setRankScope("INSTANSI")}
                    className={`rounded-full px-3.5 py-1 transition-colors disabled:opacity-40 ${
                      rankScope === "INSTANSI" ? "bg-[#0F172A] text-white" : "text-muted hover:text-ink"
                    }`}
                  >
                    Instansi {attempt.instansiNama ? `(${attempt.instansiNama.slice(0, 16)})` : ""}
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="border-b border-slate-100 bg-[#F8FAFC] font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted">
                    <tr>
                      <th className="py-3 pl-6 pr-3">Rank</th>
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
                      <th className="py-3 pl-2 pr-6 text-right">Waktu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {shownLeaderboard.map((row, idx) => {
                      const isMe = row.id === attempt.id;
                      return (
                        <tr key={row.id} className={isMe ? "bg-red-50/45 font-semibold" : "hover:bg-slate-50/70"}>
                          <td className="py-3.5 pl-6 pr-3 font-mono text-[12.5px] font-bold tabular-nums">
                            <span className={idx === 0 ? "text-[#DC2626]" : idx < 3 ? "text-ink" : "text-muted"}>
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                          </td>
                          <td className="py-3.5 pr-3">
                            <div className="flex items-center gap-2.5">
                              <UserAvatar
                                name={row.userName}
                                avatarUrl={row.userAvatarUrl ?? (isMe ? defaultUser?.avatarUrl : null)}
                                size="sm"
                                tone={isMe ? "crimson" : "soft"}
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-ink">{row.userName}</span>
                                  {isMe && (
                                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#DC2626]">
                                      · Kamu
                                    </span>
                                  )}
                                </div>
                                {row.instansiNama && (
                                  <span className="block text-[11px] font-normal text-muted">{row.instansiNama}</span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 pr-3">
                            <span
                              className={`font-mono text-[11px] font-semibold uppercase tracking-[0.06em] ${
                                row.passedPg ? "text-emerald-600" : "text-[#DC2626]"
                              }`}
                            >
                              {isSkb ? "Selesai" : row.passedPg ? "Lolos PG" : "Belum PG"}
                            </span>
                          </td>
                          {!isSkb && (
                            <>
                              <td className="py-3.5 pr-3 text-right font-mono text-muted tabular-nums">{row.scoreTwk}</td>
                              <td className="py-3.5 pr-3 text-right font-mono text-muted tabular-nums">{row.scoreTiu}</td>
                              <td className="py-3.5 pr-3 text-right font-mono text-muted tabular-nums">{row.scoreTkp}</td>
                            </>
                          )}
                          <td className="py-3.5 pr-3 text-right font-mono text-[14px] font-bold text-ink tabular-nums">
                            {row.scoreTotal}
                          </td>
                          <td className="py-3.5 pl-2 pr-6 text-right font-mono text-[12px] text-muted tabular-nums">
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
