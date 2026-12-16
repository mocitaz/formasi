import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { destroyOtherSessions, getCurrentUser, hashPassword, verifyPassword } from "@/lib/auth/session";
import { sendPasswordChangedEmail } from "@/lib/email/brevo";
import { checkRateLimitAsync } from "@/lib/cache/store";
import { getDb, isDbConfigured, schema } from "@/lib/db";
import { readRuntimeStore, writeRuntimeStore } from "@/lib/tryout/runtime";

const AvatarUrlSchema = z
  .string()
  .trim()
  .max(300_000, "Ukuran foto terlalu besar (maks. ~200 KB).")
  .refine(
    (v) =>
      /^data:image\/(webp|jpeg|jpg|png);base64,[A-Za-z0-9+/=]+$/.test(v) ||
      /^https:\/\/.+/.test(v) ||
      /^\/avatars\/preset-(0[1-9]|[12][0-9]|30)\.webp$/.test(v),
    "Format foto profil tidak valid.",
  );

const PatchProfileSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(80).optional(),
  avatarUrl: AvatarUrlSchema.nullable().optional(),
  jenjang: z.string().trim().max(24).nullable().optional(),
  prodiSlug: z.string().trim().max(140).nullable().optional(),
  prodiLabel: z.string().trim().max(180).nullable().optional(),
  jalurKebutuhan: z.enum(["UMUM", "CUMLAUDE", "DISABILITAS", "PAPUA", "DIASPORA"]).optional(),
  targetFormasiId: z.string().trim().max(80).nullable().optional(),
  targetInstansiSlug: z.string().trim().max(140).nullable().optional(),
  targetInstansiNama: z.string().trim().max(180).nullable().optional(),
  currentPassword: z.string().min(1).optional(),
  newPassword: z.string().min(8, "Password baru minimal 8 karakter").max(128).optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({ user, dbConfigured: isDbConfigured() });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON tidak valid." }, { status: 400 });
  }

  const parsed = PatchProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid." }, { status: 400 });
  }

  const { currentPassword, newPassword, ...profilePatch } = parsed.data;
  const wantsPasswordChange = Boolean(newPassword);
  if (wantsPasswordChange && !currentPassword) {
    return NextResponse.json({ error: "Masukkan password lama terlebih dahulu." }, { status: 400 });
  }
  if (wantsPasswordChange && !(await checkRateLimitAsync(`password:${user.id}`, 10, 600)).allowed) {
    return NextResponse.json({ error: "Terlalu banyak percobaan ganti password. Coba lagi nanti." }, { status: 429 });
  }

  if (!isDbConfigured()) {
    const runtime = await readRuntimeStore();
    const idx = runtime.users.findIndex((u) => u.id === user.id);
    if (idx < 0) {
      return NextResponse.json({ error: "Akun tidak ditemukan." }, { status: 404 });
    }

    let nextHash = runtime.users[idx].passwordHash;
    if (wantsPasswordChange && currentPassword && newPassword) {
      const ok = await verifyPassword(currentPassword, runtime.users[idx].passwordHash ?? "");
      if (!ok) {
        return NextResponse.json({ error: "Password lama tidak sesuai." }, { status: 400 });
      }
      nextHash = await hashPassword(newPassword);
    }

    runtime.users[idx] = {
      ...runtime.users[idx],
      ...(profilePatch.name ? { name: profilePatch.name } : {}),
      ...(profilePatch.avatarUrl !== undefined ? { avatarUrl: profilePatch.avatarUrl } : {}),
      ...(profilePatch.jalurKebutuhan ? { jalurKebutuhan: profilePatch.jalurKebutuhan } : {}),
      ...(profilePatch.jenjang !== undefined ? { jenjang: profilePatch.jenjang } : {}),
      ...(profilePatch.prodiSlug !== undefined ? { prodiSlug: profilePatch.prodiSlug } : {}),
      ...(profilePatch.prodiLabel !== undefined ? { prodiLabel: profilePatch.prodiLabel } : {}),
      ...(profilePatch.targetFormasiId !== undefined ? { targetFormasiId: profilePatch.targetFormasiId } : {}),
      ...(profilePatch.targetInstansiSlug !== undefined ? { targetInstansiSlug: profilePatch.targetInstansiSlug } : {}),
      ...(profilePatch.targetInstansiNama !== undefined ? { targetInstansiNama: profilePatch.targetInstansiNama } : {}),
      passwordHash: nextHash,
    };
    await writeRuntimeStore(runtime);
    if (wantsPasswordChange) {
    await destroyOtherSessions(user.id);
    void sendPasswordChangedEmail({ toEmail: user.email, toName: user.name, method: "change" });
  }
  const updated = await getCurrentUser();
    return NextResponse.json({ user: updated, passwordChanged: wantsPasswordChange });
  }

  const db = getDb();
  let nextDbHash: string | undefined;
  if (wantsPasswordChange && currentPassword && newPassword) {
    const rows = await db.select().from(schema.users).where(eq(schema.users.id, user.id)).limit(1);
    const dbUser = rows[0];
    if (!dbUser?.passwordHash) {
      return NextResponse.json({ error: "Akun ini belum memiliki password lokal." }, { status: 400 });
    }
    const ok = await verifyPassword(currentPassword, dbUser.passwordHash);
    if (!ok) {
      return NextResponse.json({ error: "Password lama tidak sesuai." }, { status: 400 });
    }
    nextDbHash = await hashPassword(newPassword);
  }

  await db
    .update(schema.users)
    .set({
      ...profilePatch,
      ...(nextDbHash ? { passwordHash: nextDbHash } : {}),
      updatedAt: new Date(),
    })
    .where(eq(schema.users.id, user.id));

  if (wantsPasswordChange) {
    await destroyOtherSessions(user.id);
    void sendPasswordChangedEmail({ toEmail: user.email, toName: user.name, method: "change" });
  }
  const updated = await getCurrentUser();
  return NextResponse.json({ user: updated, passwordChanged: wantsPasswordChange });
}
