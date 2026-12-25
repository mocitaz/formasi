import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { OrderSnapshot, PaymentIssue } from "../payment/snapshot";
import type { ExamDraft } from "../tryout/exam-draft";
import type { BankQuestion } from "../tryout/taxonomy";
import type { JejakFormasi } from "../radar";
import type { AttemptRecord, ExamSessionRecord } from "../tryout/runtime";

export const userRoleEnum = pgEnum("user_role", ["USER", "EDITOR", "ADMIN"]);
export const jalurKebutuhanEnum = pgEnum("jalur_kebutuhan", ["UMUM", "CUMLAUDE", "DISABILITAS", "PAPUA", "DIASPORA"]);
export const examTypeEnum = pgEnum("exam_type", ["SKD", "SKB", "DRILL"]);
export const questionCategoryEnum = pgEnum("question_category", ["TWK", "TIU", "TKP", "SKB"]);
export const difficultyEnum = pgEnum("difficulty", ["EASY", "MEDIUM", "HOTS"]);
export const contentStatusEnum = pgEnum("content_status", ["DRAFT", "REVIEW", "PUBLISHED", "ARCHIVED"]);
export const attemptStatusEnum = pgEnum("attempt_status", ["IN_PROGRESS", "SUBMITTED", "EXPIRED"]);
export const productTierEnum = pgEnum("product_tier", ["ECERAN", "SKD_INTENSIF", "ALL_ACCESS"]);
export const orderStatusEnum = pgEnum("order_status", ["PENDING", "PAID", "EXPIRED", "CANCELLED"]);
export const otpPurposeEnum = pgEnum("otp_purpose", ["VERIFY_EMAIL", "RESET_PASSWORD"]);

export type QuestionOption = {
  key: "A" | "B" | "C" | "D" | "E";
  text: string;
  score: number; // TWK/TIU: 5 or 0; TKP: 1..5
  imageUrl?: string | null;
  rationale?: string | null;
};

/* ------------------------------------------------------------------ */
/* Auth & Profil Peserta                                               */
/* ------------------------------------------------------------------ */

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    passwordHash: text("password_hash"),
    googleId: text("google_id"),
    name: text("name").notNull(),
    avatarUrl: text("avatar_url"),
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    role: userRoleEnum("role").default("USER").notNull(),
    status: text("status").default("ACTIVE").notNull(), // ACTIVE | SUSPENDED
    // Profil target seleksi CPNS 2026
    jenjang: text("jenjang"),
    prodiSlug: text("prodi_slug"),
    prodiLabel: text("prodi_label"),
    jalurKebutuhan: jalurKebutuhanEnum("jalur_kebutuhan").default("UMUM").notNull(),
    targetFormasiId: text("target_formasi_id"),
    targetInstansiSlug: text("target_instansi_slug"),
    targetInstansiNama: text("target_instansi_nama"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("users_admin_recent_idx").on(t.createdAt, t.id),
    uniqueIndex("users_email_idx").on(t.email),
    uniqueIndex("users_google_id_idx").on(t.googleId),
    index("users_target_formasi_idx").on(t.targetFormasiId),
  ],
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("sessions_token_hash_idx").on(t.tokenHash),
    index("sessions_user_id_idx").on(t.userId),
  ],
);

export const emailOtpCodes = pgTable(
  "email_otp_codes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    purpose: otpPurposeEnum("purpose").notNull(),
    codeHash: text("code_hash").notNull(),
    attempts: integer("attempts").default(0).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("email_otp_email_purpose_idx").on(t.email, t.purpose, t.createdAt)],
);

/* ------------------------------------------------------------------ */
/* Bank Soal & Paket Tryout CAT                                        */
/* ------------------------------------------------------------------ */

export const questions = pgTable(
  "questions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    examType: examTypeEnum("exam_type").default("SKD").notNull(),
    category: questionCategoryEnum("category").notNull(),
    subTopic: text("sub_topic").notNull(),
    difficulty: difficultyEnum("difficulty").default("MEDIUM").notNull(),
    stem: text("stem").notNull(),
    imageUrl: text("image_url"),
    options: jsonb("options").$type<QuestionOption[]>().notNull(),
    explanation: text("explanation").notNull(),
    quickTip: text("quick_tip"),
    reference: text("reference"),
    skbTags: jsonb("skb_tags").$type<string[]>().default([]).notNull(),
    status: contentStatusEnum("status").default("DRAFT").notNull(),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("questions_category_status_idx").on(t.category, t.status),
    index("questions_sub_topic_idx").on(t.subTopic),
  ],
);

