import crypto from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { desc } from "drizzle-orm";
import { ensureRuntimeSchema, getDb, isDbConfigured, schema } from "@/lib/db";
import type { OrderSnapshot, PaymentIssue } from "../payment/snapshot";
import type { ExamDraft } from "./exam-draft";
import type { BankQuestion, JalurKebutuhan } from "./taxonomy";

export type AttemptRecord = {
  examSessionId?: string | null;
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
  tabSwitches?: number | null;
  rankExcluded?: boolean;
  answers: Record<string, { selected: string | null; score: number; timeSpentSec: number }>;
  submittedAt: string;
};

export type OrderPaymentData = {
  payUrl?: string | null;
  qrString?: string | null;
  vaNumber?: string | null;
  vaBank?: string | null;
  checkoutUrl?: string | null;
  expiresAt?: string | null;
  customerPays?: number | null;
};

export type SandboxOrder = {
  snapshot?: OrderSnapshot | null;
  paymentIssue?: PaymentIssue | null;
  adminClosed?: boolean;
  id: string;
  orderCode: string;
  userEmail: string;
  userName: string;
  productId: string;
  productName: string;
  tier: "ECERAN" | "SKD_INTENSIF" | "ALL_ACCESS";
  amountIdr: number;
  paymentMethod: string;
  paymentData?: OrderPaymentData | null;
  status: "PENDING" | "PAID" | "EXPIRED" | "CANCELLED";
  voucherId?: string | null;
  createdAt: string;
  paidAt: string | null;
};

/** Sesi ujian yang dibuat server saat peserta menekan Mulai. Sumber kebenaran untuk soal, mode, dan waktu. */
export type ExamSessionRecord = {
  id: string;
  userEmail: string;
  packageId: string;
  mode: "EXAM" | "STUDY";
  questionIds: string[];
  draft?: ExamDraft | null;
  draftRevision?: number;
  questionSetId?: string | null;
  durationSec: number;
  startedAt: string;
  submittedAt: string | null;
};

export type ArchivedAttempt = {
  id: string;
  userEmail: string;
  packageId: string;
  packageTitle: string;
  attempt: AttemptRecord | null;
  session: ExamSessionRecord | null;
  reason: string;
  actor: string;
  archivedAt: string;
};

export type ManagedUser = {
  /** Hanya diisi daftar Admin. */
  lastActiveAt?: string | null;
  paidOrders?: number;
  hasPassword?: boolean;
  hasGoogle?: boolean;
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
  targetFormasiId?: string | null;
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
  validFrom?: string | null;
  validUntil?: string | null;
};

export type DashboardAnnouncement = {
  id: string;
  title: string;
  message: string;
  ctaLabel: string;
  ctaHref: string;
  isActive: boolean;
  updatedAt: string;
  startsAt?: string | null;
  endsAt?: string | null;
  audience?: "ALL" | "FREE" | "PAID";
};

export type AdminAuditLog = {
  id: string;
  actor: string;
  action: string;
  target: string;
  detail: string;
  createdAt: string;
};

export type RuntimeStore = {
  attempts: AttemptRecord[];
  orders: SandboxOrder[];
  users: ManagedUser[];
  localSessions: LocalSessionRecord[];
  reports: { id: string; questionId: string; reason: string; createdAt: string; resolved: boolean; checking?: boolean; reply?: string | null }[];
  vouchers: VoucherRecord[];
  announcement: DashboardAnnouncement;
  auditLogs: AdminAuditLog[];
  /** Hanya dipakai mode lokal (tanpa DATABASE_URL). */
  examSessions?: ExamSessionRecord[];
  questionSets?: Record<string, Record<string, string>>;
  questionVersions?: Record<string, BankQuestion>;
  attemptArchive?: ArchivedAttempt[];
  emailLog?: import("../email/log").EmailLogEntry[];
  emailOptOuts?: import("../email/campaign").OptOut[];
  campaignClaims?: { campaign: string; email: string; sent: boolean }[];
  settings?: Record<string, string>;
  loginEvents?: import("../auth/login-events").LoginEvent[];
  broadcasts?: import("./broadcast-types").Broadcast[];
  /** Daftar pengumuman; bila kosong, `announcement` lama yang dipakai. */
  announcements?: DashboardAnnouncement[];
  orderEvents?: import("./order-events").OrderEvent[];
  mistakeMarks?: { userEmail: string; questionId: string; hidden: boolean; updatedAt: string }[];
};

