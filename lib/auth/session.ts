import { recordLogin, type LoginMethod } from "./login-events";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { and, eq, gt, ne } from "drizzle-orm";
import { cookies } from "next/headers";
import { ensureUserStatusColumn, getDb, isDbConfigured, schema } from "@/lib/db";
import { readRuntimeStore, writeRuntimeStore, type ManagedUser } from "@/lib/tryout/runtime";

export const SESSION_COOKIE = "formasi_session";
export const WELCOME_PROMO_COOKIE = "formasi_welcome_promo";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 hari
/** Admin dan editor harus masuk ulang lebih cepat daripada peserta. */
export const STAFF_SESSION_MS = 12 * 60 * 60 * 1000;

/** Umur sesi dihitung dari tanggal kedaluwarsanya, jadi tidak butuh kolom baru. */
const sessionAge = (expiresAt: Date | string) => Date.now() - (new Date(expiresAt).getTime() - SESSION_TTL_MS);
export const staffSessionExpired = (role: string, expiresAt: Date | string) => role !== "USER" && sessionAge(expiresAt) > STAFF_SESSION_MS;

export async function getSessionAgeMs(): Promise<number | null> {
  const rawToken = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!rawToken) return null;
  const hashed = hashToken(rawToken);
  if (isDbConfigured()) {
    const rows = await getDb().select({ expiresAt: schema.sessions.expiresAt }).from(schema.sessions).where(eq(schema.sessions.tokenHash, hashed)).limit(1);
    return rows[0] ? sessionAge(rows[0].expiresAt) : null;
  }
  const sess = (await readRuntimeStore()).localSessions.find((s) => s.tokenHash === hashed);
  return sess ? sessionAge(sess.expiresAt) : null;
}

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  googleAvatarUrl?: string | null;
  role: "USER" | "EDITOR" | "ADMIN";
  activeTier: "FREE" | "ECERAN" | "SKD_INTENSIF" | "ALL_ACCESS";
  jenjang: string | null;
  prodiSlug: string | null;
  prodiLabel: string | null;
  jalurKebutuhan: "UMUM" | "CUMLAUDE" | "DISABILITAS" | "PAPUA" | "DIASPORA";
  targetFormasiId: string | null;
  targetInstansiSlug: string | null;
  targetInstansiNama: string | null;
};

export function hashToken(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

function localUserToSession(u: ManagedUser): SessionUser {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    avatarUrl: u.avatarUrl ?? null,
    googleAvatarUrl: u.googleAvatarUrl ?? null,
    role: u.role,
    activeTier: u.activeTier,
    jenjang: u.jenjang ?? null,
    prodiSlug: u.prodiSlug ?? null,
    prodiLabel: u.prodiLabel ?? null,
    jalurKebutuhan: u.jalurKebutuhan,
    targetFormasiId: u.targetFormasiId ?? null,
    targetInstansiSlug: u.targetInstansiSlug ?? null,
    targetInstansiNama: u.targetInstansiNama ?? null,
  };
}