export const examPackages = pgTable(
  "exam_packages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    examType: examTypeEnum("exam_type").default("SKD").notNull(),
    durationMinutes: integer("duration_minutes").default(100).notNull(),
    isFree: boolean("is_free").default(false).notNull(),
    isScheduled: boolean("is_scheduled").default(false).notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    status: contentStatusEnum("status").default("DRAFT").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("exam_packages_slug_idx").on(t.slug)],
);

export const examPackageQuestions = pgTable(
  "exam_package_questions",
  {
    packageId: uuid("package_id")
      .notNull()
      .references(() => examPackages.id, { onDelete: "cascade" }),
    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    orderIndex: integer("order_index").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.packageId, t.questionId] }),
    index("exam_pkg_q_order_idx").on(t.packageId, t.orderIndex),
  ],
);

export const examAttempts = pgTable(
  "exam_attempts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    packageId: uuid("package_id")
      .notNull()
      .references(() => examPackages.id, { onDelete: "cascade" }),
    jalurKebutuhan: jalurKebutuhanEnum("jalur_kebutuhan").default("UMUM").notNull(),
    status: attemptStatusEnum("status").default("IN_PROGRESS").notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    scoreTwk: integer("score_twk").default(0).notNull(),
    scoreTiu: integer("score_tiu").default(0).notNull(),
    scoreTkp: integer("score_tkp").default(0).notNull(),
    scoreTotal: integer("score_total").default(0).notNull(),
    passedPg: boolean("passed_pg").default(false).notNull(),
  },
  (t) => [
    index("exam_attempts_user_idx").on(t.userId, t.startedAt),
    index("exam_attempts_pkg_score_idx").on(t.packageId, t.scoreTotal),
  ],
);

export const examAnswers = pgTable(
  "exam_answers",
  {
    attemptId: uuid("attempt_id")
      .notNull()
      .references(() => examAttempts.id, { onDelete: "cascade" }),
    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    selectedOption: text("selected_option"),
    isFlagged: boolean("is_flagged").default(false).notNull(),
    timeSpentSec: integer("time_spent_sec").default(0).notNull(),
    scoreAwarded: integer("score_awarded").default(0).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.attemptId, t.questionId] })],
);

export const questionReports = pgTable("question_reports", {
  id: uuid("id").defaultRandom().primaryKey(),
  questionId: uuid("question_id")
    .notNull()
    .references(() => questions.id, { onDelete: "cascade" }),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  reason: text("reason").notNull(),
  resolved: boolean("resolved").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/* ------------------------------------------------------------------ */
/* Monetisasi, Paket & Pembayaran (Sandbox / Payment Gateway Adapter)  */
/* ------------------------------------------------------------------ */

export const products = pgTable(
  "products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    description: text("description").notNull(),
    priceIdr: integer("price_idr").notNull(),
    durationDays: integer("duration_days").default(180).notNull(),
    tier: productTierEnum("tier").notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("products_slug_idx").on(t.slug)],
);

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderCode: text("order_code").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),
    amountIdr: integer("amount_idr").notNull(),
    paymentMethod: text("payment_method").default("QRIS").notNull(),
    provider: text("provider").default("SANDBOX").notNull(),
    providerRef: text("provider_ref"),
    status: orderStatusEnum("status").default("PENDING").notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("orders_code_idx").on(t.orderCode),
    index("orders_user_idx").on(t.userId),
  ],
);

export const userEntitlements = pgTable(
  "user_entitlements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tier: productTierEnum("tier").notNull(),
    packageId: uuid("package_id").references(() => examPackages.id, { onDelete: "set null" }),
    orderId: uuid("order_id").references(() => orders.id, { onDelete: "set null" }),
    /** ID di `app_orders` yang mengaktifkan akses ini, supaya pembatalan mencabut akses yang tepat. */
    appOrderId: text("app_order_id"),
    startsAt: timestamp("starts_at", { withTimezone: true }).defaultNow().notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("entitlements_user_idx").on(t.userId, t.expiresAt),
    uniqueIndex("entitlements_app_order_unique").on(t.appOrderId),
  ],
);

