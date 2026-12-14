import { desc, eq, gt } from "drizzle-orm";
import { ensureRuntimeSchema, ensureUserStatusColumn, getDb, isDbConfigured, schema } from "@/lib/db";
import { TIER_RANK, tierDurationDays } from "@/lib/tryout/access";
import { countAttemptsByEmail } from "@/lib/tryout/attempts";
import { readRuntimeStore, type ManagedUser } from "@/lib/tryout/runtime";

/**
 * Mengambil daftar user untuk Admin Console:
 * - Jika DATABASE_URL (PostgreSQL) aktif: membaca 100% user nyata dari tabel `users` + tier aktif dari `subscriptions`.
 * - Jika mode lokal tanpa DB: fallback ke `.data/tryout-runtime.json`.
 */
export async function listManagedUsers(): Promise<Omit<ManagedUser, "passwordHash">[]> {
  if (!isDbConfigured()) {
    const runtime = await readRuntimeStore();
    return runtime.users.map(({ passwordHash: _ph, ...u }) => {
      void _ph;
      return u;
    });
  }

  await ensureUserStatusColumn();
  const db = getDb();
  const [rows, activeSubs, attemptCountByEmail] = await Promise.all([
    db.select().from(schema.users).orderBy(desc(schema.users.createdAt)),
    db
      .select({ userId: schema.userEntitlements.userId, tier: schema.userEntitlements.tier, expiresAt: schema.userEntitlements.expiresAt })
      .from(schema.userEntitlements)
      .where(gt(schema.userEntitlements.expiresAt, new Date())),
    countAttemptsByEmail(),
  ]);

  const tierByUserId = new Map<string, ManagedUser["activeTier"]>();
  for (const s of activeSubs) {
    const prev = tierByUserId.get(s.userId) ?? "FREE";
    if (TIER_RANK[s.tier] > TIER_RANK[prev]) {
      tierByUserId.set(s.userId, s.tier);
    }
  }

  return rows.map((u) => {
    const isStaff = u.role === "ADMIN" || u.role === "EDITOR";
    const activeTier: ManagedUser["activeTier"] = isStaff ? "ALL_ACCESS" : (tierByUserId.get(u.id) ?? "FREE");
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      avatarUrl: u.avatarUrl ?? null,
      role: u.role,
      status: u.status === "SUSPENDED" ? "SUSPENDED" : "ACTIVE",
      jalurKebutuhan: u.jalurKebutuhan,
      jenjang: u.jenjang ?? null,
      prodiSlug: u.prodiSlug ?? null,
      prodiLabel: u.prodiLabel ?? null,
      targetInstansiSlug: u.targetInstansiSlug ?? null,
      targetInstansiNama: u.targetInstansiNama ?? null,
      activeTier,
      attemptsCount: attemptCountByEmail.get(u.email.toLowerCase()) ?? 0,
      createdAt: u.createdAt.toISOString(),
    };
  });
}

export async function setPgUserTier(userId: string, tier: ManagedUser["activeTier"]): Promise<void> {
  await ensureRuntimeSchema();
  const days = tier === "FREE" ? 0 : await tierDurationDays(tier);
  // Satu transaksi, supaya kegagalan di tengah jalan tidak menghapus akses yang sudah dibeli
  await getDb().transaction(async (tx) => {
    await tx.delete(schema.userEntitlements).where(eq(schema.userEntitlements.userId, userId));
    if (tier === "FREE") return;
    await tx.insert(schema.userEntitlements).values({ userId, tier, expiresAt: new Date(Date.now() + days * 24 * 60 * 60 * 1000) });
  });
}
