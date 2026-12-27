export type QuestionCategory = "TWK" | "TIU" | "TKP" | "SKB";
export type Difficulty = "EASY" | "MEDIUM" | "HOTS";
export type ContentStatus = "DRAFT" | "REVIEW" | "PUBLISHED" | "ARCHIVED";
export type JalurKebutuhan = "UMUM" | "CUMLAUDE" | "DISABILITAS" | "PAPUA" | "DIASPORA";

export type QuestionOptionItem = {
  key: "A" | "B" | "C" | "D" | "E";
  text: string;
  score: number;
  imageUrl?: string | null;
  rationale?: string | null; // Khusus TKP: alasan bobot 5..1 per opsi
};

export type BankQuestion = {
  id: string;
  examType: "SKD" | "SKB" | "DRILL";
  category: QuestionCategory;
  subTopic: string;
  difficulty: Difficulty;
  stem: string;
  imageUrl?: string | null;
  options: QuestionOptionItem[];
  explanation: string;
  quickTip?: string | null;
  reference?: string | null;
  skbTags?: string[];
  status: ContentStatus;
  /** Soal latihan publik: kunci dan pembahasannya terbuka untuk siapa saja. Hanya admin yang menandai, dan tidak pernah dirakit ke paket. */
  practice?: boolean;
  createdAt?: string;
  /** Penanda versi: dipakai untuk menolak simpanan yang berangkat dari versi lama. */
  updatedAt?: string;
  /** Catatan admin saat soal dikembalikan ke penulisnya. */
  reviewNote?: string | null;
};

export type SafeQuestion = Omit<BankQuestion, "options" | "explanation" | "quickTip" | "reference" | "reviewNote" | "updatedAt"> & {
  options: Pick<QuestionOptionItem, "key" | "text" | "imageUrl">[];
};

/** Versi soal untuk ruang ujian: tanpa skor opsi, rationale, maupun pembahasan. */
export function toSafeQuestion(q: BankQuestion): SafeQuestion {
  return {
    id: q.id,
    examType: q.examType,
    category: q.category,
    subTopic: q.subTopic,
    difficulty: q.difficulty,
    stem: q.stem,
    imageUrl: q.imageUrl ?? null,
    status: q.status,
    options: q.options.map((o) => ({ key: o.key, text: o.text, imageUrl: o.imageUrl ?? null })),
  };
}

export type TryoutPackage = {
  id: string;
  slug: string;
  title: string;
  description: string;
  examType: "SKD" | "SKB" | "DRILL";
  durationMinutes: number;
  isFree: boolean;
  isScheduled: boolean;
  status: ContentStatus;
  questionIds: string[];
  createdAt?: string;
  /** Jadwal tayang: paket berstatus Tayang baru terlihat peserta setelah waktu ini. */
  publishAt?: string | null;
};

export function isLivePackage(p: Pick<TryoutPackage, "status" | "publishAt">, now = Date.now()): boolean {
  return p.status === "PUBLISHED" && !(p.publishAt && Date.parse(p.publishAt) > now);
}

/** Paket yang boleh dilihat peserta, hanya dengan soal yang sedang tayang. Jumlah soal di semua halaman peserta berasal dari sini. */
export function publicPackages(bank: { packages: TryoutPackage[]; questions: BankQuestion[] }): TryoutPackage[] {
  const live = new Set(bank.questions.filter((q) => q.status === "PUBLISHED").map((q) => q.id));
  return bank.packages
    .filter((p) => isLivePackage(p))
    .map((p) => ({ ...p, questionIds: p.questionIds.filter((id) => live.has(id)) }))
    .filter((p) => p.questionIds.length > 0);
}

/** Paket yang ikut peringkat gabungan: hanya SKD dengan jumlah soal resmi, supaya skornya sebanding. */
export const rankedPackages = (packages: TryoutPackage[]) =>
  packages.filter((p) => p.examType === "SKD" && p.questionIds.length === SKD_COMPOSITION.totalQuestions);

export const SKD_COMPOSITION = {
  TWK: { count: 30, maxScore: 150, pgUmum: 65 },
  TIU: { count: 35, maxScore: 175, pgUmum: 80 },
  TKP: { count: 45, maxScore: 225, pgUmum: 166 },
  totalQuestions: 110,
  totalMaxScore: 550,
  durationNormalMinutes: 100,
  durationNetraMinutes: 130,
} as const;