/* ------------------------------------------------------------------ */
/* Production Runtime Tables (ACID PostgreSQL, pengganti file JSON)    */
/* ------------------------------------------------------------------ */

/** Konten disimpan sekali per versi. Set dipakai bersama meskipun urutan ujian berbeda. */
export const appQuestionVersions = pgTable("app_question_versions", {
  id: text("id").primaryKey(),
  snapshot: jsonb("snapshot").$type<BankQuestion>().notNull(),
});

export const appQuestionSets = pgTable("app_question_sets", {
  id: text("id").primaryKey(),
  versions: jsonb("versions").$type<Record<string, string>>().notNull(),
});

/** Sesi ujian di server: satu sesi per peserta per paket (dijaga unique index). */
export const appExamSessions = pgTable(
  "app_exam_sessions",
  {
    id: text("id").primaryKey(),
    userEmail: text("user_email").notNull(),
    packageId: text("package_id").notNull(),
    mode: text("mode").default("EXAM").notNull(),
    freeUserId: uuid("free_user_id"),
    draft: jsonb("draft").$type<ExamDraft>(),
    draftRevision: integer("draft_revision").notNull().default(0),
    questionSetId: text("question_set_id").references(() => appQuestionSets.id),
    questionIds: jsonb("question_ids").$type<string[]>().notNull(),
    durationSec: integer("duration_sec").notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
  },
  (t) => [index("app_exam_started_idx").on(t.startedAt), uniqueIndex("app_exam_sessions_user_pkg_idx").on(t.userEmail, t.packageId)],
);

export const appAttempts = pgTable(
  "app_attempts",
  {
    examSessionId: text("exam_session_id").references(() => appExamSessions.id),
    id: text("id").primaryKey(),
    packageId: text("package_id").notNull(),
    packageSlug: text("package_slug").notNull(),
    packageTitle: text("package_title").notNull(),
    examType: text("exam_type").default("SKD").notNull(),
    userName: text("user_name").notNull(),
    userEmail: text("user_email").notNull(),
    instansiSlug: text("instansi_slug"),
    instansiNama: text("instansi_nama"),
    jalurKebutuhan: jalurKebutuhanEnum("jalur_kebutuhan").default("UMUM").notNull(),
    mode: text("mode").default("EXAM").notNull(),
    isFirstAttempt: boolean("is_first_attempt").default(true).notNull(),
    scoreTwk: integer("score_twk").default(0).notNull(),
    scoreTiu: integer("score_tiu").default(0).notNull(),
    scoreTkp: integer("score_tkp").default(0).notNull(),
    scoreSkb: integer("score_skb").default(0).notNull(),
    scoreTotal: integer("score_total").default(0).notNull(),
    passedPg: boolean("passed_pg").default(false).notNull(),
    durationSec: integer("duration_sec").default(0).notNull(),
    /** Dilaporkan perangkat peserta; petunjuk saja, bukan bukti. */
    tabSwitches: integer("tab_switches"),
    /** Dikeluarkan Admin dari peringkat (isFirstAttempt ikut dimatikan). */
    rankExcluded: boolean("rank_excluded").default(false).notNull(),
    answers: jsonb("answers")
      .$type<Record<string, { selected: string | null; score: number; timeSpentSec: number }>>()
      .default({})
      .notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("app_attempts_session_idx").on(t.examSessionId),
    index("app_attempts_admin_recent_idx").on(t.submittedAt, t.id),
    index("app_attempts_email_idx").on(t.userEmail, t.submittedAt),
    index("app_attempts_rank_idx").on(t.packageId, t.passedPg.desc().nullsFirst(), t.scoreTotal.desc().nullsFirst(), t.scoreTkp.desc().nullsFirst(),
      t.scoreTiu.desc().nullsFirst(), t.scoreTwk.desc().nullsFirst(), t.durationSec, t.id, t.instansiSlug).where(sql`${t.isFirstAttempt}`),
    index("app_attempts_pkg_idx").on(t.packageId, t.scoreTotal),
  ],
);

