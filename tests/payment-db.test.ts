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
    return { id: row.id, email, entitlements };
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

  it("ubah tier manual tidak menghapus akses yang dibeli", async () => {
    const { orders, getDb, schema } = await load();
    const { setPgUserTier, PaidAccessError } = await import("@/lib/auth/admin-users");
    const u = await newUser();
    const o = await order(u.email, "prod-skd-intensif");
    await orders.updateOrderStatus(o.id, "PAID");
    const [bought] = await u.entitlements();
    await setPgUserTier(u.id, "ALL_ACCESS");
    expect(await u.entitlements()).toHaveLength(2);
    await setPgUserTier(u.id, "SKD_INTENSIF");
    expect(await u.entitlements()).toEqual([bought]);
    await expect(setPgUserTier(u.id, "FREE")).rejects.toThrow(PaidAccessError);
    // Pembelian lama yang belum tertaut tidak boleh ditebak sebagai akses manual
    await getDb().update(schema.userEntitlements).set({ appOrderId: null }).where(eq(schema.userEntitlements.userId, u.id));
    await expect(setPgUserTier(u.id, "FREE")).rejects.toThrow(PaidAccessError);
    expect(await u.entitlements()).toHaveLength(1);
  });

  it("dua checkout bersamaan tidak bisa memakai voucher yang sama", async () => {
    const { growth } = await load();
    const u = await newUser();
    const code = "SEKALI" + Math.random().toString(36).slice(2, 8).toUpperCase();
    await growth.createVoucher({ code, discountType: "PERCENT", value: 10, minOrderIdr: 0, maxUses: 0, validFrom: null, validUntil: null });
    const results = await Promise.allSettled([1, 2, 3].map(() => order(u.email, "prod-skd-intensif", code)));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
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

  it("snapshot upgrade dan voucher tetap berlaku saat katalog berubah dan tiga jalur konfirmasi berlomba", async () => {
    const { orders, growth, bank, getDb, schema, webhook, brevo } = await load();
    const { reconcileDueOrders, reconcileOrder } = await import("@/lib/payment/reconcile");
    const u = await newUser();
    const code = `CEK${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
    await growth.createVoucher({ code, discountType: "FIXED", value: 1000, minOrderIdr: 0, maxUses: 10 });
    const o = await orders.createOrder({
      buyerId: u.id, userEmail: u.email, userName: "Uji", productId: "prod-skd-intensif",
      userActiveTier: "ECERAN", paymentMethod: "QRIS", provider: "borderpay", voucherCode: code,
    });
    const snap = o.snapshot!;
    expect(snap.pricing.creditIdr).toBeGreaterThan(0);
    expect(o.amountIdr).toBe(snap.product.priceIdr - snap.pricing.creditIdr - 1000);
    const catalog = await bank.readBankStore();
    const spy = vi.spyOn(bank, "readBankStore").mockResolvedValue({
      ...catalog, products: catalog.products.map(p => ({ ...p, priceIdr: 999, durationDays: 2, isActive: false })),
    });
    try {
      const t = schema.appOrders;
      await getDb().update(t).set({ reconcileAt: new Date(0) }).where(eq(t.id, o.id));
      vi.stubEnv("BORDERPAY_API_KEY", "bp_test_x");
      vi.stubEnv("BORDERPAY_WEBHOOK_TOKEN", "test");
      vi.stubEnv("BORDERPAY_WEBHOOK_SECRET", "");
      const data = { reference_id: o.orderCode, status: "paid", order_amount: o.amountIdr };
      vi.stubGlobal("fetch", async () => Response.json(data));
      vi.mocked(brevo.sendOrderPaidEmail).mockClear();
      const run = () => reconcileDueOrders(new Date(1000));
      const [a, b, , response] = await Promise.all([run(), run(), reconcileOrder(o, "poll"), webhook.POST(new Request("http://x", {
        method: "POST", headers: { "x-borderpay-token": "test" }, body: JSON.stringify({ event: "payment.paid", data }),
      }))]);
      expect(a + b).toBeLessThanOrEqual(1);
      expect(response.status).toBe(200);
      const rights = await u.entitlements();
      expect(rights).toHaveLength(1);
      expect(rights[0].expiresAt.getTime() - rights[0].startsAt.getTime()).toBe(180 * 86_400_000);
      expect(rights[0].appOrderId).toBe(o.id);
      expect((await orders.findOrderById(o.id))?.snapshot).toEqual(snap);
      expect((await growth.findVoucherByCode(code))?.usedCount).toBe(1);
      expect(brevo.sendOrderPaidEmail).toHaveBeenCalledTimes(1);
    } finally { spy.mockRestore(); }
  });

  it("pekerja berbagi antrean, menunda gangguan gateway dan berhenti setelah batas pemeriksaan", async () => {
    const { orders, getDb, schema } = await load();
    const { reconcileDueOrders } = await import("@/lib/payment/reconcile");
    vi.stubEnv("PAYMENT_PROVIDER", "borderpay");
    vi.stubEnv("BORDERPAY_API_KEY", "bp_test_x");
    const u = await newUser();
    const o = await order(u.email, "prod-eceran-to");
    const t = schema.appOrders;
    await getDb().update(t).set({ createdAt: new Date(0), reconcileAt: new Date(0) }).where(eq(t.id, o.id));
    const fetchStatus = vi.fn(async () => new Response(null, { status: 503 }));
    vi.stubGlobal("fetch", fetchStatus);
    const run = () => reconcileDueOrders(new Date(1000));
    expect((await Promise.all([run(), run()])).sort()).toEqual([0, 1]);
    expect(await run()).toBe(0);
    expect(fetchStatus).toHaveBeenCalledTimes(1);
    expect(await reconcileDueOrders(new Date(4 * 86_400_000))).toBe(1);
    expect(await reconcileDueOrders(new Date(5 * 86_400_000))).toBe(0);
    expect((await orders.adminOrderPage(new URLSearchParams({ status: "REVIEW", search: o.orderCode }))).orders.find(r => r.id === o.id)).toMatchObject({ status: "PENDING", paymentIssue: "UNCONFIRMED" });
    expect(await u.entitlements()).toHaveLength(0);
  });

  it("menahan bukti tidak cocok, menerima pelunasan terlambat, menghormati pembatalan admin", async () => {
    const { orders } = await load();
    const { applyGatewayStatus, PaymentMismatch } = await import("@/lib/payment/reconcile");
    const u = await newUser();
    vi.stubEnv("PAYMENT_PROVIDER", "borderpay");
    const o = await order(u.email, "prod-eceran-to");
    const proof = { provider: "borderpay", status: "PAID", amount: o.amountIdr, referenceId: o.orderCode } as const;
    for (const amount of [null, 0, o.amountIdr - 1, o.amountIdr + 1]) {
      await expect(applyGatewayStatus(o, { ...proof, amount }, "test")).rejects.toThrow(PaymentMismatch);
    }
    await expect(applyGatewayStatus(o, { ...proof, referenceId: "lain" }, "test")).rejects.toThrow(PaymentMismatch);
    await expect(applyGatewayStatus(o, { ...proof, provider: "midtrans" }, "test")).rejects.toThrow(PaymentMismatch);
    expect((await orders.findOrderById(o.id))?.paymentIssue).toBe("REFERENCE_MISMATCH");
    expect(await u.entitlements()).toHaveLength(0);
    const expired = await applyGatewayStatus(o, { ...proof, status: "EXPIRED" }, "test");
    expect(await applyGatewayStatus(expired, proof, "test")).toMatchObject({ status: "PAID", paymentIssue: null });
    const second = await order(u.email, "prod-eceran-to");
    await orders.updateOrderStatus(second.id, "CANCELLED", { force: true, expected: "PENDING" });
    expect((await applyGatewayStatus(second, { ...proof, referenceId: second.orderCode }, "test")).status).toBe("CANCELLED");
    const { schema, getDb } = await load();
    const closed = (await orders.findOrderById(second.id))!;
    await applyGatewayStatus(closed, { ...proof, referenceId: second.orderCode }, "test");
    expect((await getDb().select().from(schema.appAuditLogs).where(eq(schema.appAuditLogs.target, second.orderCode))).map(l => l.action))
      .toEqual(["PAYMENT_AFTER_CANCEL", "PAYMENT_AFTER_CANCEL"]);
    expect(await u.entitlements()).toHaveLength(1);
    // Pesanan sebelum migrasi yang batal: akses tidak aktif otomatis, tetapi masuk daftar tinjauan admin
    const legacy = await order(u.email, "prod-eceran-to");
    await getDb().update(schema.appOrders).set({ snapshot: null, status: "CANCELLED" }).where(eq(schema.appOrders.id, legacy.id));
    await applyGatewayStatus((await orders.findOrderById(legacy.id))!, { ...proof, referenceId: legacy.orderCode }, "test");
    expect(await orders.findOrderById(legacy.id)).toMatchObject({ status: "CANCELLED", paymentIssue: "UNCONFIRMED" });
    expect(await u.entitlements()).toHaveLength(1);
  });

  it("akun pengganti tidak menerima akses, pemulihan pembeli asli tidak mengulang pembayaran", async () => {
    const { orders, getDb, schema } = await load();
    const { reconcileOrder } = await import("@/lib/payment/reconcile");
    const u = await newUser();
    const buyerId = crypto.randomUUID();
    const o = await orders.createOrder({ buyerId, userEmail: u.email, productId: "prod-eceran-to", paymentMethod: "QRIS", userName: "Uji" });
    const paid = (await orders.updateOrderStatus(o.id, "PAID"))!;
    expect(paid.paymentIssue).toBe("BUYER_MISSING");
    expect(await u.entitlements()).toHaveLength(0);
    await getDb().insert(schema.users).values({ id: buyerId, name: "Asli", email: "asli" + u.email });
    await Promise.all([reconcileOrder(paid, "test"), reconcileOrder(paid, "test")]);
    expect(await orders.findOrderById(o.id)).toMatchObject({ paidAt: paid.paidAt, paymentIssue: null });
    const t = schema.userEntitlements;
    expect(await getDb().select().from(t).where(eq(t.appOrderId, o.id))).toMatchObject([{ userId: buyerId }]);
  });

  it("order lama tanpa snapshot bisa lunas, akses lama tanpa tautan tidak diterbitkan lagi", async () => {
    const { orders, getDb, schema } = await load();
    const u = await newUser();
    const o = await order(u.email, "prod-eceran-to");
    await getDb().update(schema.appOrders).set({ snapshot: null }).where(eq(schema.appOrders.id, o.id));
    const paid = await orders.updateOrderStatus(o.id, "PAID");
    const t = schema.userEntitlements;
    await getDb().update(t).set({ appOrderId: null }).where(eq(t.userId, u.id));
    expect(await orders.updateOrderStatus(o.id, "PAID")).toEqual(paid);
    await expect(orders.updateOrderStatus(o.id, "CANCELLED", { force: true })).rejects.toThrow(orders.UnlinkedAccessError);
    expect(await orders.findOrderById(o.id)).toEqual(paid);
    expect(await u.entitlements()).toHaveLength(1);
  });

  it("webhook tanpa token hanya mempercayai API BorderPay, bukan header", async () => {
    const { webhook, orders } = await load();
    const u = await newUser();
    vi.stubEnv("PAYMENT_PROVIDER", "borderpay");
    const o = await order(u.email, "prod-all-access");
    vi.stubEnv("BORDERPAY_API_KEY", "bp_test_x");
    vi.stubEnv("BORDERPAY_WEBHOOK_TOKEN", "");
    const send = (status: string) => {
      vi.stubGlobal("fetch", async () => Response.json({ reference_id: o.orderCode, status, order_amount: o.amountIdr }));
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

  it("membedakan langganan yang berakhir setelah sesi dimulai dari akses yang dicabut", async () => {
    const { getDb, schema } = await load();
    const { hadExamAccess } = await import("@/lib/tryout/access");
    const u = await newUser();
    const start = new Date(Date.now() - 60_000).toISOString();
    const t = schema.userEntitlements;
    const [right] = await getDb().insert(t).values({
      userId: u.id, tier: "SKD_INTENSIF",
      startsAt: new Date(Date.now() - 120_000), expiresAt: new Date(Date.now() - 30_000),
    }).returning();
    expect(await hadExamAccess(u, start)).toBe(true);
    expect(await hadExamAccess(u, new Date().toISOString())).toBe(false);
    await getDb().delete(t).where(eq(t.id, right.id));
    expect(await hadExamAccess(u, start)).toBe(false);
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
    const results = await Promise.all([submit(), submit(), submit()]);
    expect(results.filter(r => !r.replayed)).toHaveLength(1);
    for (const r of results) {
      expect(r.leaderboard.filter(row => row.id === r.attempt.id)).toHaveLength(1);
      expect(r.leaderboardTotal).toBeGreaterThanOrEqual(1);
    }
    expect(new Set(results.map(r => r.attempt.id)).size).toBe(1);
    const history = await attempts.listAttemptsForUser(u.email);
    expect(history).toHaveLength(1);
    const [saved] = history;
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
