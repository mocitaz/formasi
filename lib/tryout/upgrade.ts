import type { AdminProduct } from "./bank";
import { TIER_RANK, type PaidTier, type Tier } from "./access";

export type UpgradePricing = {
  isUpgrade: boolean;
  isCurrentOrLower: boolean;
  isCurrentTier: boolean;
  basePriceIdr: number;
  creditIdr: number;
  finalPriceIdr: number;
  fromTier: PaidTier | null;
  fromTierName: string | null;
};

const TIER_DEFAULT_NAME: Record<PaidTier, string> = {
  ECERAN: "CASN Basic",
  SKD_INTENSIF: "CASN Pro",
  ALL_ACCESS: "All-Access CASN",
};

/**
 * Menghitung harga upgrade selisih (prorated) jika pengguna sudah memiliki tier berbayar aktif
 * yang lebih rendah dari paket tujuan (mis. CASN Basic → CASN Pro / All-Access, atau Pro → All-Access).
 */
export function computeUpgradePricing(
  userActiveTier: Tier | null | undefined,
  targetProduct: Pick<AdminProduct, "tier" | "priceIdr">,
  allProducts: Pick<AdminProduct, "tier" | "name" | "priceIdr" | "basePriceIdr">[],
): UpgradePricing {
  const tier: Tier = userActiveTier ?? "FREE";
  const basePriceIdr = targetProduct.priceIdr;

  if (tier === "FREE") {
    return {
      isUpgrade: false,
      isCurrentOrLower: false,
      isCurrentTier: false,
      basePriceIdr,
      creditIdr: 0,
      finalPriceIdr: basePriceIdr,
      fromTier: null,
      fromTierName: null,
    };
  }

  const currentRank = TIER_RANK[tier];
  const targetRank = TIER_RANK[targetProduct.tier];

  if (targetRank <= currentRank) {
    return {
      isUpgrade: false,
      isCurrentOrLower: true,
      isCurrentTier: targetRank === currentRank,
      basePriceIdr,
      creditIdr: 0,
      finalPriceIdr: basePriceIdr,
      fromTier: tier,
      fromTierName: allProducts.find((p) => p.tier === tier)?.name ?? TIER_DEFAULT_NAME[tier],
    };
  }

  const currentProduct = allProducts.find((p) => p.tier === tier);
  // Nilai paket yang sudah dimiliki dihitung dari harga dasar, bukan harga promo
  const currentValue = currentProduct?.basePriceIdr ?? currentProduct?.priceIdr ?? 0;
  // Potong sebesar nilai paket aktif, tetap jaga selisih minimal Rp1.000 jika harga target lebih tinggi
  const maxCredit = Math.max(0, basePriceIdr - 1000);
  const creditIdr = Math.min(currentValue, maxCredit);
  const finalPriceIdr = Math.max(0, basePriceIdr - creditIdr);

  return {
    isUpgrade: creditIdr > 0,
    isCurrentOrLower: false,
    isCurrentTier: false,
    basePriceIdr,
    creditIdr,
    finalPriceIdr,
    fromTier: tier,
    fromTierName: currentProduct?.name ?? TIER_DEFAULT_NAME[tier],
  };
}
