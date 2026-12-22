import type { TryoutPackage } from "./taxonomy";

/** Sisa jatah paket premium untuk satu jenis ujian. */
export type QuotaSlot = { total: number; left: number; startedIds: string[] };
export type PackageQuota = { SKD?: QuotaSlot; SKB?: QuotaSlot };

/** Jatah yang akan terpakai bila paket ini dimulai. Null bila gratis, tanpa batas, atau jatahnya sudah terpakai untuk paket ini. */
export function quotaForPackage(
  quota: PackageQuota,
  pkg: Pick<TryoutPackage, "id" | "examType" | "isFree">,
): { type: "SKD" | "SKB"; total: number; left: number } | null {
  if (pkg.isFree) return null;
  const type = pkg.examType === "SKB" ? "SKB" : "SKD";
  const slot = quota[type];
  if (!slot || slot.startedIds.includes(pkg.id)) return null;
  return { type, total: slot.total, left: slot.left };
}
