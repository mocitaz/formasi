import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimitAsync } from "@/lib/cache/store";
import { getDb, isDbConfigured, schema } from "@/lib/db";
import { readRuntimeStore } from "@/lib/tryout/runtime";
import { LOCAL_DEMO_PASSWORDS } from "./demo";
import { getSessionAgeMs, verifyPassword, type SessionUser } from "./session";

/** Akun tanpa password (masuk lewat Google) harus baru saja masuk untuk tindakan berisiko. */
const FRESH_MS = 15 * 60 * 1000;

const Schema = z.object({
  reason: z.string().trim().min(5, "Tulis alasannya (minimal 5 huruf).").max(300),
  password: z.string().max(200).optional(),
});

async function passwordOf(user: SessionUser): Promise<{ hash?: string | null; demo?: string }> {
  if (isDbConfigured()) {
    const rows = await getDb().select({ hash: schema.users.passwordHash }).from(schema.users).where(eq(schema.users.id, user.id)).limit(1);
    return { hash: rows[0]?.hash };
  }
  const found = (await readRuntimeStore()).users.find((u) => u.id === user.id);
  return { hash: found?.passwordHash, demo: process.env.NODE_ENV === "production" ? undefined : LOCAL_DEMO_PASSWORDS[user.email] };
}

/**
 * Konfirmasi ulang untuk tindakan yang sulit dibatalkan: alasan wajib, plus password staf.
 * Mengembalikan alasan untuk dicatat, atau respons penolakan.
 */
export async function confirmAction(user: SessionUser, body: unknown): Promise<{ reason: string } | NextResponse> {
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Alasan wajib diisi." }, { status: 400 });
  const limit = await checkRateLimitAsync(`admin-confirm:${user.id}`, 20, 300);
  if (!limit.allowed) return NextResponse.json({ error: "Terlalu banyak percobaan. Tunggu 5 menit." }, { status: 429 });

  const { hash, demo } = await passwordOf(user);
  const { reason, password } = parsed.data;
  if (hash || demo) {
    const ok = password ? (hash ? await verifyPassword(password, hash) : password === demo) : false;
    if (!ok) return NextResponse.json({ error: "Password kamu salah." }, { status: 403 });
    return { reason };
  }
  const age = await getSessionAgeMs();
  if (age === null || age > FRESH_MS) {
    return NextResponse.json({ error: "Keluar lalu masuk lagi dengan Google, kemudian ulangi dalam 15 menit." }, { status: 403 });
  }
  return { reason };
}
