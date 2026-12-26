import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { staffRoute } from "@/lib/auth/admin-api";
import { confirmAction } from "@/lib/auth/confirm";
import { getManagedUser, PaidAccessError, userPage, setPgUserTier } from "@/lib/auth/admin-users";
import { hashPassword } from "@/lib/auth/session";
import { ensureUserStatusColumn, getDb, isDbConfigured, schema, type DbOrTx } from "@/lib/db";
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

/** 12 karakter acak tanpa huruf yang mudah tertukar (0/O, 1/I/L). */
function newTempPassword(): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const pick = () => Array.from({ length: 4 }, () => chars[crypto.randomInt(chars.length)]).join("");
  return `${pick()}-${pick()}-${pick()}`;
}

const SELF = "Peran dan status akun sendiri tidak bisa diubah. Minta admin lain melakukannya.";
const HAS_HISTORY = "Akun ini punya riwayat ujian atau pembayaran, jadi tidak bisa dihapus. Pakai Nonaktifkan.";
const LAST_ADMIN = "Ini admin aktif terakhir. Jadikan orang lain admin dulu supaya panel tetap bisa dikelola.";

/** Admin aktif selain `id`. Barisnya dikunci supaya dua admin tidak bisa saling menurunkan pada saat bersamaan. */
async function otherAdminExists(tx: DbOrTx, id: string): Promise<boolean> {
  const t = schema.users;
  const rows = await tx.select({ id: t.id, status: t.status }).from(t).where(eq(t.role, "ADMIN")).orderBy(t.id).for("update");
  return rows.some((r) => r.id !== id && r.status !== "SUSPENDED");
}

function stripPassword(u: ManagedUser) {
  const safe = { ...u };
  delete safe.passwordHash;
  return safe;
}

export const GET = staffRoute("ADMIN", async ({ req }) => {
  return NextResponse.json(await userPage(new URL(req.url).searchParams));
});

export const POST = staffRoute("ADMIN", async ({ req, user: me }) => {

  const body = await req.json().catch(() => null);
  const parsed = CreateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data user tidak valid." }, { status: 400 });
  }

  const tempPassword = newTempPassword();

  if (isDbConfigured()) {
    await ensureUserStatusColumn();
    const db = getDb();
    const dup = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, parsed.data.email)).limit(1);
    if (dup.length > 0) return NextResponse.json({ error: "Email sudah terdaftar." }, { status: 409 });
    const confirmed = await confirmAction(me, body);
    if (confirmed instanceof NextResponse) return confirmed;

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

    await appendAuditLog(me.email, "CREATE_USER", created.email, `Role ${created.role} · Paket ${parsed.data.activeTier} · alasan: ${confirmed.reason}`);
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
  const confirmed = await confirmAction(me, body);
  if (confirmed instanceof NextResponse) return confirmed;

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
  await appendAuditLog(me.email, "CREATE_USER", user.email, `Role ${user.role} · Paket ${user.activeTier} · alasan: ${confirmed.reason}`);
  return NextResponse.json({ user: stripPassword(user), tempPassword }, { status: 201 });
});

