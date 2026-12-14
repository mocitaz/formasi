import crypto from "node:crypto";
import { and, desc, eq, isNull, lt, sql } from "drizzle-orm";
import { getDb, isDbConfigured, schema } from "@/lib/db";

export type OtpPurpose = "VERIFY_EMAIL" | "RESET_PASSWORD";

const RESEND_COOLDOWN_SEC = 60;
const MAX_VERIFY_ATTEMPTS = 5;

function hashOtp(email: string, purpose: OtpPurpose, code: string): string {
  return crypto
    .createHash("sha256")
    .update(`${email.toLowerCase()}:${purpose}:${code.trim()}`)
    .digest("hex");
}

function generateSixDigitCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export async function issueOtpCode(input: {
  email: string;
  purpose: OtpPurpose;
  validMinutes: number;
}): Promise<{ ok: true; code: string } | { ok: false; error: string; retryAfterSec?: number }> {
  const email = input.email.trim().toLowerCase();
  if (!isDbConfigured()) {
    return { ok: false, error: "Database belum aktif untuk fitur OTP." };
  }

  const db = getDb();
  const latest = await db
    .select({ id: schema.emailOtpCodes.id, createdAt: schema.emailOtpCodes.createdAt })
    .from(schema.emailOtpCodes)
    .where(and(eq(schema.emailOtpCodes.email, email), eq(schema.emailOtpCodes.purpose, input.purpose), isNull(schema.emailOtpCodes.consumedAt)))
    .orderBy(desc(schema.emailOtpCodes.createdAt))
    .limit(1);

  if (latest.length > 0) {
    const elapsedSec = Math.floor((Date.now() - latest[0].createdAt.getTime()) / 1000);
    if (elapsedSec < RESEND_COOLDOWN_SEC) {
      const wait = RESEND_COOLDOWN_SEC - elapsedSec;
      return {
        ok: false,
        error: `Tunggu ${wait} detik sebelum meminta kode OTP baru.`,
        retryAfterSec: wait,
      };
    }
  }

  // Tandai OTP lama untuk email+purpose yang sama sebagai tidak berlaku
  await db
    .update(schema.emailOtpCodes)
    .set({ consumedAt: new Date() })
    .where(and(eq(schema.emailOtpCodes.email, email), eq(schema.emailOtpCodes.purpose, input.purpose), isNull(schema.emailOtpCodes.consumedAt)));

  const code = generateSixDigitCode();
  const expiresAt = new Date(Date.now() + input.validMinutes * 60 * 1000);

  await db.insert(schema.emailOtpCodes).values({
    email,
    purpose: input.purpose,
    codeHash: hashOtp(email, input.purpose, code),
    expiresAt,
  });

  return { ok: true, code };
}

export async function verifyAndConsumeOtp(input: {
  email: string;
  purpose: OtpPurpose;
  code: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const email = input.email.trim().toLowerCase();
  const code = input.code.trim();
  if (!/^\d{6}$/.test(code)) {
    return { ok: false, error: "Kode OTP harus 6 digit angka." };
  }
  if (!isDbConfigured()) {
    return { ok: false, error: "Database belum aktif." };
  }

  const db = getDb();
  const rows = await db
    .select()
    .from(schema.emailOtpCodes)
    .where(and(eq(schema.emailOtpCodes.email, email), eq(schema.emailOtpCodes.purpose, input.purpose), isNull(schema.emailOtpCodes.consumedAt)))
    .orderBy(desc(schema.emailOtpCodes.createdAt))
    .limit(1);

  const rec = rows[0];
  if (!rec) {
    return { ok: false, error: "Kode OTP tidak ditemukan atau sudah digunakan. Silakan minta kode baru." };
  }
  if (rec.expiresAt.getTime() < Date.now()) {
    await db.update(schema.emailOtpCodes).set({ consumedAt: new Date() }).where(eq(schema.emailOtpCodes.id, rec.id));
    return { ok: false, error: "Kode OTP sudah kedaluwarsa. Silakan minta kode baru." };
  }
  if (rec.attempts >= MAX_VERIFY_ATTEMPTS) {
    await db.update(schema.emailOtpCodes).set({ consumedAt: new Date() }).where(eq(schema.emailOtpCodes.id, rec.id));
    return { ok: false, error: "Terlalu banyak percobaan salah. Silakan minta kode OTP baru." };
  }

  const expected = hashOtp(email, input.purpose, code);
  if (expected !== rec.codeHash) {
    const updatedWrong = await db
      .update(schema.emailOtpCodes)
      .set({
        attempts: sql`${schema.emailOtpCodes.attempts} + 1`,
        consumedAt: sql`CASE WHEN ${schema.emailOtpCodes.attempts} + 1 >= ${MAX_VERIFY_ATTEMPTS} THEN NOW() ELSE ${schema.emailOtpCodes.consumedAt} END`,
      })
      .where(
        and(
          eq(schema.emailOtpCodes.id, rec.id),
          isNull(schema.emailOtpCodes.consumedAt),
          lt(schema.emailOtpCodes.attempts, MAX_VERIFY_ATTEMPTS),
        ),
      )
      .returning({ attempts: schema.emailOtpCodes.attempts });
    if (updatedWrong.length === 0) {
      return { ok: false, error: "Terlalu banyak percobaan salah atau OTP sudah tidak berlaku. Silakan minta kode baru." };
    }
    return { ok: false, error: "Kode OTP salah. Periksa kembali email Anda." };
  }

  const consumed = await db
    .update(schema.emailOtpCodes)
    .set({ consumedAt: new Date() })
    .where(
      and(
        eq(schema.emailOtpCodes.id, rec.id),
        isNull(schema.emailOtpCodes.consumedAt),
        lt(schema.emailOtpCodes.attempts, MAX_VERIFY_ATTEMPTS),
      ),
    )
    .returning({ id: schema.emailOtpCodes.id });

  if (consumed.length === 0) {
    return { ok: false, error: "Kode OTP sudah digunakan atau melebihi batas percobaan. Silakan minta kode baru." };
  }
  return { ok: true };
}
