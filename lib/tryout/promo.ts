/** Harga promo terjadwal. Harga dasar tidak pernah ditimpa; harga promo hanya berlaku selama jadwalnya. */
import type { AdminProduct } from "./bank";

export function promoActive(p: AdminProduct, now = Date.now()): boolean {
  return Boolean(p.promoPriceIdr && p.promoPriceIdr < p.priceIdr && p.promoEndsAt && Date.parse(p.promoEndsAt) > now &&
    (!p.promoStartsAt || Date.parse(p.promoStartsAt) <= now));
}

export function effectiveProduct(p: AdminProduct, now = Date.now()): AdminProduct {
  if (!promoActive(p, now)) return p;
  return {
    ...p,
    priceIdr: p.promoPriceIdr!,
    strikePriceIdr: Math.max(p.strikePriceIdr ?? 0, p.priceIdr),
    basePriceIdr: p.priceIdr,
    baseStrikePriceIdr: p.strikePriceIdr ?? 0,
  };
}

/** Kembalikan ke harga yang tersimpan, untuk layar Admin. */
export function baseProduct(p: AdminProduct): AdminProduct {
  if (p.basePriceIdr === undefined) return p;
  const { basePriceIdr, baseStrikePriceIdr, ...rest } = p;
  return { ...rest, priceIdr: basePriceIdr, strikePriceIdr: baseStrikePriceIdr };
}

export function voucherInWindow(v: { validFrom?: string | null; validUntil?: string | null }, now = Date.now()): string | null {
  if (v.validFrom && Date.parse(v.validFrom) > now) return "Kode voucher belum berlaku.";
  if (v.validUntil && Date.parse(v.validUntil) <= now) return "Masa berlaku kode voucher sudah habis.";
  return null;
}