export async function createSession(userId: string, login?: { method: LoginMethod; registered?: boolean }): Promise<void> {
  const rawToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  if (isDbConfigured()) {
    const db = getDb();
    await db.insert(schema.sessions).values({ userId, tokenHash, expiresAt });
  } else {
    const runtime = await readRuntimeStore();
    const nowMs = Date.now();
    runtime.localSessions = [
      ...runtime.localSessions.filter((s) => new Date(s.expiresAt).getTime() > nowMs),
      { tokenHash, userId, expiresAt: expiresAt.toISOString() },
    ];
    await writeRuntimeStore(runtime);
  }

  if (login) await recordLogin(userId, login.method, login.registered);

  const store = await cookies();
  store.set(SESSION_COOKIE, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
  // Penanda sekali-pakai agar popup promo WELCOME30 selalu tampil setiap kali login
  store.set(WELCOME_PROMO_COOKIE, "1", {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const rawToken = store.get(SESSION_COOKIE)?.value;
  if (rawToken) {
    const hashed = hashToken(rawToken);
    if (isDbConfigured()) {
      try {
        const db = getDb();
        await db.delete(schema.sessions).where(eq(schema.sessions.tokenHash, hashed));
      } catch {
        /* abaikan */
      }
    } else {
      const runtime = await readRuntimeStore();
      runtime.localSessions = runtime.localSessions.filter((s) => s.tokenHash !== hashed);
      await writeRuntimeStore(runtime);
    }
  }
  store.delete(SESSION_COOKIE);
  store.delete(WELCOME_PROMO_COOKIE);
}

/** Keluarkan akun dari semua perangkat selain yang sedang dipakai. */
export async function destroyOtherSessions(userId: string): Promise<void> {
  const current = hashToken((await cookies()).get(SESSION_COOKIE)?.value ?? "");
  if (isDbConfigured()) {
    await getDb().delete(schema.sessions).where(and(eq(schema.sessions.userId, userId), ne(schema.sessions.tokenHash, current)));
    return;
  }
  const runtime = await readRuntimeStore();
  runtime.localSessions = runtime.localSessions.filter((s) => s.userId !== userId || s.tokenHash === current);
  await writeRuntimeStore(runtime);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const rawToken = store.get(SESSION_COOKIE)?.value;
  if (!rawToken) return null;
  const hashed = hashToken(rawToken);

  if (!isDbConfigured()) {
    const runtime = await readRuntimeStore();
    const sess = runtime.localSessions.find((s) => s.tokenHash === hashed && new Date(s.expiresAt).getTime() > Date.now());
    if (!sess) return null;
    const u = runtime.users.find((x) => x.id === sess.userId && x.status === "ACTIVE");
    return u && !staffSessionExpired(u.role, sess.expiresAt) ? localUserToSession(u) : null;
  }

  try {
    await ensureUserStatusColumn();
    const db = getDb();
    const rows = await db
      .select({
        id: schema.users.id,
        email: schema.users.email,
        name: schema.users.name,
        avatarUrl: schema.users.avatarUrl,
        role: schema.users.role,
        status: schema.users.status,
        jenjang: schema.users.jenjang,
        prodiSlug: schema.users.prodiSlug,
        prodiLabel: schema.users.prodiLabel,
        jalurKebutuhan: schema.users.jalurKebutuhan,
        targetFormasiId: schema.users.targetFormasiId,
        targetInstansiSlug: schema.users.targetInstansiSlug,
        targetInstansiNama: schema.users.targetInstansiNama,
        expiresAt: schema.sessions.expiresAt,
      })
      .from(schema.sessions)
      .innerJoin(schema.users, eq(schema.sessions.userId, schema.users.id))
      .where(and(eq(schema.sessions.tokenHash, hashed), gt(schema.sessions.expiresAt, new Date())))
      .limit(1);

    if (!rows[0] || rows[0].status === "SUSPENDED") return null;
    if (staffSessionExpired(rows[0].role, rows[0].expiresAt)) return null;

    // Ambil seluruh entitlement aktif lalu pilih tier tertinggi agar upgrade selalu terbaca
    const entitlements = await db
      .select({ tier: schema.userEntitlements.tier })
      .from(schema.userEntitlements)
      .where(and(eq(schema.userEntitlements.userId, rows[0].id), gt(schema.userEntitlements.expiresAt, new Date())));

    const tierRank: Record<SessionUser["activeTier"], number> = {
      FREE: 0,
      ECERAN: 1,
      SKD_INTENSIF: 2,
      ALL_ACCESS: 3,
    };
    let bestTier: SessionUser["activeTier"] = "FREE";
    for (const e of entitlements) {
      if ((tierRank[e.tier] ?? 0) > tierRank[bestTier]) {
        bestTier = e.tier;
      }
    }

    const { status: _status, ...safeRow } = rows[0];
    void _status;
    return { ...safeRow, activeTier: bestTier };
  } catch (err) {
    console.error("[session] gagal membaca sesi:", err);
    return null;
  }
}
