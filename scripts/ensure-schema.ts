/**
 * `pnpm db:ensure`: langkah skema saat deploy. Hanya menambah, tidak pernah menghapus,
 * lalu mencocokkan database dengan lib/db/schema.ts. Keluar dengan kode 1 bila ada tabel/kolom yang belum ada,
 * supaya deploy berhenti sebelum situs yang sedang jalan tersentuh.
 */
import { is, sql } from "drizzle-orm";
import { getTableConfig, PgTable } from "drizzle-orm/pg-core";
import { ensureRuntimeSchema, ensureUserStatusColumn, getDb, isDbConfigured, schema } from "../lib/db";

async function main() {
  if (!isDbConfigured()) throw new Error("DATABASE_URL belum diatur.");
  await ensureUserStatusColumn();
  await ensureRuntimeSchema();

  const rows = await getDb().execute<{ table_name: string; column_name: string }>(
    sql`SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = 'public'`,
  );
  const ada = new Set([...rows].map((r) => `${r.table_name}.${r.column_name}`));
  const kurang = (Object.values(schema) as unknown[])
    .filter((t): t is PgTable => is(t, PgTable))
    .flatMap((t) => {
      const cfg = getTableConfig(t);
      return cfg.columns.map((c) => `${cfg.name}.${c.name}`);
    })
    .filter((k) => !ada.has(k));

  if (kurang.length) {
    throw new Error(`Skema database tertinggal, kolom berikut belum ada:\n  ${kurang.join("\n  ")}\nCadangkan database lalu jalankan \`pnpm db:push\` dan baca perubahannya sebelum menyetujui.`);
  }
  console.log("Skema database sesuai.");
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
