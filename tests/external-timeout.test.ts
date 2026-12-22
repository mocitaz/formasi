import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET as googleCallback } from "@/app/api/auth/google/callback/route";
import { createBorderPayPayment, fetchBorderPayMethods } from "@/lib/payment/adapter";

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (k: string) => (k === "formasi_oauth_state" ? { value: "abc" } : undefined), delete: () => {} }),
}));

const limits: number[] = [];
const until = (signal: AbortSignal) => new Promise<never>((_r, reject) => signal.addEventListener("abort", () => reject(signal.reason)));
beforeEach(() => {
  limits.length = 0;
  // Catat batas yang diminta, lalu percepat supaya tes tidak menunggu 15 detik
  const asli = AbortSignal.timeout.bind(AbortSignal);
  vi.spyOn(AbortSignal, "timeout").mockImplementation((ms) => (limits.push(ms), asli(20)));
  vi.stubEnv("BORDERPAY_API_KEY", "bp_test_uji");
  vi.stubEnv("GOOGLE_CLIENT_ID", "id");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "uji");
  vi.stubEnv("DATABASE_URL", "postgresql://127.0.0.1:1/tidak-dipakai");
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
const hang = () => vi.fn((_url: string, init: RequestInit) => until(init.signal!));
const pay = () => createBorderPayPayment({ orderCode: "ORD-1", amountIdr: 9900, paymentMethodCode: "QRIS" });

it("daftar metode BorderPay memakai pilihan cadangan setelah 5 detik", async () => {
  vi.stubGlobal("fetch", hang());
  expect((await fetchBorderPayMethods()).length).toBeGreaterThan(0);
  expect(limits).toEqual([5000]);
});

it("pembuatan pembayaran gagal dengan pesan jelas setelah 15 detik", async () => {
  vi.stubGlobal("fetch", hang());
  await expect(pay()).rejects.toThrow(/BorderPay tidak merespons/);
  expect(limits).toEqual([15_000]);
});

it("isi respons yang macet tidak dianggap sebagai tagihan sukses", async () => {
  vi.stubGlobal("fetch", vi.fn(async (_url: string, init: RequestInit) => ({ ok: true, status: 200, json: () => until(init.signal!) })));
  await expect(pay()).rejects.toThrow(/BorderPay tidak merespons/);
});

it("login Google kembali ke halaman masuk bila token atau profil macet", async () => {
  const callback = async () => (await googleCallback(new Request("http://x/api/auth/google/callback?code=c&state=abc"))).headers.get("location");
  vi.stubGlobal("fetch", hang());
  expect(await callback()).toContain("/masuk?error=oauth_token");
  vi.stubGlobal("fetch", vi.fn((url: string, init: RequestInit) =>
    url.includes("/token") ? Promise.resolve(Response.json({ access_token: "t" })) : until(init.signal!)));
  expect(await callback()).toContain("/masuk?error=oauth_profile");
  expect(limits).toEqual([15_000, 15_000, 15_000]);
});
