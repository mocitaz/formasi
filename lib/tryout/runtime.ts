import crypto from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { isDbConfigured } from "@/lib/db";
import {
  compareBknRank,
  evaluateSkdPassingGrade,
  type JalurKebutuhan,
} from "./taxonomy";
import { readBankStore } from "./bank";

export type AttemptRecord = {
  id: string;
  packageId: string;
  packageSlug: string;
  packageTitle: string;
  examType?: "SKD" | "SKB" | "DRILL";
  userName: string;
  userEmail: string;
  instansiSlug: string | null;
  instansiNama: string | null;
  jalurKebutuhan: JalurKebutuhan;
  mode: "EXAM" | "STUDY";
  isFirstAttempt: boolean;
  scoreTwk: number;
  scoreTiu: number;
  scoreTkp: number;
  scoreSkb?: number;
  scoreTotal: number;
  passedPg: boolean;
  durationSec: number;
  answers: Record<string, { selected: string | null; score: number; timeSpentSec: number }>;
  submittedAt: string;
};

export type SandboxOrder = {
  id: string;
  orderCode: string;
  userEmail: string;
  userName: string;
  productId: string;
  productName: string;
  tier: "ECERAN" | "SKD_INTENSIF" | "ALL_ACCESS";
  amountIdr: number;
  paymentMethod: string;
  status: "PENDING" | "PAID" | "EXPIRED" | "CANCELLED";
  createdAt: string;
  paidAt: string | null;
};

export type ManagedUser = {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  googleAvatarUrl?: string | null;
  passwordHash?: string; // dipakai di Local Sandbox Auth saat DATABASE_URL belum diatur
  role: "USER" | "EDITOR" | "ADMIN";
  status: "ACTIVE" | "SUSPENDED";
  jalurKebutuhan: JalurKebutuhan;
  jenjang?: string | null;
  prodiSlug?: string | null;
  prodiLabel?: string | null;
  targetInstansiSlug?: string | null;
  targetInstansiNama: string | null;
  activeTier: "FREE" | "ECERAN" | "SKD_INTENSIF" | "ALL_ACCESS";
  attemptsCount: number;
  createdAt: string;
};

export type LocalSessionRecord = {
  tokenHash: string;
  userId: string;
  expiresAt: string;
};

export type VoucherRecord = {
  id: string;
  code: string;
  discountType: "PERCENT" | "FIXED";
  value: number;
  minOrderIdr: number;
  maxUses: number;
  usedCount: number;
  isActive: boolean;
  createdAt: string;
};

export type DashboardAnnouncement = {
  id: string;
  title: string;
  message: string;
  ctaLabel: string;
  ctaHref: string;
  isActive: boolean;
  updatedAt: string;
};

export type AdminAuditLog = {
  id: string;
  actor: string;
  action: string;
  target: string;
  detail: string;
  createdAt: string;
};

type RuntimeStore = {
  attempts: AttemptRecord[];
  orders: SandboxOrder[];
  users: ManagedUser[];
  localSessions: LocalSessionRecord[];
  reports: { id: string; questionId: string; reason: string; createdAt: string; resolved: boolean }[];
  vouchers: VoucherRecord[];
  announcement: DashboardAnnouncement;
  auditLogs: AdminAuditLog[];
};

const RUNTIME_FILE = path.join(process.cwd(), ".data", "tryout-runtime.json");

