import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { checkAdminAccess } from "@/lib/auth/admin";
import { listManagedUsers, setPgUserTier } from "@/lib/auth/admin-users";
import { hashPassword } from "@/lib/auth/session";
import { ensureUserStatusColumn, getDb, isDbConfigured, schema } from "@/lib/db";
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
  const users = await listManagedUsers();
  return NextResponse.json({ users });
}

export async function POST(req: Request) {
  const access = await checkAdminAccess({ adminOnly: true });
  if (!access.ok) return NextResponse.json({ error: "Khusus ADMIN." }, { status: access.reason === "unauthenticated" ? 401 : 403 });

  const body = await req.json().catch(() => null);
  const parsed = CreateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data user tidak valid." }, { status: 400 });
  }

  const tempPassword = `PC-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  if (isDbConfigured()) {
    await ensureUserStatusColumn();
    const db = getDb();
    const dup = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, parsed.data.email)).limit(1);
    if (dup.length > 0) return NextResponse.json({ error: "Email sudah terdaftar." }, { status: 409 });

    const [created] = await db
      .insert(schema.users)
      .values({
        name: parsed.data.name,
        email: parsed.data.email,
        passwordHash: await hashPassword(tempPassword),
        role: parsed.data.role,
        targetInstansiNama: parsed.data.targetInstansiNama ?? null,
      })
      .returning();

    if (parsed.data.activeTier !== "FREE") {
      await setPgUserTier(created.id, parsed.data.activeTier);
    }

    await appendAuditLog(access.user.email, "CREATE_USER", created.email, `Role ${created.role} · Paket ${parsed.data.activeTier}`);
    const user: Omit<ManagedUser, "passwordHash"> = {
      id: created.id,
      name: created.name,
      email: created.email,
      avatarUrl: created.avatarUrl ?? null,
      role: created.role,
      status: "ACTIVE",
      jalurKebutuhan: created.jalurKebutuhan,
      targetInstansiNama: created.targetInstansiNama ?? null,
      activeTier: created.role === "ADMIN" || created.role === "EDITOR" ? "ALL_ACCESS" : parsed.data.activeTier,
      attemptsCount: 0,
      createdAt: created.createdAt.toISOString(),
    };
    return NextResponse.json({ user, tempPassword }, { status: 201 });
  }

  const runtime = await readRuntimeStore();
  if (runtime.users.some((u) => u.email.toLowerCase() === parsed.data.email)) {
    return NextResponse.json({ error: "Email sudah terdaftar." }, { status: 409 });
  }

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

  if (isDbConfigured()) {
    await ensureUserStatusColumn();
    const db = getDb();
    const rows = await db.select().from(schema.users).where(eq(schema.users.id, parsed.data.id)).limit(1);
    const target = rows[0];
    if (!target) return NextResponse.json({ error: "User tidak ditemukan." }, { status: 404 });

    if (parsed.data.action === "reset_password") {
      const tempPassword = `PC-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
      await db
        .update(schema.users)
        .set({ passwordHash: await hashPassword(tempPassword), updatedAt: new Date() })
        .where(eq(schema.users.id, target.id));
      await db.delete(schema.sessions).where(eq(schema.sessions.userId, target.id));
      await appendAuditLog(access.user.email, "RESET_PASSWORD", target.email, "Password direset & sesi lama dicabut");
      const users = await listManagedUsers();
      const updated = users.find((u) => u.id === target.id);
      return NextResponse.json({ user: updated, tempPassword });
    }

    if (target.id === access.user.id && parsed.data.status === "SUSPENDED") {
      return NextResponse.json({ error: "Tidak dapat menonaktifkan akun sendiri." }, { status: 400 });
    }

    const userPatch: { role?: "USER" | "EDITOR" | "ADMIN"; status?: string; updatedAt: Date } = {
      updatedAt: new Date(),
    };
    if (parsed.data.role && parsed.data.role !== target.role) {
      userPatch.role = parsed.data.role;
    }
    if (parsed.data.status && parsed.data.status !== target.status) {
      userPatch.status = parsed.data.status;
    }
    if (userPatch.role !== undefined || userPatch.status !== undefined) {
      await db.update(schema.users).set(userPatch).where(eq(schema.users.id, target.id));
    }
    if (parsed.data.status === "SUSPENDED") {
      await db.delete(schema.sessions).where(eq(schema.sessions.userId, target.id));
    }
    if (parsed.data.activeTier) {
      await setPgUserTier(target.id, parsed.data.activeTier);
    }

    await appendAuditLog(
      access.user.email,
      "UPDATE_USER",
      target.email,
      `Role=${parsed.data.role ?? target.role}, Status=${parsed.data.status ?? target.status}, Tier=${parsed.data.activeTier ?? "unchanged"}`,
    );
    const users = await listManagedUsers();
    const updated = users.find((u) => u.id === target.id);
    return NextResponse.json({ user: updated });
  }

  const runtime = await readRuntimeStore();
  const idx = runtime.users.findIndex((u) => u.id === parsed.data.id);
  if (idx < 0) return NextResponse.json({ error: "User tidak ditemukan." }, { status: 404 });

  if (parsed.data.action === "reset_password") {
    const tempPassword = `PC-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    runtime.users[idx].passwordHash = await hashPassword(tempPassword);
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

  if (isDbConfigured()) {
    const db = getDb();
    const rows = await db.select({ id: schema.users.id, email: schema.users.email, name: schema.users.name }).from(schema.users).where(eq(schema.users.id, id)).limit(1);
    const target = rows[0];
    if (!target) return NextResponse.json({ error: "User tidak ditemukan." }, { status: 404 });
    await db.delete(schema.users).where(eq(schema.users.id, id));
    await appendAuditLog(access.user.email, "DELETE_USER", target.email, `User ${target.name} dihapus`);
    return NextResponse.json({ deleted: true });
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