const RUNTIME_FILE = path.join(process.cwd(), ".data", "tryout-runtime.json");

export function seedRuntime(): RuntimeStore {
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
        title: "Tryout Nasional SKD 2026 #1",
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
      title: "Tryout Nasional SKD 2026 #1",
      message: "Pendaftaran Tryout Nasional serentak dibuka! Ukur peringkatmu dengan simulasi Tie-Breaker & estimasi Zona Aman Top 3× kuota.",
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

export function mapAttemptRow(a: typeof schema.appAttempts.$inferSelect): AttemptRecord {
  return {
    id: a.id,
    examSessionId: a.examSessionId,
    packageId: a.packageId,
    packageSlug: a.packageSlug,
    packageTitle: a.packageTitle,
    examType: (a.examType as AttemptRecord["examType"]) ?? "SKD",
    userName: a.userName,
    userEmail: a.userEmail,
    instansiSlug: a.instansiSlug ?? null,
    instansiNama: a.instansiNama ?? null,
    jalurKebutuhan: a.jalurKebutuhan,
    mode: a.mode === "STUDY" ? "STUDY" : "EXAM",
    isFirstAttempt: a.isFirstAttempt,
    scoreTwk: a.scoreTwk,
    scoreTiu: a.scoreTiu,
    scoreTkp: a.scoreTkp,
    scoreSkb: a.scoreSkb,
    scoreTotal: a.scoreTotal,
    passedPg: a.passedPg,
    durationSec: a.durationSec,
    tabSwitches: a.tabSwitches,
    rankExcluded: a.rankExcluded,
    answers: a.answers ?? {},
    submittedAt: a.submittedAt.toISOString(),
  };
}

export function mapOrderRow(o: typeof schema.appOrders.$inferSelect): SandboxOrder {
  return {
    id: o.id,
    orderCode: o.orderCode,
    userEmail: o.userEmail,
    userName: o.userName,
    productId: o.productId,
    productName: o.productName,
    tier: o.tier,
    amountIdr: o.amountIdr,
    paymentMethod: o.paymentMethod,
    snapshot: o.snapshot ?? null,
    paymentIssue: o.paymentIssue ?? null,
    adminClosed: o.adminClosed,
    paymentData: (o.paymentData as OrderPaymentData | null) ?? null,
    status: o.status,
    voucherId: o.voucherId ?? null,
    createdAt: o.createdAt.toISOString(),
    paidAt: o.paidAt ? o.paidAt.toISOString() : null,
  };
}

/**
 * Seluruh state runtime sekaligus (dibatasi baris terbaru). HANYA untuk Admin Console & mode lokal.
 * Halaman/API peserta wajib memakai query spesifik di `orders.ts`, `attempts.ts`, dan `growth.ts`.
 * `attempts: false` melewati hasil tryout beserta seluruh jawabannya, bagian terberat dari state ini.
 * Kegagalan database sengaja dilempar: mengembalikan data kosong pernah membuat webhook mengabaikan
 * pembayaran dan voucher terhapus.
 */
export async function readRuntimeStore(opts: { attempts?: boolean; only?: ("reports" | "vouchers" | "announcement" | "auditLogs")[] } = {}): Promise<RuntimeStore> {
  if (isDbConfigured()) {
    await ensureRuntimeSchema();
    const db = getDb();
    const def = seedRuntime();
    const need = (key: NonNullable<typeof opts.only>[number]) => !opts.only || opts.only.includes(key);
    const [attemptRows, orderRows, voucherRows, reportRows, annRows, auditRows] = await Promise.all([
      opts.only || opts.attempts === false ? [] : db.select().from(schema.appAttempts).orderBy(desc(schema.appAttempts.submittedAt)).limit(2000),
      opts.only ? [] : db.select().from(schema.appOrders).orderBy(desc(schema.appOrders.createdAt)).limit(500),
      !need("vouchers") ? [] : db.select().from(schema.appVouchers).orderBy(desc(schema.appVouchers.createdAt)),
      !need("reports") ? [] : db.select().from(schema.appQuestionReports).orderBy(desc(schema.appQuestionReports.createdAt)).limit(500),
      !need("announcement") ? [] : db.select().from(schema.appAnnouncements).limit(1),
      !need("auditLogs") ? [] : db.select().from(schema.appAuditLogs).orderBy(desc(schema.appAuditLogs.createdAt)).limit(100),
    ]);

    return {
      attempts: attemptRows.map(mapAttemptRow),
      orders: orderRows.map(mapOrderRow),
      users: [],
      localSessions: [],
      reports: reportRows.map((r) => ({
        id: r.id,
        questionId: r.questionId,
        reason: r.reason,
        checking: r.checking,
        reply: r.reply,
        resolved: r.resolved,
        createdAt: r.createdAt.toISOString(),
      })),
      vouchers: voucherRows.map((v) => ({
        id: v.id,
        code: v.code,
        discountType: v.discountType === "FIXED" ? "FIXED" : "PERCENT",
        value: v.value,
        minOrderIdr: v.minOrderIdr,
        maxUses: v.maxUses,
        usedCount: v.usedCount,
        isActive: v.isActive,
        createdAt: v.createdAt.toISOString(),
        validFrom: v.validFrom?.toISOString() ?? null,
        validUntil: v.validUntil?.toISOString() ?? null,
      })),
      announcement: annRows[0]
        ? {
            id: annRows[0].id,
            title: annRows[0].title,
            message: annRows[0].message,
            ctaLabel: annRows[0].ctaLabel,
            ctaHref: annRows[0].ctaHref,
            isActive: annRows[0].isActive,
            updatedAt: annRows[0].updatedAt.toISOString(),
          }
        : def.announcement,
      auditLogs: auditRows.map((l) => ({
        id: l.id,
        actor: l.actor,
        action: l.action,
        target: l.target,
        detail: l.detail,
        createdAt: l.createdAt.toISOString(),
      })),
    };
  }

  try {
    const raw = await fs.readFile(RUNTIME_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<RuntimeStore>;
    const def = seedRuntime();
    const existingUsers = parsed.users ?? def.users;
    const emailSet = new Set(existingUsers.map((u) => u.email.toLowerCase()));
    const mergedUsers = [...existingUsers, ...def.users.filter((u) => !emailSet.has(u.email.toLowerCase()))];
    return {
      attempts: parsed.attempts ?? def.attempts,
      orders: parsed.orders ?? def.orders,
      users: mergedUsers,
      localSessions: parsed.localSessions ?? [],
      reports: parsed.reports ?? [],
      vouchers: parsed.vouchers ?? def.vouchers,
      announcement: parsed.announcement ?? def.announcement,
      auditLogs: parsed.auditLogs ?? def.auditLogs,
      examSessions: parsed.examSessions ?? [],
      questionSets: parsed.questionSets,
      questionVersions: parsed.questionVersions,
      mistakeMarks: parsed.mistakeMarks ?? [],
      attemptArchive: parsed.attemptArchive ?? [],
      orderEvents: parsed.orderEvents ?? [],
      emailLog: parsed.emailLog ?? [],
      emailOptOuts: parsed.emailOptOuts ?? [],
      campaignClaims: parsed.campaignClaims ?? [],
      settings: parsed.settings,
      loginEvents: parsed.loginEvents ?? [],
      broadcasts: parsed.broadcasts ?? [],
      announcements: parsed.announcements,
    };
  } catch {
    return seedRuntime();
  }
}

/** Tulis state mode lokal (file JSON). Pada mode PostgreSQL gunakan mutasi per baris, bukan tulis-ulang seluruh state. */
export async function writeRuntimeStore(store: RuntimeStore): Promise<void> {
  if (isDbConfigured()) {
    throw new Error("writeRuntimeStore hanya untuk mode lokal tanpa DATABASE_URL.");
  }
  await fs.mkdir(path.dirname(RUNTIME_FILE), { recursive: true });
  await fs.writeFile(RUNTIME_FILE, JSON.stringify(store, null, 2), "utf8");
}

export async function appendAuditLog(actor: string, action: string, target: string, detail: string) {
  const entry: AdminAuditLog = {
    id: `aud-${crypto.randomBytes(4).toString("hex")}`,
    actor,
    action,
    target,
    detail,
    createdAt: new Date().toISOString(),
  };
  if (isDbConfigured()) {
    const db = getDb();
    await db.insert(schema.appAuditLogs).values({
      id: entry.id,
      actor: entry.actor,
      action: entry.action,
      target: entry.target,
      detail: entry.detail,
      createdAt: new Date(entry.createdAt),
    });
    return;
  }
  const runtime = await readRuntimeStore();
  runtime.auditLogs.unshift(entry);
  runtime.auditLogs = runtime.auditLogs.slice(0, 1000);
  await writeRuntimeStore(runtime);
}
