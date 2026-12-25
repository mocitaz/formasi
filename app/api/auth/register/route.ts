import { recordRegistration } from "@/lib/analytics/events";
import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createSession, hashPassword } from "@/lib/auth/session";
import { checkRateLimitAsync, clientIp } from "@/lib/cache/store";
import { getDb, isDbConfigured, schema } from "@/lib/db";
import { isEmailConfigured, sendWelcomeEmail } from "@/lib/email/brevo";
import { verifyAndConsumeOtp } from "@/lib/email/otp";
import { readRuntimeStore, writeRuntimeStore, type ManagedUser } from "@/lib/tryout/runtime";

const RegisterSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(80),
  email: z.string().trim().email("Format email tidak valid").toLowerCase(),
  password: z.string().min(8, "Password minimal 8 karakter").max(128),
  otpCode: z.string().trim().optional(),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON tidak valid." }, { status: 400 });
  }

  const parsed = RegisterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid." }, { status: 400 });
  }

  const { name, email, password, otpCode } = parsed.data;
  const ipLimit = await checkRateLimitAsync(`register-ip:${clientIp(req)}`, 30, 600);
  if (!ipLimit.allowed) {
    return NextResponse.json({ error: "Terlalu banyak pendaftaran dari jaringan ini. Coba lagi nanti." }, { status: 429 });
  }
  const rl = await checkRateLimitAsync(`register:${email}`, 10, 600);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Terlalu banyak percobaan pendaftaran. Coba lagi nanti." }, { status: 429 });
  }
  const passwordHash = await hashPassword(password);

  if (!isDbConfigured()) {
    const runtime = await readRuntimeStore();
    if (runtime.users.some((u) => u.email.toLowerCase() === email)) {
      return NextResponse.json({ error: "Email sudah terdaftar. Silakan masuk." }, { status: 409 });
    }
    const created: ManagedUser = {
      id: `usr-${crypto.randomBytes(4).toString("hex")}`,
      name,
      email,
      passwordHash,
      role: "USER",
      status: "ACTIVE",
      jalurKebutuhan: "UMUM",
      targetInstansiSlug: null,
      targetInstansiNama: null,
      activeTier: "FREE",
      attemptsCount: 0,
      createdAt: new Date().toISOString(),
    };
    runtime.users.unshift(created);
    await writeRuntimeStore(runtime);
    await createSession(created.id, { method: "email", registered: true });
    return NextResponse.json(
      { user: { id: created.id, email: created.email, name: created.name, role: created.role } },
      { status: 201 },
    );
  }

  const db = getDb();
  const existing = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, email)).limit(1);
  if (existing.length > 0) {
    return NextResponse.json({ error: "Email sudah terdaftar. Silakan masuk." }, { status: 409 });
  }

  const requireOtp = isEmailConfigured();
  if (requireOtp) {
    if (!otpCode) {
      return NextResponse.json({ error: "Masukkan kode OTP 6 digit yang dikirim ke emailmu.", requireOtp: true }, { status: 400 });
    }
    const verified = await verifyAndConsumeOtp({ email, purpose: "VERIFY_EMAIL", code: otpCode });
    if (!verified.ok) {
      return NextResponse.json({ error: verified.error }, { status: 400 });
    }
  }

  const [created] = await db
    .insert(schema.users)
    .values({
      name,
      email,
      passwordHash,
      emailVerifiedAt: requireOtp ? new Date() : null,
    })
    .returning({ id: schema.users.id, email: schema.users.email, name: schema.users.name, role: schema.users.role });

  await createSession(created.id, { method: "email", registered: true });
  await recordRegistration(created.id);
  void sendWelcomeEmail({ toEmail: created.email, toName: created.name });
  return NextResponse.json({ user: created }, { status: 201 });
}
