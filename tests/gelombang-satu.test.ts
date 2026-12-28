import { mkdtempSync, symlinkSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { VoucherRecord } from "@/lib/tryout/runtime";

/** Voucher sekali pakai, popup promo, konfirmasi aksi akun, dan jalur ubah pesanan milik peserta. */
const root = process.cwd();
const me = vi.hoisted(() => ({ user: { id: "usr-uji-admin", email: "admin-uji@contoh.id", role: "ADMIN" } }));
vi.mock("@/lib/auth/session", async (original) => ({
  ...(await original<object>()),
  getCurrentUser: async () => me.user,
  getSessionAgeMs: async () => null,
}));

const voucher: VoucherRecord = {
  id: "vch-uji", code: "WELCOME30", discountType: "PERCENT", value: 30, minOrderIdr: 0, maxUses: 0, usedCount: 0,
  isActive: true, createdAt: new Date().toISOString(), validFrom: null, validUntil: null,
};
const send = (handler: unknown, method: string, body: unknown) =>
  (handler as (req: Request) => Promise<Response>)(new Request("http://x/api", { method, body: JSON.stringify(body) }));

beforeAll(async () => {
  vi.stubEnv("DATABASE_URL", "");
  const tmp = mkdtempSync(path.join(os.tmpdir(), "formasi-"));
  symlinkSync(path.join(root, "data"), path.join(tmp, "data"));
  vi.spyOn(process, "cwd").mockReturnValue(tmp);
  const { readRuntimeStore, writeRuntimeStore } = await import("@/lib/tryout/runtime");
  const { hashPassword } = await import("@/lib/auth/session");
  const runtime = await readRuntimeStore();
  const base = { targetInstansiNama: null, role: "USER" as const, status: "ACTIVE" as const, jalurKebutuhan: "UMUM" as const, activeTier: "FREE" as const, attemptsCount: 0, createdAt: new Date().toISOString() };
  runtime.users.push(
    { ...base, id: me.user.id, email: me.user.email, name: "Admin Uji", role: "ADMIN", passwordHash: await hashPassword("rahasia-uji") },
    { ...base, id: "usr-target", email: "target@contoh.id", name: "Target" },
  );
  runtime.vouchers = [voucher];
  await writeRuntimeStore(runtime);
});

describe("voucher sekali pakai", () => {
  const buy = async (buyerId: string, voucherCode?: string) => (await import("@/lib/tryout/orders")).createOrder({
    productId: "prod-eceran-to", paymentMethod: "QRIS", userName: "Uji", userEmail: "pembeli@contoh.id", buyerId, voucherCode, provider: "sandbox",
  });

  it("menolak tagihan kedua sampai yang pertama dibatalkan, dan menolak lagi setelah lunas", async () => {
    const { updateOrderStatus, hasUsedVoucher } = await import("@/lib/tryout/orders");
    const first = await buy("a", "WELCOME30");
    await expect(buy("a", "WELCOME30")).rejects.toThrow(first.orderCode);
    await expect(buy("a")).resolves.toMatchObject({ status: "PENDING" });
    await updateOrderStatus(first.id, "CANCELLED");
    const second = await buy("a", "WELCOME30");
    await updateOrderStatus(second.id, "PAID");
    await expect(buy("a", "WELCOME30")).rejects.toThrow("sudah pernah");
    expect(await hasUsedVoucher("Pembeli@contoh.id", voucher.id, "a")).toBe(true);
    expect(await hasUsedVoucher("pembeli@contoh.id", voucher.id, "akun-baru")).toBe(false);
  });

  it("tagihan yang sudah lewat batas bayar tidak menahan voucher", async () => {
    const { attachOrderPaymentData } = await import("@/lib/tryout/orders");
    const old = await buy("b", "WELCOME30");
    await attachOrderPaymentData(old.id, { expiresAt: new Date(Date.now() - 1000).toISOString() } as never);
    await expect(buy("b", "WELCOME30")).resolves.toMatchObject({ voucherId: voucher.id });
  });
});

it("diskon pembelian pertama yang ditampilkan selalu diterima saat memesan", async () => {
  const { createOrder, firstBuyDiscount, updateOrderStatus } = await import("@/lib/tryout/orders");
  const user = { id: "c", email: "pertama@contoh.id", activeTier: "FREE" as const };
  const buy = (voucherCode?: string) => createOrder({
    productId: "prod-skd-intensif", paymentMethod: "QRIS", userName: "Uji", userEmail: user.email, buyerId: user.id, voucherCode, provider: "sandbox",
  });
  const discount = await firstBuyDiscount(user, 29900);
  expect(discount).toMatchObject({ code: "WELCOME30", discountIdr: 8970, finalIdr: 20930 });
  const open = await buy(discount!.code);
  expect(open.amountIdr).toBe(discount!.finalIdr);
  // Tagihan terbuka masih memegang kodenya
  expect(await firstBuyDiscount(user, 29900)).toBeNull();
  await updateOrderStatus(open.id, "CANCELLED");
  expect(await firstBuyDiscount(user, 29900)).not.toBeNull();
  expect(await firstBuyDiscount({ ...user, activeTier: "ECERAN" }, 29900)).toBeNull();
  await updateOrderStatus((await buy()).id, "PAID");
  expect(await firstBuyDiscount(user, 29900)).toBeNull();
});

it("popup hanya tampil bila voucher benar-benar memberi 30% untuk semua paket", async () => {
  const { welcomeVoucherLive } = await import("@/lib/tryout/orders");
  const live = (patch: Partial<VoucherRecord> = {}, prices = [19000, 99000]) => welcomeVoucherLive({ ...voucher, ...patch }, prices);
  expect(live()).toBe(true);
  expect(welcomeVoucherLive(null, [19000])).toBe(false);
  expect(live({ isActive: false })).toBe(false);
  expect(live({ value: 20 })).toBe(false);
  expect(live({ maxUses: 5, usedCount: 5 })).toBe(false);
  expect(live({ minOrderIdr: 50000 })).toBe(false);
  expect(live({ validUntil: "2020-01-01T00:00:00.000Z" })).toBe(false);
  expect(live({}, [])).toBe(false);
});

describe("aksi akun oleh admin", () => {
  const proof = { reason: "permintaan pemilik akun", password: "rahasia-uji" };
  it.each([
    { action: "reset_password" }, { action: "update", role: "ADMIN" }, { action: "update", status: "SUSPENDED" }, { action: "update", activeTier: "ALL_ACCESS" },
  ])("menuntut alasan dan password: %o", async (change) => {
    const { PATCH } = await import("@/app/api/admin/users/route");
    const body = { id: "usr-target", ...change };
    expect((await send(PATCH, "PATCH", body)).status).toBe(400);
    expect((await send(PATCH, "PATCH", { ...body, ...proof, password: "salah" })).status).toBe(403);
    const { readRuntimeStore } = await import("@/lib/tryout/runtime");
    expect((await readRuntimeStore()).users.find((u) => u.id === "usr-target")).toMatchObject({ role: "USER", status: "ACTIVE", activeTier: "FREE" });
  });
  it("membuat akun dan menyimpan perubahan setelah dikonfirmasi", async () => {
    const { PATCH, POST } = await import("@/app/api/admin/users/route");
    const account = { name: "Baru", email: "baru@contoh.id", role: "ADMIN" };
    expect((await send(POST, "POST", account)).status).toBe(400);
    expect((await send(POST, "POST", { ...account, ...proof })).status).toBe(201);
    const res = await send(PATCH, "PATCH", { id: "usr-target", action: "update", activeTier: "ECERAN", ...proof });
    expect((await res.json()).user.activeTier).toBe("ECERAN");
  });
});

it("admin tidak bisa mengubah pesanan orang lain lewat jalur checkout", async () => {
  const { PATCH } = await import("@/app/api/checkout/route");
  const { createOrder, findOrderById } = await import("@/lib/tryout/orders");
  const order = await createOrder({ productId: "prod-eceran-to", paymentMethod: "QRIS", userName: "Uji", userEmail: "lain@contoh.id", buyerId: "lain", provider: "borderpay" });
  expect((await send(PATCH, "PATCH", { orderId: order.id, status: "PAID" })).status).toBe(403);
  const own = await createOrder({ productId: "prod-eceran-to", paymentMethod: "QRIS", userName: "Uji", userEmail: me.user.email, buyerId: me.user.id, provider: "borderpay" });
  expect((await send(PATCH, "PATCH", { orderId: own.id, status: "PAID" })).status).toBe(403);
  expect((await findOrderById(own.id))?.status).toBe("PENDING");
});
