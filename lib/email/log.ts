/** Catatan email terkirim dan gagal. Isi email tidak disimpan; kode di judul disamarkan. */
import crypto from "node:crypto";
import { desc } from "drizzle-orm";
import { ensureRuntimeSchema, getDb, isDbConfigured, schema } from "@/lib/db";
import { readRuntimeStore, writeRuntimeStore } from "@/lib/tryout/runtime";

export type EmailLogEntry = { id: string; toEmail: string; subject: string; ok: boolean; error: string | null; createdAt: string };

export const maskCodes = (subject: string) => subject.replace(/\d[\d\s-]{2,}\d/g, "••••");

/** Pencatatan tidak boleh menggagalkan pengiriman. */
export async function logEmail(toEmail: string, subject: string, ok: boolean, error?: string): Promise<void> {
  const entry = {
    id: `eml-${crypto.randomBytes(8).toString("hex")}`, toEmail: toEmail.toLowerCase(), subject: maskCodes(subject).slice(0, 200),
    ok, error: error?.slice(0, 200) ?? null, createdAt: new Date().toISOString(),
  };
  try {
    if (isDbConfigured()) {
      await ensureRuntimeSchema();
      await getDb().insert(schema.appEmailLog).values({ ...entry, createdAt: new Date(entry.createdAt) });
      return;
    }
    const runtime = await readRuntimeStore();
    runtime.emailLog = [entry, ...(runtime.emailLog ?? [])].slice(0, 5000);
    await writeRuntimeStore(runtime);
  } catch (e) {
    console.error("[email] gagal mencatat pengiriman:", e);
  }
}

export async function recentEmails(limit = 200): Promise<EmailLogEntry[]> {
  if (!isDbConfigured()) return ((await readRuntimeStore()).emailLog ?? []).slice(0, limit);
  await ensureRuntimeSchema();
  const t = schema.appEmailLog;
  const rows = await getDb().select().from(t).orderBy(desc(t.createdAt)).limit(limit);
  return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
}
