import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createSession, verifyPassword } from "@/lib/auth/session";
import { checkRateLimitAsync, clientIp } from "@/lib/cache/store";
import { ensureUserStatusColumn, getDb, isDbConfigured, schema } from "@/lib/db";
import { readRuntimeStore } from "@/lib/tryout/runtime";

const LoginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid").toLowerCase(),
  password: z.string().min(1, "Password wajib diisi"),
});

// Password default khusus akun seed di mode Local Sandbox (tanpa PostgreSQL)
const LOCAL_DEMO_PASSWORDS: Record<string, string> = {
  "admin@formasi.web.id": "admin123",
  "editor@formasi.web.id": "editor123",
  "peserta@formasi.web.id": "peserta123",
};

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON tidak valid." }, { status: 400 });
  }

  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid." }, { status: 400 });
  }

  const { email, password } = parsed.data;
  const ipLimit = await checkRateLimitAsync(`login-ip:${clientIp(req)}`, 60, 300);
  if (!ipLimit.allowed) {
    return NextResponse.json({ error: "Terlalu banyak percobaan login dari jaringan ini. Tunggu 5 menit lagi." }, { status: 429 });
  }
  const rl = await checkRateLimitAsync(`login:${email}`, 15, 300);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Terlalu banyak percobaan login. Tunggu 5 menit lagi." }, { status: 429 });
  }

  if (!isDbConfigured()) {
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { error: "Layanan autentikasi sedang dalam pemeliharaan. Coba beberapa saat lagi." },
        { status: 503 },
      );
    }
    const runtime = await readRuntimeStore();
    const user = runtime.users.find((u) => u.email.toLowerCase() === email);
    if (!user) return NextResponse.json({ error: "Email atau password salah." }, { status: 401 });
    if (user.status === "SUSPENDED") {
      return NextResponse.json({ error: "Akun sedang disuspend oleh Admin." }, { status: 403 });
    }
    const demoPass = LOCAL_DEMO_PASSWORDS[email];
    const ok = user.passwordHash
      ? await verifyPassword(password, user.passwordHash)
      : Boolean(demoPass && password === demoPass);

    if (!ok) return NextResponse.json({ error: "Email atau password salah." }, { status: 401 });

    await createSession(user.id);
    return NextResponse.json({
      user: { id: user.id, email: user.email, name: user.name, role: user.role, activeTier: user.activeTier },
    });
  }

  await ensureUserStatusColumn();
  const db = getDb();
  const rows = await db
    .select({
      id: schema.users.id,
      email: schema.users.email,
      name: schema.users.name,
      role: schema.users.role,
      status: schema.users.status,
      passwordHash: schema.users.passwordHash,
    })
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1);

  const user = rows[0];
  if (!user || !user.passwordHash) {
    return NextResponse.json({ error: "Email atau password salah." }, { status: 401 });
  }
  if (user.status === "SUSPENDED") {
    return NextResponse.json({ error: "Akun sedang disuspend oleh Admin." }, { status: 403 });
  }

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    return NextResponse.json({ error: "Email atau password salah." }, { status: 401 });
  }

  await createSession(user.id);
  return NextResponse.json({
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  });
}
