import { sql } from "drizzle-orm";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type AppDb = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  __formasiPg?: ReturnType<typeof postgres>;
  __formasiDb?: AppDb;
  __userStatusEnsured?: boolean;
  __orderPaymentDataEnsured?: boolean;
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

/** Memastikan kolom `app_orders.payment_data` tersedia di PostgreSQL production tanpa menunggu migrasi manual. */
export async function ensureOrderPaymentDataColumn(): Promise<void> {
  if (globalForDb.__orderPaymentDataEnsured || !isDbConfigured()) return;
  const db = getDb();
  await db.execute(sql`ALTER TABLE app_orders ADD COLUMN IF NOT EXISTS payment_data jsonb;`);
  globalForDb.__orderPaymentDataEnsured = true;
}

export { schema };
