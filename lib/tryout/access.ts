import { and, eq, gt, lte } from "drizzle-orm";
import type { SessionUser } from "@/lib/auth/session";
import { getDb, isDbConfigured, schema, type DbOrTx } from "@/lib/db";
import { listStartedPackages } from "./attempts";
import { readBankStore } from "./bank";
import type { PackageQuota } from "./quota";
import type { TryoutPackage } from "./taxonomy";

export type Tier = SessionUser["activeTier"];
export type PaidTier = Exclude<Tier, "FREE">;

export const TIER_RANK: Record<Tier, number> = { FREE: 0, ECERAN: 1, SKD_INTENSIF: 2, ALL_ACCESS: 3 };

const DEFAULT_DAYS: Record<PaidTier, number> = { ECERAN: 30, SKD_INTENSIF: 180, ALL_ACCESS: 365 };

/** Kuota paket berbayar per pembelian untuk Level 1 (CASN Basic) & Level 2 (CASN Pro). */
export const BASIC_SKD_SLOTS = 2;
export const BASIC_SKB_SLOTS = 2;
export const PRO_SKB_SLOTS = 4;

/** Masa aktif mengikuti `durationDays` produk yang diatur admin. */
export async function tierDurationDays(tier: PaidTier, productId?: string): Promise<number> {
  const { products } = await readBankStore();
  const product = products.find((p) => p.id === productId) ?? products.find((p) => p.tier === tier);
  return product?.durationDays ?? DEFAULT_DAYS[tier];
}

type AccessUser = Pick<SessionUser, "role" | "activeTier">;
type PackageShape = Pick<TryoutPackage, "id" | "examType" | "isFree" | "isScheduled">;

export type QuotaUsage = {
  skdSlots?: number;
  skbSlots?: number;
  startedSkdIds?: string[];
  startedSkbIds?: string[];
};

/**
 * Aturan akses paket 3 level (selaras dengan halaman /paket):
 * - ALL_ACCESS (Level 3 — All-Access CASN): semua paket SKD & SKB.
 * - SKD_INTENSIF (Level 2 — CASN Pro): semua paket SKD + 4 paket SKB berbayar pilihan.
 * - ECERAN (Level 1 — CASN Basic): 2 paket SKD berbayar pilihan + 2 paket SKB berbayar pilihan.
 * - FREE (Starter): semua paket gratis (5 SKD + 3 SKB).
 */
export function canAccessPackage(
  user: AccessUser | null,
  pkg: PackageShape,
  usage: QuotaUsage = {},
): boolean {
  if (pkg.isFree) return true;
  if (!user) return false;
  if (user.role === "ADMIN" || user.role === "EDITOR" || user.activeTier === "ALL_ACCESS") return true;

  if (user.activeTier === "SKD_INTENSIF") {
    if (pkg.examType !== "SKB") return true;
    const skbSlots = usage.skbSlots ?? PRO_SKB_SLOTS;
    const startedSkb = usage.startedSkbIds ?? [];
    return startedSkb.includes(pkg.id) || startedSkb.length < skbSlots;
  }

  if (user.activeTier === "ECERAN") {
    if (pkg.examType === "SKB") {
      const skbSlots = usage.skbSlots ?? BASIC_SKB_SLOTS;
      const startedSkb = usage.startedSkbIds ?? [];
      return startedSkb.includes(pkg.id) || startedSkb.length < skbSlots;
    }
    const skdSlots = usage.skdSlots ?? BASIC_SKD_SLOTS;
    const startedSkd = usage.startedSkdIds ?? [];
    return startedSkd.includes(pkg.id) || startedSkd.length < skdSlots;
  }

  return false;
}

/** Hitung kuota paket berbayar yang sudah dimulai untuk CASN Basic & CASN Pro. Null bila aksesnya tidak dibatasi kuota. */
async function getQuotaUsage(
  user: SessionUser | null,
  opts: { db?: DbOrTx; packages?: PackageShape[] } = {},
): Promise<QuotaUsage | null> {
  if (!user || user.role !== "USER" || (user.activeTier !== "ECERAN" && user.activeTier !== "SKD_INTENSIF")) return null;

  let entitlementCount = 1;
  let since = new Date(0);
  if (isDbConfigured()) {
    const rows = await (opts.db ?? getDb())
      .select({ startsAt: schema.userEntitlements.startsAt })
      .from(schema.userEntitlements)
      .where(
        and(
          eq(schema.userEntitlements.userId, user.id),
          eq(schema.userEntitlements.tier, user.activeTier),
          gt(schema.userEntitlements.expiresAt, new Date()),
        ),
      );
    entitlementCount = Math.max(1, rows.length);
    if (rows.length) since = new Date(Math.min(...rows.map((r) => r.startsAt.getTime())));
  }

  const [packages, started] = await Promise.all([
    opts.packages ?? readBankStore().then((bank) => bank.packages),
    listStartedPackages(user.email, since, opts.db),
  ]);
  const paidSkdIds = new Set(packages.filter((p) => !p.isFree && p.examType !== "SKB").map((p) => p.id));
  const paidSkbIds = new Set(packages.filter((p) => !p.isFree && p.examType === "SKB").map((p) => p.id));

  return {
    skdSlots: user.activeTier === "ECERAN" ? BASIC_SKD_SLOTS * entitlementCount : undefined,
    skbSlots: (user.activeTier === "ECERAN" ? BASIC_SKB_SLOTS : PRO_SKB_SLOTS) * entitlementCount,
    startedSkdIds: started.filter((id) => paidSkdIds.has(id)),
    startedSkbIds: started.filter((id) => paidSkbIds.has(id)),
  };
}

/** Siapkan pengecek akses untuk satu user. */
export async function getPackageAccess(
  user: SessionUser | null,
  opts: { db?: DbOrTx; packages?: PackageShape[] } = {},
): Promise<(pkg: PackageShape) => boolean> {
  const usage = await getQuotaUsage(user, opts);
  return (pkg) => canAccessPackage(user, pkg, usage ?? undefined);
}

/** Ubah pemakaian menjadi sisa jatah untuk ditampilkan. Jenis tanpa batas (mis. SKD di CASN Pro) tidak disertakan. */
export function summarizeQuota(usage: QuotaUsage | null): PackageQuota {
  const hitung = (total: number | undefined, started: string[] = []) =>
    total === undefined ? undefined : { total, left: Math.max(0, total - started.length), startedIds: started };
  return { SKD: hitung(usage?.skdSlots, usage?.startedSkdIds), SKB: hitung(usage?.skbSlots, usage?.startedSkbIds) };
}

/** Pengecek akses sekaligus sisa jatah, dengan satu kali baca pemakaian. */
export async function getPackageAccessWithQuota(user: SessionUser | null) {
  const usage = await getQuotaUsage(user);
  return {
    canAccess: (pkg: PackageShape) => canAccessPackage(user, pkg, usage ?? undefined),
    quota: summarizeQuota(usage),
  };
}

/** Hak yang habis saat ujian berlangsung tetap berlaku untuk sesi itu. Pembatalan menghapus entitlement. */
export async function hadExamAccess(user: Pick<SessionUser, "id">, startedAt: string) {
  if (!isDbConfigured()) return true; // Mode file tidak menyimpan riwayat entitlement.
  const t = schema.userEntitlements;
  const start = new Date(startedAt);
  const rows = await getDb().select({ id: t.id }).from(t)
    .where(and(eq(t.userId, user.id), lte(t.startsAt, start), gt(t.expiresAt, start), lte(t.expiresAt, new Date())))
    .limit(1);
  return rows.length > 0;
}
