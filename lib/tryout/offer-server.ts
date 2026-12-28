import type { SessionUser } from "@/lib/auth/session";
import type { AdminProduct } from "./bank";
import { premiumCounts, type ProOffer } from "./offer";
import { firstBuyDiscount } from "./orders";
import { publicPackages, type BankQuestion, type TryoutPackage } from "./taxonomy";

/** Tawaran CASN Pro untuk akun gratis. Null untuk pemilik paket berbayar dan admin. */
export async function loadProOffer(
  user: Pick<SessionUser, "id" | "email" | "role" | "activeTier">,
  bank: { packages: TryoutPackage[]; questions: BankQuestion[]; products: AdminProduct[] },
): Promise<ProOffer | null> {
  if (user.role !== "USER" || user.activeTier !== "FREE") return null;
  const product = bank.products.find((p) => p.isActive && p.tier === "SKD_INTENSIF");
  if (!product) return null;
  const discount = await firstBuyDiscount(user, product.priceIdr);
  return {
    slug: product.slug,
    name: product.name,
    priceIdr: product.priceIdr,
    discount: discount && { label: discount.label, finalIdr: discount.finalIdr },
    premium: premiumCounts(publicPackages(bank)),
  };
}
