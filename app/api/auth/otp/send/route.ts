import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { checkRateLimitAsync, clientIp } from "@/lib/cache/store";
import { getDb, isDbConfigured, schema } from "@/lib/db";
import { isEmailConfigured, sendOtpEmail } from "@/lib/email/brevo";
import { issueOtpCode } from "@/lib/email/otp";

const SendOtpSchema = z.object({
  email: z.string().trim().email("Format email tidak valid").toLowerCase(),
  name: z.string().trim().max(80).optional(),
  purpose: z.enum(["VERIFY_EMAIL", "RESET_PASSWORD"]),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = SendOtpSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid." }, { status: 400 });
  }

  if (!isDbConfigured() || !isEmailConfigured()) {
    return NextResponse.json({ error: "Layanan email OTP belum aktif di server." }, { status: 503 });
  }

  const { email, name, purpose } = parsed.data;
  const ipLimit = await checkRateLimitAsync(`otp-ip:${clientIp(req)}`, 30, 900);
  if (!ipLimit.allowed) {
    return NextResponse.json({ error: "Terlalu banyak permintaan kode OTP dari jaringan ini. Coba lagi nanti." }, { status: 429 });
  }
  const rl = await checkRateLimitAsync(`otp:${purpose}:${email}`, 6, 900);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Terlalu banyak permintaan kode OTP. Coba lagi beberapa menit lagi." }, { status: 429 });
  }

  const db = getDb();
  const existing = await db
    .select({ id: schema.users.id, name: schema.users.name })
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1);

  if (purpose === "VERIFY_EMAIL") {
    if (existing.length > 0) {
      return NextResponse.json({ error: "Email sudah terdaftar. Silakan langsung masuk." }, { status: 409 });
    }
  } else {
    // RESET_PASSWORD: jangan bocorkan apakah email terdaftar atau tidak (anti-enumeration)
    if (existing.length === 0) {
      return NextResponse.json({
        sent: true,
        message: "Jika email terdaftar, kode OTP reset password telah dikirim ke inbox Anda.",
      });
    }
  }

  const validMinutes = purpose === "RESET_PASSWORD" ? 15 : 10;
  const issued = await issueOtpCode({ email, purpose, validMinutes });
  if (!issued.ok) {
    return NextResponse.json({ error: issued.error, retryAfterSec: issued.retryAfterSec }, { status: 429 });
  }

  const mailed = await sendOtpEmail({
    toEmail: email,
    toName: name || existing[0]?.name || email,
    code: issued.code,
    purpose,
    validMinutes,
  });

  if (!mailed.ok) {
    return NextResponse.json({ error: mailed.error ?? "Gagal mengirim email OTP." }, { status: 502 });
  }

  return NextResponse.json({
    sent: true,
    validMinutes,
    message:
      purpose === "RESET_PASSWORD"
        ? "Jika email terdaftar, kode OTP reset password telah dikirim ke inbox Anda."
        : "Kode OTP 6 digit telah dikirim ke email Anda. Cek inbox atau folder Spam.",
  });
}
