import type { BankQuestion, TryoutPackage, JalurKebutuhan } from "@/lib/tryout/taxonomy";
import type { Leaderboards } from "@/lib/tryout/leaderboard";
import type { AttemptRecord } from "@/lib/tryout/runtime";

export type InstansiChoice = { slug: string; nama: string; singkatan: string; logo?: string | null };

/** Komposisi soal untuk layar konfirmasi. Isi soal baru dikirim server setelah ujian dimulai. */
export type QuestionOutline = Pick<BankQuestion, "category" | "subTopic">;

/** Sesi yang sudah berjalan di server, bila peserta pernah menekan Mulai. */
export type ActiveExamSession = { answeredCount: number; mode: "EXAM" | "STUDY"; remainingSec: number };

export type StudyCheckPayload = {
  options: BankQuestion["options"];
  explanation: string;
  quickTip?: string | null;
  reference?: string | null;
};

export type ExamResult = Leaderboards & {
  attempt: AttemptRecord;
  questions: BankQuestion[];
  pgSummary: string;
  isFullSkd: boolean;
};

/** Jatah premium yang terpakai bila paket ini dimulai; null bila tidak memakai jatah. */
export type ExamQuota = { type: "SKD" | "SKB"; total: number; left: number } | null;

export type ExamPhase = "lobby" | "exam" | "result";
export type ExamMode = "EXAM" | "STUDY";
export type ExamPackage = Omit<TryoutPackage, "questionIds">;
export type ExamUser = { name: string; email: string; avatarUrl?: string | null; jalur: JalurKebutuhan; instansiSlug: string } | null;
