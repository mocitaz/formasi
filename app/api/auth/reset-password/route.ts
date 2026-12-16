import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { hashPassword } from "@/lib/auth/session";
import { checkRateLimitAsync, clientIp } from "@/lib/cache/store";
import { getDb, isDbConfigured, schema } from "@/lib/db";
import { verifyAndConsumeOtp } from "@/lib/email/otp";
import { sendPasswordChangedEmail } from "@/lib/email/brevo";

const ResetSchema = z.object({
  email: z.string().trim().email("Format email tidak valid").toLowerCase(),
  otpCode: z.string().trim().regex(/^\d{6}$/, "Kode OTP harus 6 digit angka"),
  newPassword: z.string().min(8, "Password baru minimal 8 karakter").max(128),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = ResetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid." }, { status: 400 });
  }

  if (!isDbConfigured()) {
    return NextResponse.json({ error: "Fitur reset password membutuhkan database aktif." }, { status: 503 });
  }

  const { email, otpCode, newPassword } = parsed.data;
  const ipRl = await checkRateLimitAsync(`reset-ip:${clientIp(req)}`, 30, 600);
  if (!ipRl.allowed) {
    return NextResponse.json({ error: "Terlalu banyak percobaan dari jaringan ini. Coba lagi nanti." }, { status: 429 });
  }
  const rl = await checkRateLimitAsync(`reset:${email}`, 10, 600);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Terlalu banyak percobaan. Coba lagi nanti." }, { status: 429 });
  }

  const verified = await verifyAndConsumeOtp({ email, purpose: "RESET_PASSWORD", code: otpCode });
  if (!verified.ok) {
    return NextResponse.json({ error: verified.error }, { status: 400 });
  }

  const db = getDb();
  const rows = await db
    .select({ id: schema.users.id, name: schema.users.name })
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1);
  if (rows.length === 0) {
    return NextResponse.json({ error: "Akun tidak ditemukan." }, { status: 404 });
  }

  const passwordHash = await hashPassword(newPassword);
  await db
    .update(schema.users)
    .set({ passwordHash, emailVerifiedAt: new Date(), updatedAt: new Date() })
    .where(eq(schema.users.id, rows[0].id));

  // Cabut seluruh sesi lama demi keamanan
  await db.delete(schema.sessions).where(eq(schema.sessions.userId, rows[0].id));

  void sendPasswordChangedEmail({
    toEmail: email,
    toName: rows[0].name || email,
    method: "reset",
  });

  return NextResponse.json({ ok: true, message: "Password berhasil diperbarui. Silakan masuk dengan password baru." });
}
