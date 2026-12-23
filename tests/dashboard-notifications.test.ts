import { describe, expect, it } from "vitest";
import { buildNoticeFeed } from "@/lib/tryout/notifications";

const now = Date.parse("2026-12-21T00:00:00Z");
const date = new Date(now).toISOString();
const user = { id: "u1", prodiLabel: "Matematika", targetFormasiId: "f1" };
const announcement = {
  id: "a1", title: "Jadwal baru", message: "Pendaftaran dibuka", updatedAt: date,
  ctaLabel: "Buka jadwal", ctaHref: "/tryout", isActive: true,
};
const order = {
  orderCode: "PO/1", productId: "p", productName: "Basic", createdAt: date,
  status: "PENDING" as const, paidAt: null,
};
const report = { id: "r1", packageTitle: "SKD", submittedAt: date };
type Input = Parameters<typeof buildNoticeFeed>[0];
function feed(changes: Partial<Input> = {}) {
  return buildNoticeFeed({
    user, announcement: { ...announcement, isActive: false }, sessions: [], attempts: [], orders: [],
    packages: [], products: [{ id: "p", slug: "basic" }], ...changes,
  }, now);
}

describe("pemberitahuan peserta", () => {
  it("keeps an empty inbox when there is no event or action", () => {
    expect(feed()).toEqual({ owner: user.id, items: [] });
  });

  it("keeps read identity stable for seed announcements but changes it after edits", () => {
    const item = feed({ announcement }).items[0];
    expect(item).toMatchObject({ href: "/tryout", action: "Buka jadwal" });
    expect(feed({ announcement: { ...announcement, updatedAt: "2026-12-22" } }).items[0].id).toBe(item.id);
    expect(feed({ announcement: { ...announcement, message: "Jadwal diubah" } }).items[0].id).not.toBe(item.id);
  });

  it.each(["javascript:void(0)", "//example.org", "/\\example.org", "https://"])("ignores invalid CTA %s", ctaHref => {
    expect(feed({ announcement: { ...announcement, ctaHref } }).items[0].href).toBeUndefined();
  });

  it("changes read identity and destination after payment", () => {
    const pending = feed({ orders: [order] }).items[0];
    expect(pending.href).toBe("/checkout/basic?order=PO%2F1");
    const paid = feed({ orders: [{ ...order, status: "PAID", paidAt: date }] }).items[0];
    expect(paid.id).not.toBe(pending.id);
    expect(paid.href).toBe("/dashboard?tab=transaksi");
  });

  it("does not offer immediate checkout for expired or disputed payments", () => {
    const { items } = feed({ orders: [
      { ...order, paymentData: { expiresAt: date } },
      { ...order, orderCode: "PO2", paymentIssue: "UNCONFIRMED" },
    ] });
    expect(items.map(n => n.href)).toEqual(["/dashboard?tab=transaksi", "/dashboard?tab=transaksi"]);
  });

  it("links active sessions and excludes expired sessions and old reports", () => {
    const { items } = feed({
      packages: [{ id: "x", title: "SKD", slug: "skd-1" }],
      sessions: [{ packageId: "x", expiresAt: now + 1000 }, { packageId: "x", expiresAt: now }],
      attempts: [{ ...report, submittedAt: "2025-01-01" }, report],
    });
    expect(items.map(n => n.href)).toEqual(["/tryout/skd-1", "/dashboard/riwayat/r1"]);
  });

  it("offers setup actions only for incomplete accounts", () => {
    const { items } = feed({ user: { ...user, prodiLabel: null, targetFormasiId: null },
      packages: [{ id: "x", title: "SKD", slug: "skd-1" }] });
    expect(items.map(n => n.kind)).toEqual(["tryout", "target", "profile"]);
  });
});
