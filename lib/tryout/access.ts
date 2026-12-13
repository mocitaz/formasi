import { and, eq, gt } from "drizzle-orm";
import type { SessionUser } from "@/lib/auth/session";
import { getDb, isDbConfigured, schema } from "@/lib/db";
import { listStartedPackages } from "./attempts";
import { readBankStore } from "./bank";
import type { TryoutPackage } from "./taxonomy";

export type Tier = SessionUser["activeTier"];
export type PaidTier = Exclude<Tier, "FREE">;

export const TIER_RANK: Record<Tier, number> = { FREE: 0, ECERAN: 1, SKD_INTENSIF: 2, ALL_ACCESS: 3 };

const DEFAULT_DAYS: Record<PaidTier, number> = { ECERAN: 30, SKD_INTENSIF: 180, ALL_ACCESS: 365 };

/** Masa aktif mengikuti `durationDays` produk yang diatur admin. */
export async function tierDurationDays(tier: PaidTier, productId?: string): Promise<number> {
  const { products } = await readBankStore();
  const product = products.find((p) => p.id === productId) ?? products.find((p) => p.tier === tier);
  return product?.durationDays ?? DEFAULT_DAYS[tier];
}

type AccessUser = Pick<SessionUser, "role" | "activeTier">;
type PackageShape = Pick<TryoutPackage, "id" | "examType" | "isFree" | "isScheduled">;

/**
 * Aturan akses paket per tier (selaras dengan klaim di halaman /paket):
 * - ALL_ACCESS: semua paket.
 * - SKD_INTENSIF: semua paket selain SKB.
 * - ECERAN: satu Tryout Akbar SKD per pembelian, terkunci pada Akbar yang pertama kali dimulai.
 */
export function canAccessPackage(
  user: AccessUser | null,
  pkg: PackageShape,
  eceran: { slots: number; startedAkbarIds: string[] } = { slots: 1, startedAkbarIds: [] },
): boolean {
  if (pkg.isFree) return true;
  if (!user) return false;
  if (user.role === "ADMIN" || user.role === "EDITOR" || user.activeTier === "ALL_ACCESS") return true;
  if (user.activeTier === "SKD_INTENSIF") return pkg.examType !== "SKB";
  if (user.activeTier === "ECERAN") {
    if (!pkg.isScheduled || pkg.examType !== "SKD") return false;
    return eceran.startedAkbarIds.includes(pkg.id) || eceran.startedAkbarIds.length < eceran.slots;
  }
  return false;
}

/** Siapkan pengecek akses untuk satu user. Query tambahan hanya terjadi untuk tier ECERAN. */
export async function getPackageAccess(user: SessionUser | null): Promise<(pkg: PackageShape) => boolean> {
  if (!user || user.role !== "USER" || user.activeTier !== "ECERAN") return (pkg) => canAccessPackage(user, pkg);

  let slots = 1;
  let since = new Date(0);
  if (isDbConfigured()) {
    const rows = await getDb()
      .select({ startsAt: schema.userEntitlements.startsAt })
      .from(schema.userEntitlements)
      .where(
        and(
          eq(schema.userEntitlements.userId, user.id),
          eq(schema.userEntitlements.tier, "ECERAN"),
          gt(schema.userEntitlements.expiresAt, new Date()),
        ),
      );
    slots = Math.max(1, rows.length);
    if (rows.length) since = new Date(Math.min(...rows.map((r) => r.startsAt.getTime())));
  }

  const [{ packages }, started] = await Promise.all([readBankStore(), listStartedPackages(user.email, since)]);
  const akbarIds = new Set(packages.filter((p) => !p.isFree && p.isScheduled && p.examType === "SKD").map((p) => p.id));
  const eceran = { slots, startedAkbarIds: started.filter((id) => akbarIds.has(id)) };
  return (pkg) => canAccessPackage(user, pkg, eceran);
}
