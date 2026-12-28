/** Jumlah tryout berbayar, di luar yang gratis. */
export type PremiumCounts = { skd: number; skb: number };

export function premiumCounts(packages: { examType: string; isFree: boolean }[]): PremiumCounts {
  const paid = packages.filter((p) => !p.isFree);
  const skb = paid.filter((p) => p.examType === "SKB").length;
  return { skd: paid.length - skb, skb };
}

/**
 * Isi tiap paket berbayar. Yang dibedakan hanya jumlah tryout: pembahasan, rapor, Buku Salah, dan peringkat
 * juga didapat akun gratis, jadi tidak ditulis sebagai kelebihan paket berbayar.
 */
export function tierFeatures(tier: "ECERAN" | "SKD_INTENSIF" | "ALL_ACCESS", n: PremiumCounts): string[] {
  if (tier === "ECERAN") return ["2 tryout SKD premium pilihanmu", "2 tryout SKB premium pilihanmu"];
  if (tier === "SKD_INTENSIF") return [`Semua ${n.skd} tryout SKD premium`, "4 tryout SKB premium pilihanmu"];
  return [`Semua ${n.skd} tryout SKD premium`, `Semua ${n.skb} tryout SKB premium`];
}

export const FITUR_SEMUA_PAKET = "Pembahasan, rapor, Buku Salah, dan peringkat sudah termasuk di semua paket, juga yang gratis.";

/** Potongan pembelian pertama yang terpasang otomatis di checkout. */
export type FirstBuyDiscount = { code: string; label: string; discountIdr: number; finalIdr: number };

export type ProOffer = {
  slug: string;
  name: string;
  priceIdr: number;
  discount: Pick<FirstBuyDiscount, "label" | "finalIdr"> | null;
  premium: PremiumCounts;
};
