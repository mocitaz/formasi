import { sql } from "drizzle-orm";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type AppDb = PostgresJsDatabase<typeof schema>;
/** Koneksi biasa atau transaksi yang sedang berjalan. */
export type DbOrTx = AppDb | Parameters<Parameters<AppDb["transaction"]>[0]>[0];

const globalForDb = globalThis as unknown as {
  __formasiPg?: ReturnType<typeof postgres>;
  __formasiDb?: AppDb;
  __userStatusEnsured?: boolean;
  __runtimeSchemaEnsured?: Promise<void>;
};

export function isDbConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function getDb(): AppDb {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error("DATABASE_URL belum diatur di environment (.env.local).");
  }
  if (!globalForDb.__formasiDb) {
    const client = postgres(url, {
      max: 10,
      idle_timeout: 20,
      connect_timeout: 10,
      max_lifetime: 1800,
      // Batasi query lambat maksimal 8 detik agar tidak menggantung event loop hingga 504 Cloudflare
      connection: { statement_timeout: 8000 },
      // "already exists, skipping" dari ensureRuntimeSchema bukan masalah, jangan penuhi log PM2
      onnotice: () => {},
    });
    globalForDb.__formasiPg = client;
    globalForDb.__formasiDb = drizzle(client, { schema });
  }
  return globalForDb.__formasiDb;
}

