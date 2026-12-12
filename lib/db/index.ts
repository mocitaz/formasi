import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type AppDb = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  __formasiPg?: ReturnType<typeof postgres>;
  __formasiDb?: AppDb;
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

export { schema };