function seedRuntime(): RuntimeStore {
  const now = new Date().toISOString();
  // Di production (PostgreSQL aktif), jangan pernah menyuntikkan user/order/attempt dummy!
  if (isDbConfigured()) {
    return {
      attempts: [],
      orders: [],
      users: [],
      localSessions: [],
      reports: [],
      vouchers: [],
      announcement: {
        id: "ann-1",
        title: "Tryout Akbar Nasional SKD 2026 #1",
        message: "Simulasi CAT 110 soal (100 menit) sesuai standar BKN tersedia. Ukur skor TWK, TIU, TKP & evaluasi pembahasannya sekarang.",
        ctaLabel: "Lihat Jadwal Tryout",
        ctaHref: "/tryout",
        isActive: true,
        updatedAt: now,
      },
      auditLogs: [],
    };
  }
  return {
    attempts: [
      {
        id: "seed-att-1",
        packageId: "pkg-skd-diagnostik-1",
        packageSlug: "skd-2026-diagnostik-1",
        packageTitle: "Tryout SKD 2026 #1 — Diagnostik (Gratis)",
        userName: "Raka Pratama",
        userEmail: "raka@contoh.id",
        instansiSlug: "kementerian-keuangan",
        instansiNama: "Kementerian Keuangan",
        jalurKebutuhan: "UMUM",
        mode: "EXAM",
        isFirstAttempt: true,
        scoreTwk: 115,
        scoreTiu: 145,
        scoreTkp: 198,
        scoreTotal: 458,
        passedPg: true,
        durationSec: 4620,
        answers: {},
        submittedAt: now,
      },
      {
        id: "seed-att-2",
        packageId: "pkg-skd-diagnostik-1",
        packageSlug: "skd-2026-diagnostik-1",
        packageTitle: "Tryout SKD 2026 #1 — Diagnostik (Gratis)",
        userName: "Nadia Kusuma",
        userEmail: "nadia@contoh.id",
        instansiSlug: "badan-pusat-statistik",
        instansiNama: "Badan Pusat Statistik",
        jalurKebutuhan: "UMUM",
        mode: "EXAM",
        isFirstAttempt: true,
        scoreTwk: 110,
        scoreTiu: 145,
        scoreTkp: 203,
        scoreTotal: 458,
        passedPg: true,
        durationSec: 4910,
        answers: {},
        submittedAt: now,
      },
      {
        id: "seed-att-3",
        packageId: "pkg-skd-diagnostik-1",
        packageSlug: "skd-2026-diagnostik-1",
        packageTitle: "Tryout SKD 2026 #1 — Diagnostik (Gratis)",
        userName: "Dimas Saputra",
        userEmail: "dimas@contoh.id",
        instansiSlug: "kementerian-kehutanan",
        instansiNama: "Kementerian Kehutanan",
        jalurKebutuhan: "UMUM",
        mode: "EXAM",
        isFirstAttempt: true,
        scoreTwk: 95,
        scoreTiu: 120,
        scoreTkp: 189,
        scoreTotal: 404,
        passedPg: true,
        durationSec: 5120,
        answers: {},
        submittedAt: now,
      },
      {
        id: "seed-att-4",
        packageId: "pkg-skd-diagnostik-1",
        packageSlug: "skd-2026-diagnostik-1",
        packageTitle: "Tryout SKD 2026 #1 — Diagnostik (Gratis)",
        userName: "Aulia Rahma",
        userEmail: "aulia@contoh.id",
        instansiSlug: "kementerian-keuangan",
        instansiNama: "Kementerian Keuangan",
        jalurKebutuhan: "UMUM",
        mode: "EXAM",
        isFirstAttempt: true,
        scoreTwk: 60,
        scoreTiu: 155,
        scoreTkp: 205,
        scoreTotal: 420,
        passedPg: false,
        durationSec: 4300,
        answers: {},
        submittedAt: now,
      },
    ],
    orders: [
      {
        id: "ord-seed-1",
        orderCode: "FRM-20261212-001",
        userEmail: "raka@contoh.id",
        userName: "Raka Pratama",
        productId: "prod-skd-intensif",
        productName: "SKD Intensif 2026",
        tier: "SKD_INTENSIF",
        amountIdr: 119000,
        paymentMethod: "QRIS",
        status: "PAID",
        createdAt: now,
        paidAt: now,
      },
    ],
    users: [
      {
        id: "usr-admin-1",
        name: "Admin Formasi",
        email: "admin@formasi.web.id",
        role: "ADMIN",
        status: "ACTIVE",
        jalurKebutuhan: "UMUM",
        targetInstansiSlug: "kementerian-keuangan",
        targetInstansiNama: "Kementerian Keuangan",
        activeTier: "ALL_ACCESS",
        attemptsCount: 3,
        createdAt: now,
      },
      {
        id: "usr-peserta-demo",
        name: "Peserta Demo",
        email: "peserta@formasi.web.id",
        role: "USER",
        status: "ACTIVE",
        jalurKebutuhan: "UMUM",
        targetInstansiSlug: "kementerian-keuangan",
        targetInstansiNama: "Kementerian Keuangan",
        activeTier: "FREE",
        attemptsCount: 0,
        createdAt: now,
      },
      {
        id: "usr-editor-1",
        name: "Editor Bank Soal",
        email: "editor@formasi.web.id",
        role: "EDITOR",
        status: "ACTIVE",
        jalurKebutuhan: "UMUM",
        targetInstansiNama: "Badan Pusat Statistik",
        activeTier: "ALL_ACCESS",
        attemptsCount: 2,
        createdAt: now,
      },
      {
        id: "usr-1",
        name: "Raka Pratama",
        email: "raka@contoh.id",
        role: "USER",
        status: "ACTIVE",
        jalurKebutuhan: "UMUM",
        targetInstansiNama: "Kementerian Keuangan",
        activeTier: "SKD_INTENSIF",
        attemptsCount: 4,
        createdAt: now,
      },
      {
        id: "usr-2",
        name: "Nadia Kusuma",
        email: "nadia@contoh.id",
        role: "USER",
        status: "ACTIVE",
        jalurKebutuhan: "CUMLAUDE",
        targetInstansiNama: "Badan Pusat Statistik",
        activeTier: "FREE",
        attemptsCount: 1,
        createdAt: now,
      },
      {
        id: "usr-3",
        name: "Dimas Saputra",
        email: "dimas@contoh.id",
        role: "USER",
        status: "ACTIVE",
        jalurKebutuhan: "UMUM",
        targetInstansiNama: "Kementerian Kehutanan",
        activeTier: "ECERAN",
        attemptsCount: 2,
        createdAt: now,
      },
    ],
    localSessions: [],
    reports: [],
    vouchers: [
      {
        id: "vch-cpns2026",
        code: "CPNS2026",
        discountType: "PERCENT",
        value: 15,
        minOrderIdr: 50000,
        maxUses: 500,
        usedCount: 12,
        isActive: true,
        createdAt: now,
      },
      {
        id: "vch-pejuangnip",
        code: "PEJUANGNIP",
        discountType: "FIXED",
        value: 20000,
        minOrderIdr: 100000,
        maxUses: 200,
        usedCount: 4,
        isActive: true,
        createdAt: now,
      },
    ],
    announcement: {
      id: "ann-1",
      title: "Tryout Akbar Nasional SKD 2026 #1",
      message: "Pendaftaran Tryout Akbar serentak dibuka! Ukur peringkatmu dengan simulasi Tie-Breaker & estimasi Zona Aman Top 3× kuota.",
      ctaLabel: "Lihat Jadwal Tryout",
      ctaHref: "/tryout",
      isActive: true,
      updatedAt: now,
    },
    auditLogs: [
      {
        id: "aud-1",
        actor: "admin@formasi.web.id",
        action: "SEED_INIT",
        target: "platform",
        detail: "Inisialisasi voucher promo CPNS2026 & PEJUANGNIP serta pengumuman Tryout Akbar.",
        createdAt: now,
      },
    ],
  };
}

