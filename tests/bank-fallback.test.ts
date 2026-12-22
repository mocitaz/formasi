import { afterEach, beforeEach, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ down: false, payload: {} as object }));
vi.mock("@/lib/db", async (original) => ({
  ...(await original<object>()),
  isDbConfigured: () => true,
  ensureRuntimeSchema: async () => {},
  getDb: () => ({
    execute: async () => { if (db.down) throw new Error("koneksi putus"); },
    select: () => ({ from: () => ({ where: () => ({ limit: async () => {
      if (db.down) throw new Error("koneksi putus");
      return [{ payload: db.payload }];
    } }) }) }),
  }),
}));
vi.mock("@/lib/auth/session", () => ({
  getCurrentUser: async () => ({ id: "u1", email: "uji@contoh.id", name: "Uji", role: "USER", activeTier: "FREE" }),
}));
vi.mock("@/lib/email/brevo", () => ({ sendOrderPendingEmail: vi.fn(), sendOrderPaidEmail: vi.fn(), sendTryoutResultEmail: vi.fn() }));

const load = async () => ({
  bank: await import("@/lib/tryout/bank"),
  orders: await import("@/lib/tryout/orders"),
  checkout: await import("@/app/api/checkout/route"),
});
const price = (s: { products: { id: string; priceIdr: number }[] }) => s.products.find((p) => p.id === "prod-skd-intensif")!.priceIdr;

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("REDIS_URL", "");
  vi.stubEnv("PAYMENT_PROVIDER", "sandbox");
  db.down = false;
  db.payload = {};
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllEnvs(); });

it("memakai harga terakhir dari admin saat database gagal, lalu membaca ulang setelah pulih", async () => {
  const { bank } = await load();
  const products = structuredClone((await bank.readBankStore()).products);
  const bawaan = price({ products });
  products.find((p) => p.id === "prod-skd-intensif")!.priceIdr = 77_000;
  db.payload = { products };
  vi.setSystemTime(Date.now() + 301_000);
  expect(price(await bank.readBankStore())).toBe(77_000);
  expect(bawaan).not.toBe(77_000);

  db.down = true;
  vi.setSystemTime(Date.now() + 301_000);
  expect(price(await bank.readBankStore())).toBe(77_000);
  expect(price(await bank.readBankStore({ required: true }))).toBe(77_000);

  db.down = false;
  products.find((p) => p.id === "prod-skd-intensif")!.priceIdr = 88_000;
  vi.setSystemTime(Date.now() + 11_000);
  expect(price(await bank.readBankStore())).toBe(88_000);
});

it("menolak checkout bila belum pernah ada salinan, tetapi halaman lain tetap terbuka", async () => {
  const { bank, orders, checkout } = await load();
  db.down = true;
  expect((await bank.readBankStore()).packages.length).toBeGreaterThan(0);
  await expect(bank.readBankStore({ required: true })).rejects.toBeInstanceOf(bank.BankUnavailableError);
  await expect(orders.createOrder({ productId: "prod-skd-intensif", paymentMethod: "QRIS", userName: "Uji", userEmail: "uji@contoh.id" }))
    .rejects.toBeInstanceOf(bank.BankUnavailableError);
  const res = await checkout.POST(new Request("http://x/api/checkout", {
    method: "POST", body: JSON.stringify({ productId: "prod-skd-intensif", paymentMethod: "QRIS" }),
  }));
  expect(res.status).toBe(503);
  expect((await res.json()).error).toContain("Data harga");
});