export const SKB_COMPOSITION = {
  totalQuestions: 100,
  totalMaxScore: 500,
  durationNormalMinutes: 90,
  durationNetraMinutes: 120,
} as const;

/** Tambahan waktu disabilitas netra mengikuti rasio resmi 130/100 menit, juga untuk paket mini. */
export function extendedDurationMinutes(minutes: number): number {
  return Math.round((minutes * SKD_COMPOSITION.durationNetraMinutes) / SKD_COMPOSITION.durationNormalMinutes);
}

export const SUBTOPICS_BY_CATEGORY: Record<QuestionCategory, string[]> = {
  TWK: ["Nasionalisme", "Integritas", "Bela Negara", "Pilar Negara", "Bahasa Negara"],
  TIU: [
    "Verbal — Analogi",
    "Verbal — Penalaran Induktif",
    "Verbal — Silogisme",
    "Verbal — Analitis",
    "Numerik — Berhitung & Pecahan",
    "Numerik — Deret Angka",
    "Numerik — Perbandingan Kuantitatif",
    "Numerik — Soal Cerita",
    "Figural — Analogi",
    "Figural — Penalaran Matriks",
    "Figural — Ketidaksamaan",
    "Figural — Serial",
  ],
  TKP: [
    "Pelayanan Publik",
    "Jejaring Kerja",
    "Sosial Budaya",
    "Teknologi Informasi & Komunikasi",
    "Profesionalisme",
    "Anti-Radikalisme",
  ],
  SKB: [
    "Penelaah Teknis Kebijakan & Administrasi Publik",
    "Hukum & Peraturan Perundang-undangan",
    "Keuangan Negara & APBN",
    "Statistika & Analisis Data",
    "Teknologi Informasi & Keamanan Siber",
    "Kehutanan & Lingkungan",
    "Keimigrasian & Pemasyarakatan",
    "Kesehatan Masyarakat",
    "Pendidikan & Pedagogik",
    "Auditor & Pengawasan (BPKP / BPK / Itjen)",
    "Pertanian, Pangan & Penyuluhan",
    "Kelautan, Perikanan & Pengawasan SDKP",
    "Arsiparis, Pengadministrasi & Pranata Humas",
  ],
};

/** Evaluasi kelulusan Passing Grade SKD sesuai KepmenPANRB No. 674 Tahun 2026. */
export function evaluateSkdPassingGrade(
  jalur: JalurKebutuhan,
  scores: { twk: number; tiu: number; tkp: number },
): { passed: boolean; total: number; summary: string } {
  const total = scores.twk + scores.tiu + scores.tkp;
  if (jalur === "UMUM") {
    const passed = scores.twk >= 65 && scores.tiu >= 80 && scores.tkp >= 166;
    return { passed, total, summary: "Umum: TWK ≥ 65, TIU ≥ 80, TKP ≥ 166" };
  }
  if (jalur === "CUMLAUDE" || jalur === "DIASPORA") {
    const passed = total >= 311 && scores.tiu >= 85;
    return { passed, total, summary: `${jalur === "CUMLAUDE" ? "Cumlaude" : "Diaspora"}: Kumulatif ≥ 311, TIU ≥ 85` };
  }
  // DISABILITAS & PAPUA
  const passed = total >= 286 && scores.tiu >= 60;
  return { passed, total, summary: `${jalur === "DISABILITAS" ? "Disabilitas" : "Putra/Putri Papua"}: Kumulatif ≥ 286, TIU ≥ 60` };
}

export const LEADERBOARD_LIMIT = 50;

export type RankEntry = {
  passedPg: boolean;
  scoreTotal: number;
  scoreTkp: number;
  scoreTiu: number;
  scoreTwk: number;
  durationSec: number;
};

/** Aturan tie-breaker resmi BKN: Lolos PG → Total → TKP → TIU → TWK → Waktu tercepat. */
export function compareBknRank(a: RankEntry, b: RankEntry): number {
  if (a.passedPg !== b.passedPg) return a.passedPg ? -1 : 1;
  if (b.scoreTotal !== a.scoreTotal) return b.scoreTotal - a.scoreTotal;
  if (b.scoreTkp !== a.scoreTkp) return b.scoreTkp - a.scoreTkp;
  if (b.scoreTiu !== a.scoreTiu) return b.scoreTiu - a.scoreTiu;
  if (b.scoreTwk !== a.scoreTwk) return b.scoreTwk - a.scoreTwk;
  return a.durationSec - b.durationSec;
}