export async function readRuntimeStore(): Promise<RuntimeStore> {
  try {
    const raw = await fs.readFile(RUNTIME_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<RuntimeStore>;
    const def = seedRuntime();
    const existingUsers = parsed.users ?? def.users;
    // Hanya gabungkan user demo lokal jika tidak memakai PostgreSQL
    const mergedUsers = isDbConfigured()
      ? existingUsers
      : (() => {
          const emailSet = new Set(existingUsers.map((u) => u.email.toLowerCase()));
          return [...existingUsers, ...def.users.filter((u) => !emailSet.has(u.email.toLowerCase()))];
        })();
    return {
      attempts: parsed.attempts ?? def.attempts,
      orders: parsed.orders ?? def.orders,
      users: mergedUsers,
      localSessions: parsed.localSessions ?? [],
      reports: parsed.reports ?? [],
      vouchers: parsed.vouchers ?? def.vouchers,
      announcement: parsed.announcement ?? def.announcement,
      auditLogs: parsed.auditLogs ?? def.auditLogs,
    };
  } catch {
    return seedRuntime();
  }
}

export async function writeRuntimeStore(store: RuntimeStore): Promise<void> {
  await fs.mkdir(path.dirname(RUNTIME_FILE), { recursive: true });
  await fs.writeFile(RUNTIME_FILE, JSON.stringify(store, null, 2), "utf8");
}

/** Hitung skor di server + simpan attempt + kembalikan peringkat BKN resmi. */
export async function submitTryoutAttempt(input: {
  packageSlug: string;
  userName: string;
  userEmail: string;
  instansiSlug?: string | null;
  instansiNama?: string | null;
  jalurKebutuhan: JalurKebutuhan;
  mode: "EXAM" | "STUDY";
  durationSec: number;
  questionIds?: string[];
  answers: Record<string, { selected: string | null; timeSpentSec: number }>;
}) {
  const [bank, runtime] = await Promise.all([readBankStore(), readRuntimeStore()]);
  const pkg = bank.packages.find((p) => p.slug === input.packageSlug);
  if (!pkg) throw new Error("Paket tryout tidak ditemukan.");

  const qById = new Map(bank.questions.map((q) => [q.id, q]));
  const candidateIds =
    Array.isArray(input.questionIds) && input.questionIds.length === pkg.questionIds.length
      ? input.questionIds
      : pkg.questionIds;
  const resolved = candidateIds
    .map((id) => qById.get(id))
    .filter((q): q is NonNullable<typeof q> => Boolean(q && q.status === "PUBLISHED"));
  const pkgQuestions =
    resolved.length === pkg.questionIds.length
      ? resolved
      : pkg.questionIds.map((id) => qById.get(id)).filter((q): q is NonNullable<typeof q> => Boolean(q));

  let scoreTwk = 0;
  let scoreTiu = 0;
  let scoreTkp = 0;
  let scoreSkb = 0;
  const gradedAnswers: AttemptRecord["answers"] = {};

  for (const q of pkgQuestions) {
    const ans = input.answers[q.id];
    const selected = ans?.selected ?? null;
    const opt = selected ? q.options.find((o) => o.key === selected) : undefined;
    const score = opt?.score ?? 0;
    if (q.category === "TWK") scoreTwk += score;
    else if (q.category === "TIU") scoreTiu += score;
    else if (q.category === "TKP") scoreTkp += score;
    else if (q.category === "SKB") scoreSkb += score;
    gradedAnswers[q.id] = {
      selected,
      score,
      timeSpentSec: Math.max(0, Math.round(ans?.timeSpentSec ?? 0)),
    };
  }

  const scoreTotal = scoreTwk + scoreTiu + scoreTkp + scoreSkb;
  const isSkb = pkg.examType === "SKB";
  const isFullSkd = !isSkb && pkgQuestions.length >= 100;
  const pgEval = evaluateSkdPassingGrade(input.jalurKebutuhan, { twk: scoreTwk, tiu: scoreTiu, tkp: scoreTkp });
  const maxPossible = pkgQuestions.length * 5;
  const passedPg = isFullSkd ? pgEval.passed : maxPossible > 0 && scoreTotal >= Math.round(maxPossible * 0.6);

  const alreadyTried = runtime.attempts.some(
    (a) => a.packageId === pkg.id && a.userEmail.toLowerCase() === input.userEmail.toLowerCase() && a.isFirstAttempt,
  );

  const record: AttemptRecord = {
    id: `att-${crypto.randomBytes(5).toString("hex")}`,
    packageId: pkg.id,
    packageSlug: pkg.slug,
    packageTitle: pkg.title,
    examType: pkg.examType,
    userName: input.userName.trim() || "Peserta Tamu",
    userEmail: input.userEmail.trim().toLowerCase() || "tamu@formasi.web.id",
    instansiSlug: input.instansiSlug ?? null,
    instansiNama: input.instansiNama ?? null,
    jalurKebutuhan: input.jalurKebutuhan,
    mode: input.mode,
    isFirstAttempt: !alreadyTried && input.mode === "EXAM",
    scoreTwk,
    scoreTiu,
    scoreTkp,
    scoreSkb,
    scoreTotal,
    passedPg,
    durationSec: Math.max(1, Math.round(input.durationSec)),
    answers: gradedAnswers,
    submittedAt: new Date().toISOString(),
  };

  runtime.attempts.unshift(record);
  const uIdx = runtime.users.findIndex((u) => u.email.toLowerCase() === record.userEmail.toLowerCase());
  if (uIdx >= 0) {
    runtime.users[uIdx].attemptsCount = (runtime.users[uIdx].attemptsCount ?? 0) + 1;
  }
  await writeRuntimeStore(runtime);

  const leaderboard = getLeaderboard(runtime.attempts, pkg.id, null, runtime.users);
  return { attempt: record, questions: pkgQuestions, leaderboard, pgSummary: pgEval.summary, isFullSkd };
}

export function getLeaderboard(
  attempts: AttemptRecord[],
  packageId: string,
  instansiSlug: string | null,
  users?: ManagedUser[],
) {
  const avatarByEmail = new Map<string, string | null>();
  if (users) {
    for (const u of users) {
      avatarByEmail.set(u.email.toLowerCase(), u.avatarUrl ?? null);
    }
  }
  const eligible = attempts.filter(
    (a) =>
      a.packageId === packageId &&
      a.isFirstAttempt &&
      (!instansiSlug || a.instansiSlug === instansiSlug),
  );
  return [...eligible].sort(compareBknRank).map((a, idx) => ({
    rank: idx + 1,
    id: a.id,
    userName: a.userName,
    userAvatarUrl: avatarByEmail.get(a.userEmail.toLowerCase()) ?? null,
    instansiSlug: a.instansiSlug,
    instansiNama: a.instansiNama,
    jalurKebutuhan: a.jalurKebutuhan,
    scoreTwk: a.scoreTwk,
    scoreTiu: a.scoreTiu,
    scoreTkp: a.scoreTkp,
    scoreTotal: a.scoreTotal,
    passedPg: a.passedPg,
    durationSec: a.durationSec,
    submittedAt: a.submittedAt,
  }));
}

export async function appendAuditLog(actor: string, action: string, target: string, detail: string) {
  const runtime = await readRuntimeStore();
  runtime.auditLogs.unshift({
    id: `aud-${crypto.randomBytes(4).toString("hex")}`,
    actor,
    action,
    target,
    detail,
    createdAt: new Date().toISOString(),
  });
  runtime.auditLogs = runtime.auditLogs.slice(0, 100);
  await writeRuntimeStore(runtime);
}

export async function createSandboxOrder(input: {
  productId: string;
  paymentMethod: string;
  userName: string;
  userEmail: string;
  voucherCode?: string | null;
}): Promise<SandboxOrder> {
  const [bank, runtime] = await Promise.all([readBankStore(), readRuntimeStore()]);
  const product = bank.products.find((p) => p.id === input.productId || p.slug === input.productId);
  if (!product) throw new Error("Produk tidak ditemukan.");

  let finalAmount = product.priceIdr;
  if (input.voucherCode?.trim()) {
    const v = runtime.vouchers.find((x) => x.code.toUpperCase() === input.voucherCode!.trim().toUpperCase());
    if (v && v.isActive && (v.maxUses === 0 || v.usedCount < v.maxUses) && product.priceIdr >= v.minOrderIdr) {
      const disc = v.discountType === "PERCENT" ? Math.round((product.priceIdr * v.value) / 100) : v.value;
      finalAmount = Math.max(0, product.priceIdr - disc);
      v.usedCount += 1;
    }
  }

  const order: SandboxOrder = {
    id: `ord-${crypto.randomBytes(4).toString("hex")}`,
    orderCode: `PC-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`,
    userEmail: input.userEmail.trim().toLowerCase() || "peserta@portalcpns.com",
    userName: input.userName.trim() || "Peserta Portal CPNS",
    productId: product.id,
    productName: product.name,
    tier: product.tier,
    amountIdr: finalAmount,
    paymentMethod: input.paymentMethod,
    status: "PENDING",
    createdAt: new Date().toISOString(),
    paidAt: null,
  };
  runtime.orders.unshift(order);
  await writeRuntimeStore(runtime);
  return order;
}

export async function updateOrderStatus(orderId: string, status: SandboxOrder["status"]): Promise<SandboxOrder | null> {
  const runtime = await readRuntimeStore();
  const idx = runtime.orders.findIndex((o) => o.id === orderId);
  if (idx < 0) return null;
  const next: SandboxOrder = {
    ...runtime.orders[idx],
    status,
    paidAt: status === "PAID" ? new Date().toISOString() : runtime.orders[idx].paidAt,
  };
  runtime.orders[idx] = next;

  // Jika PAID, otomatis aktifkan tier user yang cocok tanpa pernah men-downgrade tier yang sudah lebih tinggi
  if (status === "PAID") {
    const tierRank: Record<ManagedUser["activeTier"], number> = {
      FREE: 0,
      ECERAN: 1,
      SKD_INTENSIF: 2,
      ALL_ACCESS: 3,
    };
    const uIdx = runtime.users.findIndex((u) => u.email.toLowerCase() === next.userEmail.toLowerCase());
    if (uIdx >= 0) {
      const currentRank = tierRank[runtime.users[uIdx].activeTier] ?? 0;
      const nextRank = tierRank[next.tier] ?? 0;
      if (nextRank > currentRank) {
        runtime.users[uIdx].activeTier = next.tier;
      }
    }
  }
  await writeRuntimeStore(runtime);
  return next;
}