export const PATCH = staffRoute("ADMIN", async ({ req, user: me }) => {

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

    const losesAdmin = target.role === "ADMIN" && ((parsed.data.role ?? "ADMIN") !== "ADMIN" || parsed.data.status === "SUSPENDED");
    if (parsed.data.action === "update" && target.id === me.id && (losesAdmin || parsed.data.status === "SUSPENDED")) {
      return NextResponse.json({ error: SELF }, { status: 400 });
    }
    const confirmed = await confirmAction(me, body);
    if (confirmed instanceof NextResponse) return confirmed;

    if (parsed.data.action === "reset_password") {
      const tempPassword = newTempPassword();
      await db
        .update(schema.users)
        .set({ passwordHash: await hashPassword(tempPassword), updatedAt: new Date() })
        .where(eq(schema.users.id, target.id));
      await db.delete(schema.sessions).where(eq(schema.sessions.userId, target.id));
      await appendAuditLog(me.email, "RESET_PASSWORD", target.email, `Password direset & sesi lama dicabut · alasan: ${confirmed.reason}`);
      const updated = await getManagedUser(target.id);
      return NextResponse.json({ user: updated, tempPassword });
    }

    // Lebih dulu, karena bisa ditolak. Dengan begitu peran dan status tidak berubah sebagian.
    if (parsed.data.activeTier) {
      try {
        await setPgUserTier(target.id, parsed.data.activeTier);
      } catch (error) {
        if (error instanceof PaidAccessError) return NextResponse.json({ error: error.message }, { status: 409 });
        throw error;
      }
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
      const ok = await db.transaction(async (tx) => {
        if (losesAdmin && !(await otherAdminExists(tx, target.id))) return false;
        await tx.update(schema.users).set(userPatch).where(eq(schema.users.id, target.id));
        return true;
      });
      if (!ok) return NextResponse.json({ error: LAST_ADMIN }, { status: 400 });
    }
    if (parsed.data.status === "SUSPENDED") {
      await db.delete(schema.sessions).where(eq(schema.sessions.userId, target.id));
    }
    await appendAuditLog(
      me.email,
      "UPDATE_USER",
      target.email,
      [
        userPatch.role ? `Peran ${target.role} → ${userPatch.role}` : "",
        userPatch.status ? `Status ${target.status} → ${userPatch.status}` : "",
        parsed.data.activeTier ? `Paket → ${parsed.data.activeTier}` : "",
        `alasan: ${confirmed.reason}`,
      ]
        .filter(Boolean)
        .join(" · "),
    );
    const updated = await getManagedUser(target.id);
    return NextResponse.json({ user: updated });
  }

  const runtime = await readRuntimeStore();
  const idx = runtime.users.findIndex((u) => u.id === parsed.data.id);
  if (idx < 0) return NextResponse.json({ error: "User tidak ditemukan." }, { status: 404 });

  // Admin yang sedang login selalu tersisa sebagai admin aktif, jadi cukup melindungi akunnya sendiri
  if (parsed.data.action === "update" && parsed.data.id === me.id && (parsed.data.status === "SUSPENDED" || (parsed.data.role ?? "ADMIN") !== "ADMIN")) {
    return NextResponse.json({ error: SELF }, { status: 400 });
  }
  const confirmed = await confirmAction(me, body);
  if (confirmed instanceof NextResponse) return confirmed;

  if (parsed.data.action === "reset_password") {
    const tempPassword = newTempPassword();
    runtime.users[idx].passwordHash = await hashPassword(tempPassword);
    runtime.localSessions = runtime.localSessions.filter((s) => s.userId !== runtime.users[idx].id);
    await writeRuntimeStore(runtime);
    await appendAuditLog(me.email, "RESET_PASSWORD", runtime.users[idx].email, `Password direset & sesi lama dicabut · alasan: ${confirmed.reason}`);
    return NextResponse.json({ user: stripPassword(runtime.users[idx]), tempPassword });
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
    me.email,
    "UPDATE_USER",
    runtime.users[idx].email,
    `Role=${runtime.users[idx].role}, Status=${runtime.users[idx].status}, Tier=${runtime.users[idx].activeTier} · alasan: ${confirmed.reason}`,
  );
  return NextResponse.json({ user: stripPassword(runtime.users[idx]) });
});

export const DELETE = staffRoute("ADMIN", async ({ req, user: me }) => {
  const id = new URL(req.url).searchParams.get("id");
  const body = await req.json().catch(() => null);
  if (!id) return NextResponse.json({ error: "Parameter id wajib diisi." }, { status: 400 });
  if (id === me.id) {
    return NextResponse.json({ error: "Tidak dapat menghapus akun admin yang sedang digunakan." }, { status: 400 });
  }

  if (isDbConfigured()) {
    const db = getDb();
    const rows = await db.select({ id: schema.users.id, email: schema.users.email, name: schema.users.name }).from(schema.users).where(eq(schema.users.id, id)).limit(1);
    const target = rows[0];
    if (!target) return NextResponse.json({ error: "User tidak ditemukan." }, { status: 404 });
    const [attempt] = await db.select({ id: schema.appAttempts.id }).from(schema.appAttempts).where(eq(schema.appAttempts.userEmail, target.email)).limit(1);
    const [order] = await db.select({ id: schema.appOrders.id }).from(schema.appOrders)
      .where(and(eq(schema.appOrders.userEmail, target.email), eq(schema.appOrders.status, "PAID"))).limit(1);
    if (attempt || order) return NextResponse.json({ error: HAS_HISTORY }, { status: 409 });
    const confirmed = await confirmAction(me, body);
    if (confirmed instanceof NextResponse) return confirmed;
    const ok = await db.transaction(async (tx) => {
      if (!(await otherAdminExists(tx, id))) return false;
      await tx.delete(schema.users).where(eq(schema.users.id, id));
      return true;
    });
    if (!ok) return NextResponse.json({ error: LAST_ADMIN }, { status: 400 });
    await appendAuditLog(me.email, "DELETE_USER", target.email, `User ${target.name} dihapus · alasan: ${confirmed.reason}`);
    return NextResponse.json({ deleted: true });
  }

  const runtime = await readRuntimeStore();
  const target = runtime.users.find((u) => u.id === id);
  if (!target) return NextResponse.json({ error: "User tidak ditemukan." }, { status: 404 });
  const email = target.email.toLowerCase();
  if (runtime.attempts.some((a) => a.userEmail.toLowerCase() === email) || runtime.orders.some((o) => o.userEmail.toLowerCase() === email && o.status === "PAID")) {
    return NextResponse.json({ error: HAS_HISTORY }, { status: 409 });
  }
  const confirmed = await confirmAction(me, body);
  if (confirmed instanceof NextResponse) return confirmed;
  runtime.users = runtime.users.filter((u) => u.id !== id);
  runtime.localSessions = runtime.localSessions.filter((s) => s.userId !== id);
  await writeRuntimeStore(runtime);
  await appendAuditLog(me.email, "DELETE_USER", target.email, `User ${target.name} dihapus · alasan: ${confirmed.reason}`);
  return NextResponse.json({ deleted: true });
});
