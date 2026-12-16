import { eq } from "drizzle-orm";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

/**
 * Test integrasi alur uang & ujian di PostgreSQL sungguhan. Dijalankan bila TEST_DATABASE_URL diatur
 * (database kosong yang sudah di-`db:push`); CI menyediakannya lewat service container.
 */
const url = process.env.TEST_DATABASE_URL;

vi.mock("@/lib/email/brevo", () => ({
  sendOrderPaidEmail: vi.fn(async () => ({ ok: true })),
  sendOrderPendingEmail: vi.fn(async () => ({ ok: true })),
  sendTryoutResultEmail: vi.fn(async () => ({ ok: true })),
  sendPasswordChangedEmail: vi.fn(async () => ({ ok: true })),
  sendWelcomeEmail: vi.fn(async () => ({ ok: true })),
  sendOtpEmail: vi.fn(async () => ({ ok: true })),
}));

describe.skipIf(!url)("PostgreSQL", () => {
  beforeAll(() => {
    process.env.DATABASE_URL = url;
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  const load = async () => ({
    ...(await import("@/lib/db")),
    orders: await import("@/lib/tryout/orders"),
    growth: await import("@/lib/tryout/growth"),
    attempts: await import("@/lib/tryout/attempts"),
    bank: await import("@/lib/tryout/bank"),
    webhook: await import("@/app/api/webhooks/payment/route"),
    brevo: await import("@/lib/email/brevo"),
  });

  async function newUser() {
    const { getDb, schema } = await load();
    const email = `u${Math.random().toString(36).slice(2)}@contoh.id`;
    const [row] = await getDb().insert(schema.users).values({ email, name: "Uji" }).returning();
    const entitlements = () => getDb().select().from(schema.userEntitlements).where(eq(schema.userEntitlements.userId, row.id));
    return { email, entitlements };
  }
  const order = async (email: string, productId: string, voucherCode?: string) =>
    (await load()).orders.createOrder({ productId, paymentMethod: "QRIS", userName: "Uji", userEmail: email, voucherCode });

  it("webhook & polling bersamaan mengaktifkan akses satu kali", async () => {
    const { orders, brevo } = await load();
    const u = await newUser();
    const o = await order(u.email, "prod-skd-intensif");
    vi.mocked(brevo.sendOrderPaidEmail).mockClear();
    await Promise.all(Array.from({ length: 8 }, () => orders.updateOrderStatus(o.id, "PAID")));
    expect(await u.entitlements()).toHaveLength(1);
    expect(brevo.sendOrderPaidEmail).toHaveBeenCalledTimes(1);
  });

  it("dua pembelian bersamaan menjumlahkan masa aktif", async () => {
    const { orders } = await load();
    const u = await newUser();
    const [a, b] = [await order(u.email, "prod-skd-intensif"), await order(u.email, "prod-skd-intensif")];
    await Promise.all([orders.updateOrderStatus(a.id, "PAID"), orders.updateOrderStatus(b.id, "PAID")]);
    const last = Math.max(...(await u.entitlements()).map((e) => e.expiresAt.getTime()));
    expect(Math.round((last - Date.now()) / 86_400_000)).toBe(360);
  });

  it("order PAID tidak bisa dibatalkan tanpa force, dan batal → lunas ulang tidak memberi akses ganda", async () => {
    const { orders } = await load();
    const u = await newUser();
    const o = await order(u.email, "prod-eceran-to");
    await orders.updateOrderStatus(o.id, "PAID");
    expect((await orders.updateOrderStatus(o.id, "CANCELLED"))?.status).toBe("PAID");
    expect((await orders.updateOrderStatus(o.id, "CANCELLED", { force: true }))?.status).toBe("CANCELLED");
    expect(await u.entitlements()).toHaveLength(0);
    // Webhook lama yang datang lagi tidak menghidupkan pesanan yang sudah dibatalkan admin
    expect((await orders.updateOrderStatus(o.id, "PAID"))?.status).toBe("CANCELLED");
    expect(await u.entitlements()).toHaveLength(0);
    expect((await orders.updateOrderStatus(o.id, "PAID", { force: true }))?.status).toBe("PAID");
    expect(await u.entitlements()).toHaveLength(1);
  });

  it("membatalkan satu dari dua pembelian hanya mencabut harinya sendiri", async () => {
    const { orders } = await load();
    const u = await newUser();
    const [a, b] = [await order(u.email, "prod-skd-intensif"), await order(u.email, "prod-skd-intensif")];
    await orders.updateOrderStatus(a.id, "PAID");
    await orders.updateOrderStatus(b.id, "PAID");
    await orders.updateOrderStatus(a.id, "CANCELLED", { force: true });
    const left = await u.entitlements();
    expect(left).toHaveLength(1);
    expect(left[0].appOrderId).toBe(b.id);
    expect(Math.round((left[0].expiresAt.getTime() - Date.now()) / 86_400_000)).toBe(180);
  });

  it("dua staf yang menyimpan soal bersamaan tidak saling menimpa", async () => {
    const { bank } = await load();
    const content = await import("@/lib/tryout/content");
    const admin = { email: "admin@contoh.id", role: "ADMIN" as const };
    const picks = (await bank.readBankStore()).questions.slice(0, 6);
    const stamp = `Uji ${Math.random()}`;
    await Promise.all(picks.map((q) => content.saveQuestion({ ...q, stem: `${stamp} ${q.id}` }, admin)));
    const after = (await bank.readBankStore()).questions;
    for (const q of picks) expect(after.find((x) => x.id === q.id)?.stem).toBe(`${stamp} ${q.id}`);
  });

  it("usulan editor, persetujuan, dan pemulihan berjalan di PostgreSQL", async () => {
    const { bank } = await load();
    const content = await import("@/lib/tryout/content");
    const { listRevisions } = await import("@/lib/tryout/revisions");
    const admin = { email: "admin@contoh.id", role: "ADMIN" as const };
    const editor = { email: "editor@contoh.id", role: "EDITOR" as const };
    const find = async (id: string) => (await bank.readBankStore()).questions.find((q) => q.id === id);
    const q = (await bank.readBankStore()).questions.at(-1)!;
    await content.saveQuestion({ ...q, explanation: "Pembahasan usulan editor" }, editor);
    expect((await find(q.id))?.explanation).toBe(q.explanation);
    const [p] = (await content.listProposals()).filter((x) => x.targetId === q.id);
    await content.decideReview({ target: "proposal", id: p.id, approve: true }, admin);
    expect((await find(q.id))?.explanation).toBe("Pembahasan usulan editor");
    const inPackages = async () => (await bank.readBankStore()).packages.filter((x) => x.questionIds.includes(q.id)).length;
    const before = await inPackages();
    await content.deleteQuestion(q.id, admin);
    expect(await find(q.id)).toBeUndefined();
    const [gone] = await listRevisions({ kind: "QUESTION", targetId: q.id, actions: ["DELETE"] });
    await content.restoreDeleted(gone.id, admin);
    expect((await find(q.id))?.explanation).toBe("Pembahasan usulan editor");
    expect(await inPackages()).toBe(before);
  });

  it("voucher terpakai saat lunas dan voucher 100% tidak melebihi kuota", async () => {
    const { orders, growth } = await load();
    const u = await newUser();
    const code = `GRATIS${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    await growth.createVoucher({ code, discountType: "PERCENT", value: 100, minOrderIdr: 0, maxUses: 1 });
    const a = await order(u.email, "prod-eceran-to", code);
    const b = await order(u.email, "prod-eceran-to", code);
    expect((await growth.findVoucherByCode(code))?.usedCount).toBe(0);
    const results = await Promise.allSettled([orders.updateOrderStatus(a.id, "PAID"), orders.updateOrderStatus(b.id, "PAID")]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await growth.findVoucherByCode(code))?.usedCount).toBe(1);
    expect(await u.entitlements()).toHaveLength(1);
  });

  it("voucher hanya sekali per akun, juga untuk order yang dibuat bersamaan", async () => {
    const { orders, growth } = await load();
    const code = `S${Date.now()}`;
    await growth.createVoucher({ code, discountType: "PERCENT", value: 100, minOrderIdr: 0, maxUses: 10 });
    const u = await newUser();
    const made = await Promise.all([1, 2, 3].map(() => order(u.email, "prod-skd-intensif", code)));
    const paid = await Promise.allSettled(made.map((o) => orders.updateOrderStatus(o.id, "PAID")));
    expect(paid.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await u.entitlements()).toHaveLength(1);
    expect((await growth.findVoucherByCode(code))?.usedCount).toBe(1);
    await expect(order(u.email, "prod-skd-intensif", code)).rejects.toThrow(/sudah pernah/);

    // Akun lain tetap bisa, dan order yang dibatalkan admin mengembalikan haknya
    await expect(order((await newUser()).email, "prod-skd-intensif", code)).resolves.toBeTruthy();
    const won = made[paid.findIndex((r) => r.status === "fulfilled")];
    await orders.updateOrderStatus(won.id, "CANCELLED", { force: true });
    await expect(order(u.email, "prod-skd-intensif", code)).resolves.toBeTruthy();
  });

  it("laporan soal tidak menyentuh voucher", async () => {
    const { growth } = await load();
    const code = `TETAP${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    await growth.createVoucher({ code, discountType: "FIXED", value: 1000, minOrderIdr: 0, maxUses: 5 });
    await growth.addQuestionReport("twk-1", "Kunci jawaban keliru");
    expect(await growth.findVoucherByCode(code)).not.toBeNull();
  });

  it("webhook tanpa token hanya mempercayai API BorderPay, bukan header", async () => {
    const { webhook, orders } = await load();
    const u = await newUser();
    const o = await order(u.email, "prod-all-access");
    vi.stubEnv("BORDERPAY_API_KEY", "bp_test_x");
    vi.stubEnv("BORDERPAY_WEBHOOK_TOKEN", "");
    const send = (status: string) => {
      vi.stubGlobal("fetch", async () => Response.json({ reference_id: o.orderCode, status }));
      return webhook.POST(
        new Request("http://x/api/webhooks/payment", {
          method: "POST",
          headers: { "x-borderpay-event": "payment.paid" },
          body: JSON.stringify({ event: "payment.paid", data: { reference_id: o.orderCode, status: "paid" } }),
        }),
      );
    };
    await send("pending");
    expect((await orders.findOrderByCode(o.orderCode))?.status).toBe("PENDING");
    await send("paid");
    expect((await orders.findOrderByCode(o.orderCode))?.status).toBe("PAID");
  });

  it("webhook dengan token salah ditolak", async () => {
    const { webhook } = await load();
    vi.stubEnv("BORDERPAY_WEBHOOK_TOKEN", "rahasia");
    const res = await webhook.POST(
      new Request("http://x", { method: "POST", headers: { "x-borderpay-token": "salah" }, body: '{"event":"payment.paid"}' }),
    );
    expect(res.status).toBe(401);
  });

  it("sesi ujian: waktu & mode terkunci, submit ganda hanya tersimpan sekali", async () => {
    const { attempts, bank } = await load();
    const u = await newUser();
    const pkg = (await bank.readBankStore()).packages.find((p) => p.slug === "skd-2026-akbar-nasional-1")!;
    const start = (mode: "EXAM" | "STUDY") => attempts.startExamSession({ userEmail: u.email, pkg, mode, extendedTime: false });
    const [s1, s2] = await Promise.all([start("EXAM"), start("EXAM")]);
    expect(s2.id).toBe(s1.id);
    expect((await start("STUDY")).mode).toBe("EXAM");

    const submit = () =>
      attempts.submitExamSession({
        pkg, userName: "Uji", userEmail: u.email, instansiSlug: null, instansiNama: null, jalurKebutuhan: "UMUM",
        answers: { "id-asing": { selected: "A", timeSpentSec: 1 } },
      });
    const results = await Promise.allSettled([submit(), submit(), submit()]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const [saved] = await attempts.listAttemptsForUser(u.email);
    expect(saved.scoreTotal).toBe(0);
    expect(saved.isFirstAttempt).toBe(true);
    await expect(start("EXAM")).rejects.toThrow(/sudah menyelesaikan/);
  });

  it("submit jauh setelah waktu habis tersimpan tetapi tidak masuk peringkat", async () => {
    const { attempts, bank, getDb, schema } = await load();
    const u = await newUser();
    const pkg = (await bank.readBankStore()).packages.find((p) => p.slug === "skd-2026-diagnostik-1")!;
    const s = await attempts.startExamSession({ userEmail: u.email, pkg, mode: "EXAM", extendedTime: false });
    await getDb()
      .update(schema.appExamSessions)
      .set({ startedAt: new Date(Date.now() - 3 * 3600_000) })
      .where(eq(schema.appExamSessions.id, s.id));
    const r = await attempts.submitExamSession({
      pkg, userName: "Uji", userEmail: u.email, instansiSlug: null, instansiNama: null, jalurKebutuhan: "UMUM", answers: {},
    });
    expect(r.attempt.isFirstAttempt).toBe(false);
    expect(r.attempt.durationSec).toBe(pkg.durationMinutes * 60);
    expect(r.leaderboard.some((l) => l.id === r.attempt.id)).toBe(false);
  });
});