/** Formasi tersimpan per akun beserta keadaannya saat terakhir dilihat (lihat lib/radar.ts). */
export const appSavedFormasi = pgTable(
  "app_saved_formasi",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    formasiId: text("formasi_id").notNull(),
    jejak: jsonb("jejak").$type<JejakFormasi>().notNull(),
    savedAt: timestamp("saved_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.formasiId] })],
);

/** Pilihan peserta atas Buku Salah; isi bukunya sendiri diturunkan dari hasil ujian. */
export const appMistakeMarks = pgTable(
  "app_mistake_marks",
  {
    userEmail: text("user_email").notNull(),
    questionId: text("question_id").notNull(),
    hidden: boolean("hidden").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.userEmail, t.questionId] })],
);

/** Hasil dan sesi lama saat Admin membuka ulang percobaan; tidak pernah dihapus. */
export const appAttemptArchive = pgTable(
  "app_attempt_archive",
  {
    id: text("id").primaryKey(),
    userEmail: text("user_email").notNull(),
    packageId: text("package_id").notNull(),
    packageTitle: text("package_title").notNull(),
    attempt: jsonb("attempt").$type<AttemptRecord>(),
    session: jsonb("session").$type<ExamSessionRecord>(),
    reason: text("reason").notNull(),
    actor: text("actor").notNull(),
    archivedAt: timestamp("archived_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("app_attempt_archive_user_idx").on(t.userEmail, t.packageId)],
);

export const appOrders = pgTable(
  "app_orders",
  {
    id: text("id").primaryKey(),
    orderCode: text("order_code").notNull(),
    userEmail: text("user_email").notNull(),
    userName: text("user_name").notNull(),
    productId: text("product_id").notNull(),
    productName: text("product_name").notNull(),
    tier: productTierEnum("tier").notNull(),
    amountIdr: integer("amount_idr").notNull(),
    paymentMethod: text("payment_method").default("QRIS").notNull(),
    paymentData: jsonb("payment_data"),
    snapshot: jsonb("order_snapshot").$type<OrderSnapshot>(),
    paymentIssue: text("payment_issue").$type<PaymentIssue>(),
    reconcileAt: timestamp("reconcile_at", { withTimezone: true }),
    adminClosed: boolean("admin_closed").default(false).notNull(),
    voucherId: text("voucher_id"),
    status: orderStatusEnum("status").default("PENDING").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
  },
  (t) => [
    index("app_orders_paid_at_idx").on(t.paidAt),
    index("app_orders_admin_recent_idx").on(t.createdAt, t.id),
    index("app_orders_reconcile_idx").on(t.reconcileAt),
    uniqueIndex("app_orders_code_idx").on(t.orderCode),
    index("app_orders_email_idx").on(t.userEmail, t.createdAt),
  ],
);

export const appEmailLog = pgTable(
  "app_email_log",
  {
    id: text("id").primaryKey(),
    toEmail: text("to_email").notNull(),
    subject: text("subject").notNull(),
    ok: boolean("ok").notNull(),
    error: text("error"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("app_email_log_time_idx").on(t.createdAt)],
);

/** Token berhenti berlangganan email ajakan. */
export const appEmailOptOuts = pgTable(
  "app_email_optouts",
  {
    email: text("email").primaryKey(),
    token: text("token").notNull(),
    optedOut: boolean("opted_out").default(false).notNull(),
  },
  (t) => [uniqueIndex("app_email_optouts_token_idx").on(t.token)],
);

/** Satu baris per penerima, ditulis sebelum email dikirim supaya tidak ada yang menerima dua kali. */
export const appCampaignClaims = pgTable(
  "app_campaign_claims",
  {
    campaign: text("campaign").notNull(),
    email: text("email").notNull(),
    claimedAt: timestamp("claimed_at", { withTimezone: true }).defaultNow().notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }),
  },
  (t) => [primaryKey({ columns: [t.campaign, t.email] })],
);

export const appSettings = pgTable("app_settings", { key: text("key").primaryKey(), value: text("value").notNull() });

export const appBroadcasts = pgTable("app_broadcasts", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  detail: text("detail").notNull(),
  href: text("href"),
  segment: text("segment").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdBy: text("created_by").notNull(),
});

export const appLoginEvents = pgTable(
  "app_login_events",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    method: text("method").notNull(),
    registered: boolean("registered").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("app_login_events_user_idx").on(t.userId, t.createdAt)],
);