/** Memastikan kolom `users.status` tersedia di PostgreSQL production tanpa menunggu migrasi manual. */
export async function ensureUserStatusColumn(): Promise<void> {
  if (globalForDb.__userStatusEnsured || !isDbConfigured()) return;
  const db = getDb();
  await db.execute(sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'ACTIVE';`);
  globalForDb.__userStatusEnsured = true;
}

/**
 * Memastikan kolom & tabel runtime tersedia di PostgreSQL production secara idempoten (hanya menambah, tidak pernah menghapus).
 * Dijalankan saat deploy lewat `pnpm db:ensure` dan sekali per proses sebagai pengaman.
 */
export function ensureRuntimeSchema(): Promise<void> {
  if (!isDbConfigured()) return Promise.resolve();
  globalForDb.__runtimeSchemaEnsured ??= (async () => {
    const db = getDb();
    await db.execute(sql`ALTER TABLE app_orders ADD COLUMN IF NOT EXISTS payment_data jsonb;`);
    await db.execute(sql`ALTER TABLE app_orders ADD COLUMN IF NOT EXISTS voucher_id text;`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS users_target_formasi_idx ON users (target_formasi_id);`);
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS app_exam_sessions (
        id text PRIMARY KEY,
        user_email text NOT NULL,
        package_id text NOT NULL,
        mode text NOT NULL DEFAULT 'EXAM',
        question_ids jsonb NOT NULL,
        duration_sec integer NOT NULL,
        started_at timestamptz NOT NULL DEFAULT now(),
        submitted_at timestamptz
      );
    `);
    await db.execute(sql`CREATE TABLE IF NOT EXISTS app_question_versions (
      id text PRIMARY KEY, snapshot jsonb NOT NULL
    )`);
    await db.execute(sql`CREATE TABLE IF NOT EXISTS app_question_sets (
      id text PRIMARY KEY, versions jsonb NOT NULL
    )`);
    await db.execute(sql`ALTER TABLE app_exam_sessions ADD COLUMN IF NOT EXISTS draft jsonb,
      ADD COLUMN IF NOT EXISTS draft_revision integer NOT NULL DEFAULT 0`);
    await db.execute(sql`ALTER TABLE app_exam_sessions ADD COLUMN IF NOT EXISTS question_set_id text REFERENCES app_question_sets(id)`);
    await db.execute(sql`ALTER TABLE app_attempts ADD COLUMN IF NOT EXISTS exam_session_id text REFERENCES app_exam_sessions(id)`);
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS app_saved_formasi (
        user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        formasi_id text NOT NULL,
        jejak jsonb NOT NULL,
        saved_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT app_saved_formasi_user_id_formasi_id_pk PRIMARY KEY (user_id, formasi_id)
      );
    `);
    await db.execute(sql`CREATE TABLE IF NOT EXISTS app_mistake_marks (
      user_email text NOT NULL,
      question_id text NOT NULL,
      hidden boolean NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT app_mistake_marks_user_email_question_id_pk PRIMARY KEY (user_email, question_id)
    )`);
    await db.execute(sql`ALTER TABLE app_attempts ADD COLUMN IF NOT EXISTS tab_switches integer,
      ADD COLUMN IF NOT EXISTS rank_excluded boolean NOT NULL DEFAULT false`);
    await db.execute(sql`CREATE TABLE IF NOT EXISTS app_attempt_archive (
      id text PRIMARY KEY,
      user_email text NOT NULL,
      package_id text NOT NULL,
      package_title text NOT NULL,
      attempt jsonb,
      session jsonb,
      reason text NOT NULL,
      actor text NOT NULL,
      archived_at timestamptz NOT NULL DEFAULT now()
    )`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS app_attempt_archive_user_idx ON app_attempt_archive (user_email, package_id)`);
    await db.execute(sql`ALTER TABLE IF EXISTS app_question_reports ADD COLUMN IF NOT EXISTS checking boolean NOT NULL DEFAULT false,
      ADD COLUMN IF NOT EXISTS reply text`);
    await db.execute(sql`CREATE TABLE IF NOT EXISTS app_order_events (
      id text PRIMARY KEY, order_code text NOT NULL, kind text NOT NULL, detail text NOT NULL,
      actor text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
    )`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS app_order_events_code_idx ON app_order_events (order_code, created_at)`);
    await db.execute(sql`ALTER TABLE IF EXISTS app_vouchers ADD COLUMN IF NOT EXISTS valid_from timestamptz,
      ADD COLUMN IF NOT EXISTS valid_until timestamptz`);
    await db.execute(sql`ALTER TABLE IF EXISTS app_announcements ADD COLUMN IF NOT EXISTS starts_at timestamptz,
      ADD COLUMN IF NOT EXISTS ends_at timestamptz, ADD COLUMN IF NOT EXISTS audience text NOT NULL DEFAULT 'ALL'`);
    await db.execute(sql`CREATE TABLE IF NOT EXISTS app_email_log (
      id text PRIMARY KEY, to_email text NOT NULL, subject text NOT NULL, ok boolean NOT NULL,
      error text, created_at timestamptz NOT NULL DEFAULT now()
    )`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS app_email_log_time_idx ON app_email_log (created_at)`);
    await db.execute(sql`CREATE TABLE IF NOT EXISTS app_email_optouts (
      email text PRIMARY KEY, token text NOT NULL, opted_out boolean NOT NULL DEFAULT false
    )`);
    await db.execute(sql`CREATE UNIQUE INDEX IF NOT EXISTS app_email_optouts_token_idx ON app_email_optouts (token)`);
    await db.execute(sql`CREATE TABLE IF NOT EXISTS app_campaign_claims (
      campaign text NOT NULL, email text NOT NULL, claimed_at timestamptz NOT NULL DEFAULT now(), sent_at timestamptz,
      PRIMARY KEY (campaign, email)
    )`);
    await db.execute(sql`CREATE TABLE IF NOT EXISTS app_settings (key text PRIMARY KEY, value text NOT NULL)`);
    await db.execute(sql`CREATE TABLE IF NOT EXISTS app_broadcasts (
      id text PRIMARY KEY, title text NOT NULL, detail text NOT NULL, href text, segment text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL, created_by text NOT NULL
    )`);
    await db.execute(sql`CREATE TABLE IF NOT EXISTS app_login_events (
      id text PRIMARY KEY, user_id text NOT NULL, method text NOT NULL, registered boolean NOT NULL DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT now()
    )`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS app_login_events_user_idx ON app_login_events (user_id, created_at)`);
    await db.execute(sql`CREATE TABLE IF NOT EXISTS app_activity (
      id text PRIMARY KEY, at timestamptz NOT NULL DEFAULT now(), kind text NOT NULL, user_id text, email text,
      name text, guest text, detail text NOT NULL DEFAULT '', path text
    )`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS app_activity_time_idx ON app_activity (at)`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS app_activity_kind_idx ON app_activity (kind, at)`);
    await db.execute(sql`ALTER TABLE user_entitlements ADD COLUMN IF NOT EXISTS app_order_id text;`);
    await db.execute(sql`ALTER TABLE app_orders
      ADD COLUMN IF NOT EXISTS order_snapshot jsonb,
      ADD COLUMN IF NOT EXISTS payment_issue text,
      ADD COLUMN IF NOT EXISTS reconcile_at timestamptz,
      ADD COLUMN IF NOT EXISTS admin_closed boolean NOT NULL DEFAULT false`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS users_admin_recent_idx ON users (created_at, id)`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS app_orders_admin_recent_idx ON app_orders (created_at, id)`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS app_attempts_admin_recent_idx ON app_attempts (submitted_at, id)`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS app_orders_reconcile_idx ON app_orders (reconcile_at)`);
    await db.execute(sql`CREATE UNIQUE INDEX IF NOT EXISTS entitlements_app_order_unique ON user_entitlements (app_order_id)`);
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS app_content_revisions (
        id text PRIMARY KEY,
        kind text NOT NULL,
        target_id text NOT NULL,
        action text NOT NULL,
        snapshot jsonb NOT NULL,
        package_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
        base_updated_at text,
        actor text NOT NULL,
        note text,
        created_at timestamptz NOT NULL DEFAULT now()
      );
    `);
    await db.execute(
      sql`CREATE INDEX IF NOT EXISTS app_content_revisions_target_idx ON app_content_revisions (kind, target_id, created_at);`,
    );
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS app_question_images (
        name text PRIMARY KEY,
        mime text NOT NULL,
        data_base64 text NOT NULL,
        uploaded_by text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      );
    `);
    await db.execute(
      sql`CREATE UNIQUE INDEX IF NOT EXISTS app_exam_sessions_user_pkg_idx ON app_exam_sessions (user_email, package_id);`,
    );
    await db.execute(sql`ALTER TABLE app_exam_sessions ADD COLUMN IF NOT EXISTS free_user_id uuid`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS app_exam_started_idx ON app_exam_sessions (started_at)`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS app_attempts_rank_idx ON app_attempts
      (package_id, passed_pg DESC, score_total DESC, score_tkp DESC, score_tiu DESC, score_twk DESC,
       duration_sec, id, instansi_slug) WHERE is_first_attempt`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS app_attempts_session_idx ON app_attempts (exam_session_id)`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS app_orders_paid_at_idx ON app_orders (paid_at)`);
    await ensurePageViewSchema();
    await db.execute(sql`CREATE TABLE IF NOT EXISTS app_conversion_events (
      id text PRIMARY KEY, kind text NOT NULL, visitor_hash text, account_id uuid,
      attempt_id text, channel text, created_at timestamptz NOT NULL DEFAULT now()
    )`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS app_conversion_time_idx ON app_conversion_events (created_at)`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS app_conversion_account_idx ON app_conversion_events (account_id, kind, created_at)`);
  })().catch((err) => {
    globalForDb.__runtimeSchemaEnsured = undefined;
    throw err;
  });
  return globalForDb.__runtimeSchemaEnsured;
}

export { schema };


export async function ensurePageViewSchema() {
  const db = getDb();
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS app_page_views (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      path text NOT NULL,
      visitor_hash text NOT NULL,
      referrer text NOT NULL DEFAULT 'Direct',
      device text NOT NULL DEFAULT 'desktop',
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS app_pv_created_idx ON app_page_views (created_at);`);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS app_pv_path_idx ON app_page_views (path);`);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS app_pv_visitor_idx ON app_page_views (created_at, visitor_hash);`);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS app_pv_first_touch_idx ON app_page_views (visitor_hash, created_at)`);
}
