import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { checkAdminAccess } from "@/lib/auth/admin";
import { hashPassword } from "@/lib/auth/session";
import { appendAuditLog, readRuntimeStore, writeRuntimeStore, type ManagedUser } from "@/lib/tryout/runtime";

const CreateUserSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  role: z.enum(["USER", "EDITOR", "ADMIN"]).default("USER"),
  activeTier: z.enum(["FREE", "ECERAN", "SKD_INTENSIF", "ALL_ACCESS"]).default("FREE"),
  targetInstansiNama: z.string().trim().max(120).nullable().optional(),
});

const PatchUserSchema = z.object({
  id: z.string().min(1),
  action: z.enum(["update", "reset_password"]),
  role: z.enum(["USER", "EDITOR", "ADMIN"]).optional(),
  status: z.enum(["ACTIVE", "SUSPENDED"]).optional(),
  activeTier: z.enum(["FREE", "ECERAN", "SKD_INTENSIF", "ALL_ACCESS"]).optional(),
});

function stripPassword(u: ManagedUser) {
  const safe = { ...u };
  delete safe.passwordHash;
  return safe;
}

export async function GET() {
  const access = await checkAdminAccess({ adminOnly: true });
  if (!access.ok) return NextResponse.json({ error: "Khusus ADMIN." }, { status: access.reason === "unauthenticated" ? 401 : 403 });
  const runtime = await readRuntimeStore();
  return NextResponse.json({ users: runtime.users.map(stripPassword) });
}

export async function POST(req: Request) {
  const access = await checkAdminAccess({ adminOnly: true });
  if (!access.ok) return NextResponse.json({ error: "Khusus ADMIN." }, { status: access.reason === "unauthenticated" ? 401 : 403 });

  const body = await req.json().catch(() => null);
  const parsed = CreateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data user tidak valid." }, { status: 400 });
  }

  const runtime = await readRuntimeStore();
  if (runtime.users.some((u) => u.email.toLowerCase() === parsed.data.email)) {
    return NextResponse.json({ error: "Email sudah terdaftar." }, { status: 409 });
  }

  const tempPassword = `PC-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const user: ManagedUser = {
    id: `usr-${crypto.randomBytes(4).toString("hex")}`,
    name: parsed.data.name,
    email: parsed.data.email,
    passwordHash: await hashPassword(tempPassword),
    role: parsed.data.role,
    status: "ACTIVE",
    jalurKebutuhan: "UMUM",
    targetInstansiNama: parsed.data.targetInstansiNama ?? null,
    activeTier: parsed.data.activeTier,
    attemptsCount: 0,
    createdAt: new Date().toISOString(),
  };
  runtime.users.unshift(user);
  await writeRuntimeStore(runtime);
  await appendAuditLog(access.user.email, "CREATE_USER", user.email, `Role ${user.role} · Paket ${user.activeTier}`);
  return NextResponse.json({ user: stripPassword(user), tempPassword }, { status: 201 });
}

export async function PATCH(req: Request) {
  const access = await checkAdminAccess({ adminOnly: true });
  if (!access.ok) return NextResponse.json({ error: "Khusus ADMIN." }, { status: access.reason === "unauthenticated" ? 401 : 403 });

  const body = await req.json().catch(() => null);
  const parsed = PatchUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Payload update user tidak valid." }, { status: 400 });
  }

  const runtime = await readRuntimeStore();
  const idx = runtime.users.findIndex((u) => u.id === parsed.data.id);
  if (idx < 0) return NextResponse.json({ error: "User tidak ditemukan." }, { status: 404 });

  if (parsed.data.action === "reset_password") {
    const tempPassword = `PC-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    runtime.users[idx].passwordHash = await hashPassword(tempPassword);
    // Cabut semua sesi aktif user tersebut agar wajib login dengan password baru
    runtime.localSessions = runtime.localSessions.filter((s) => s.userId !== runtime.users[idx].id);
    await writeRuntimeStore(runtime);
    await appendAuditLog(access.user.email, "RESET_PASSWORD", runtime.users[idx].email, "Password direset & sesi lama dicabut");
    return NextResponse.json({ user: stripPassword(runtime.users[idx]), tempPassword });
  }

  if (parsed.data.id === access.user.id && parsed.data.status === "SUSPENDED") {
    return NextResponse.json({ error: "Tidak dapat men-suspend akun sendiri." }, { status: 400 });
  }

  runtime.users[idx] = {
    ...runtime.users[idx],
    ...(parsed.data.role ? { role: parsed.data.role } : {}),
    ...(parsed.data.status ? { status: parsed.data.status } : {}),
    ...(parsed.data.activeTier ? { activeTier: parsed.data.activeTier } : {}),
  };
  if (parsed.data.status === "SUSPENDED") {
    runtime.localSessions = runtime.localSessions.filter((s) => s.userId !== runtime.users[idx].id);
  }
  await writeRuntimeStore(runtime);
  await appendAuditLog(
    access.user.email,
    "UPDATE_USER",
    runtime.users[idx].email,
    `Role=${runtime.users[idx].role}, Status=${runtime.users[idx].status}, Tier=${runtime.users[idx].activeTier}`,
  );
  return NextResponse.json({ user: stripPassword(runtime.users[idx]) });
}

export async function DELETE(req: Request) {
  const access = await checkAdminAccess({ adminOnly: true });
  if (!access.ok) return NextResponse.json({ error: "Khusus ADMIN." }, { status: access.reason === "unauthenticated" ? 401 : 403 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Parameter id wajib diisi." }, { status: 400 });
  if (id === access.user.id) {
    return NextResponse.json({ error: "Tidak dapat menghapus akun admin yang sedang digunakan." }, { status: 400 });
  }

  const runtime = await readRuntimeStore();
  const target = runtime.users.find((u) => u.id === id);
  if (!target) return NextResponse.json({ error: "User tidak ditemukan." }, { status: 404 });
  runtime.users = runtime.users.filter((u) => u.id !== id);
  runtime.localSessions = runtime.localSessions.filter((s) => s.userId !== id);
  await writeRuntimeStore(runtime);
  await appendAuditLog(access.user.email, "DELETE_USER", target.email, `User ${target.name} dihapus`);
  return NextResponse.json({ deleted: true });
}