export const appActivity = pgTable(
  "app_activity",
  {
    id: text("id").primaryKey(),
    at: timestamp("at", { withTimezone: true }).defaultNow().notNull(),
    kind: text("kind").notNull(),
    userId: text("user_id"),
    email: text("email"),
    name: text("name"),
    guest: text("guest"),
    detail: text("detail").default("").notNull(),
    path: text("path"),
  },
  (t) => [index("app_activity_time_idx").on(t.at), index("app_activity_kind_idx").on(t.kind, t.at)],
);

export const appOrderEvents = pgTable(
  "app_order_events",
  {
    id: text("id").primaryKey(),
    orderCode: text("order_code").notNull(),
    kind: text("kind").notNull(),
    detail: text("detail").notNull(),
    actor: text("actor").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("app_order_events_code_idx").on(t.orderCode, t.createdAt)],
);

export const appVouchers = pgTable(
  "app_vouchers",
  {
    id: text("id").primaryKey(),
    code: text("code").notNull(),
    discountType: text("discount_type").notNull(), // PERCENT | FIXED
    value: integer("value").notNull(),
    minOrderIdr: integer("min_order_idr").default(0).notNull(),
    maxUses: integer("max_uses").default(100).notNull(),
    usedCount: integer("used_count").default(0).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    validFrom: timestamp("valid_from", { withTimezone: true }),
    validUntil: timestamp("valid_until", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("app_vouchers_code_idx").on(t.code)],
);

export const appQuestionReports = pgTable(
  "app_question_reports",
  {
    id: text("id").primaryKey(),
    questionId: text("question_id").notNull(),
    reason: text("reason").notNull(),
    resolved: boolean("resolved").default(false).notNull(),
    checking: boolean("checking").default(false).notNull(),
    reply: text("reply"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("app_qreports_resolved_idx").on(t.resolved, t.createdAt)],
);

/** Versi lama soal, paket, dan produk, plus usulan editor atas soal yang sedang tayang. */
export const appContentRevisions = pgTable(
  "app_content_revisions",
  {
    id: text("id").primaryKey(),
    kind: text("kind").notNull(), // QUESTION | PACKAGE | PRODUCT
    targetId: text("target_id").notNull(),
    action: text("action").notNull(), // UPDATE | DELETE | PENDING | REJECTED
    snapshot: jsonb("snapshot").notNull(),
    packageIds: jsonb("package_ids").$type<string[]>().default([]).notNull(),
    baseUpdatedAt: text("base_updated_at"),
    actor: text("actor").notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("app_content_revisions_target_idx").on(t.kind, t.targetId, t.createdAt)],
);

export const appQuestionImages = pgTable("app_question_images", {
  name: text("name").primaryKey(),
  mime: text("mime").notNull(),
  dataBase64: text("data_base64").notNull(),
  uploadedBy: text("uploaded_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const appAnnouncements = pgTable("app_announcements", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  ctaLabel: text("cta_label").notNull(),
  ctaHref: text("cta_href").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  audience: text("audience").default("ALL").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const appAuditLogs = pgTable(
  "app_audit_logs",
  {
    id: text("id").primaryKey(),
    actor: text("actor").notNull(),
    action: text("action").notNull(),
    target: text("target").notNull(),
    detail: text("detail").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("app_audit_created_idx").on(t.createdAt)],
);

export const appPageViews = pgTable(
  "app_page_views",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    path: text("path").notNull(),
    visitorHash: text("visitor_hash").notNull(),
    referrer: text("referrer").default("Direct").notNull(),
    device: text("device").default("desktop").notNull(), // desktop | mobile | tablet
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("app_pv_first_touch_idx").on(t.visitorHash, t.createdAt),
    index("app_pv_created_idx").on(t.createdAt),
    index("app_pv_path_idx").on(t.path),
    index("app_pv_visitor_idx").on(t.createdAt, t.visitorHash),
  ],
);

export const appBankState = pgTable("app_bank_state", {
  id: text("id").primaryKey(),
  payload: jsonb("payload").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// Hanya sinyal yang tidak tersedia dari tayangan, sesi ujian, hasil dan transaksi.
export const appConversionEvents = pgTable("app_conversion_events", {
  id: text("id").primaryKey(),
  kind: text("kind").notNull(),
  visitorHash: text("visitor_hash"),
  accountId: uuid("account_id"),
  attemptId: text("attempt_id"),
  channel: text("channel"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, t => [
  index("app_conversion_time_idx").on(t.createdAt),
  index("app_conversion_account_idx").on(t.accountId, t.kind, t.createdAt),
]);
