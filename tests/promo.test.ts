import { describe, expect, it } from "vitest";
import { pickAnnouncement } from "@/lib/tryout/announcements";
import type { AdminProduct } from "@/lib/tryout/bank";
import { baseProduct, effectiveProduct, voucherInWindow } from "@/lib/tryout/promo";

const now = Date.parse("2027-01-10T00:00:00Z");
const product = { id: "p", priceIdr: 100_000, strikePriceIdr: 0, promoPriceIdr: 70_000, promoStartsAt: "2027-01-09T00:00:00Z", promoEndsAt: "2027-01-11T00:00:00Z" } as AdminProduct;

describe("harga promo terjadwal", () => {
  it("berlaku hanya di dalam jadwal dan bisa dikembalikan ke harga dasar", () => {
    const active = effectiveProduct(product, now);
    expect(active).toMatchObject({ priceIdr: 70_000, strikePriceIdr: 100_000 });
    expect(baseProduct(active)).toEqual(product);
    expect(effectiveProduct(product, Date.parse("2027-01-12T00:00:00Z")).priceIdr).toBe(100_000);
    expect(effectiveProduct(product, Date.parse("2027-01-08T00:00:00Z")).priceIdr).toBe(100_000);
  });
  it("mengabaikan promo tanpa akhir atau yang lebih mahal", () => {
    expect(effectiveProduct({ ...product, promoEndsAt: null }, now).priceIdr).toBe(100_000);
    expect(effectiveProduct({ ...product, promoPriceIdr: 150_000 }, now).priceIdr).toBe(100_000);
  });
  it("menolak voucher di luar masa berlaku", () => {
    expect(voucherInWindow({ validUntil: "2027-01-09T00:00:00Z" }, now)).toMatch("habis");
    expect(voucherInWindow({ validFrom: "2027-01-11T00:00:00Z" }, now)).toMatch("belum");
    expect(voucherInWindow({}, now)).toBeNull();
  });
  it("memilih pengumuman terbaru yang cocok dengan jadwal dan sasaran", () => {
    const base = { title: "", message: "", ctaLabel: "", ctaHref: "/", isActive: true };
    const list = [
      { ...base, id: "semua", updatedAt: "2027-01-01T00:00:00Z" },
      { ...base, id: "gratis", audience: "FREE" as const, updatedAt: "2027-01-02T00:00:00Z" },
      { ...base, id: "nanti", startsAt: "2027-02-01T00:00:00Z", updatedAt: "2027-01-03T00:00:00Z" },
    ];
    expect(pickAnnouncement(list, false, now)?.id).toBe("gratis");
    expect(pickAnnouncement(list, true, now)?.id).toBe("semua");
  });
});
