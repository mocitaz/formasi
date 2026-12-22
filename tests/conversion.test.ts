import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { browserKey, recordInteraction, recordRegistration } from "@/lib/analytics/events";
import { conversionSummary } from "@/lib/analytics/conversion";
import { VISITOR_COOKIE } from "@/lib/analytics/browser";
import { createSession } from "@/lib/auth/session";
import { ensureRuntimeSchema, getDb, schema } from "@/lib/db";
import { readBankStore } from "@/lib/tryout/bank";
import { computeUpgradePricing } from "@/lib/tryout/upgrade";
import { startExamSession } from "@/lib/tryout/attempts";

const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => ({ value: jar.get(name) }),
    set: (name: string, value: string) => jar.set(name, value),
  }),
}));

it("ID statistik stabil lintas hari, tanpa nilai mentah dan tanpa mencampurkan format lama", () => {
  const raw = randomUUID();
  const key = browserKey(raw);
  expect(key).toMatch(/^v2:[0-9a-f]{32}$/);
  expect(key).not.toContain(raw);
  expect(browserKey(raw)).toBe(key);
  expect(browserKey(randomUUID())).not.toBe(key);
  expect(browserKey("bukan-id")).toBeNull();
  expect(browserKey()).toBeNull();
});

const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("konversi PostgreSQL", () => {
  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    await ensureRuntimeSchema();
  });

  it("hanya menerima interaksi browser, tanpa pendaftaran atau pelunasan dari klien", async () => {
    const { POST } = await import("@/app/api/analytics/track/route");
    const raw = randomUUID();
    jar.set(VISITOR_COOKIE, raw);
    for (const event of ["registration_completed", "payment_success", "formasi_search"]) {
      const response = await POST(new Request("https://contoh.id/api/analytics/track", {
        method: "POST", headers: { "user-agent": "Mozilla/5.0 Chrome/121.0" },
        body: JSON.stringify({ event, path: "/cari" }),
      }));
      expect(response.status).toBe(204);
    }
    const t = schema.appConversionEvents;
    const rows = await getDb().select({ kind: t.kind }).from(t).where(eq(t.visitorHash, browserKey(raw)!));
    expect(rows).toEqual([{ kind: "formasi_search" }]);
  });

  it("menautkan kunjungan pertama, registrasi, sesi gratis dan laporan milik akun, tanpa duplikasi", async () => {
    const db = getDb();
    const raw = randomUUID();
    jar.set(VISITOR_COOKIE, raw);
    const visitorHash = browserKey(raw)!;
    const [u, other] = await db.insert(schema.users).values([1, 2].map(i => ({
      name: "Uji", email: raw + i + "@contoh.id",
    }))).returning();
    await db.insert(schema.appPageViews).values([
      { visitorHash, path: "/", referrer: "Google", createdAt: new Date(Date.now() - 10000) },
      { visitorHash, path: "/daftar", referrer: "Internal" },
    ]);
    await Promise.all([recordRegistration(u.id), recordRegistration(u.id)]);
    const pkg = (await readBankStore()).packages.find(p => p.isFree && p.status === "PUBLISHED")!;
    const input = { userId: u.id, userEmail: u.email, pkg, mode: "EXAM" as const, extendedTime: false };
    const session = await startExamSession(input);
    expect((await startExamSession(input)).id).toBe(session.id);
    await db.insert(schema.appAttempts).values({
      id: raw, examSessionId: session.id, userEmail: u.email, userName: u.name,
      packageId: pkg.id, packageTitle: pkg.title, packageSlug: pkg.slug,
    });
    await createSession(other.id);
    await recordInteraction("/tryout/uji", visitorHash, "score_report_viewed", raw);
    const t = schema.appConversionEvents;
    expect(await db.select().from(t).where(eq(t.attemptId, raw))).toHaveLength(0);
    await createSession(u.id);
    await recordInteraction("/tryout/uji", visitorHash, "score_report_viewed", raw);
    await recordInteraction("/dashboard/riwayat/" + raw, visitorHash);
    await recordInteraction("/paket", visitorHash);
    const entries = await db.select().from(t).where(eq(t.accountId, u.id));
    expect(entries.map(e => e.kind).sort()).toEqual(["activity", "pricing_viewed", "registration_completed", "score_report_viewed"]);
    expect(entries.find(e => e.kind === "registration_completed")).toMatchObject({ channel: "Google", visitorHash });
  });

  it("mengikuti urutan per browser, akun, sesi dan order, serta memisahkan rasio langsung dan retensi WIB", async () => {
    const db = getDb();
    const product = (await readBankStore()).products[0];
    const day = 86_400_000;
    const start = "2006-01-01T00:00:00+07:00";
    const time = (minute: number, days = 0) => new Date(Date.parse(start) + minute * 60000 + days * day);
    const now = time(30, 6);
    const cleanup = new Error("rollback fixture");
    await expect(db.transaction(async tx => {
      const [a, b, c, d, e] = Array.from({ length: 5 }, () => randomUUID());
      const visitor = (uid: string) => browserKey(uid)!;
      const view = (uid: string, path: string, m: number) => ({ visitorHash: visitor(uid), path, createdAt: time(m) });
      await tx.insert(schema.appPageViews).values([
        view(a, "/", 1), view(a, "/formasi/1", 3), view(a, "/paket", 1441),
        view(b, "/", 1), view(b, "/formasi/1", 2), view(c, "/paket", 1),
        { visitorHash: "lama", path: "/checkout/basic", createdAt: time(1) },
      ]);
      const event = (kind: string, uid: string, m: number, days = 0) => ({
        id: randomUUID() as string, kind, visitorHash: visitor(uid), accountId: uid, createdAt: time(m, days),
      });
      const reg = (uid: string, days = 0) => ({
        ...event("registration_completed", uid, 4, days), id: "registration:" + uid, channel: "Google",
      });
      const active = (uid: string) => ({
        ...event("activity", uid, 0, 1), id: "activity:" + uid + ":2006-01-02",
      });
      await tx.insert(schema.appConversionEvents).values([
        event("formasi_search", a, 2), event("formasi_search", b, 3), reg(a), reg(b), reg(d, -6), reg(e, -29),
        active(a), active(d), active(e), event("pricing_viewed", a, 6),
        { ...event("score_report_viewed", a, 9), attemptId: "attempt-a" },
      ]);
      await tx.insert(schema.appExamSessions).values([a, b].map(uid => ({
        id: uid, userEmail: uid + "@contoh.id", packageId: "uji", questionIds: [], durationSec: 60, freeUserId: uid, startedAt: time(5),
      })));
      await tx.insert(schema.appAttempts).values({
        id: "attempt-a", examSessionId: a, userEmail: a + "@contoh.id", userName: "A", packageId: "uji",
        packageSlug: "uji", packageTitle: "Uji", submittedAt: time(8),
      });
      const order = (buyerId: string, minute: number) => ({
        id: randomUUID(), orderCode: randomUUID(), userEmail: "contoh@contoh.id", userName: "Uji", productId: product.id,
        productName: product.name, tier: product.tier, amountIdr: 50000, createdAt: time(minute),
        snapshot: { version: 1 as const, product, provider: "borderpay" as const, buyerId, pricing: computeUpgradePricing("FREE", product, [product]),
          amountIdr: 50000, voucherCode: null, voucherDiscountIdr: 0 },
        paymentData: {}, status: "PAID" as const, paidAt: time(minute + 1),
      });
      const test = order(a, 14);
      const pending = order(a, 11);
      await tx.insert(schema.appOrders).values([
        order(a, 7), { ...pending, status: "PENDING", paidAt: null },
        { ...order(b, 12), status: "EXPIRED", paidAt: null },
        { ...order(a, 13), amountIdr: 0 }, { ...test, snapshot: { ...test.snapshot, testMode: true } },
        { ...order(a, 15), status: "CANCELLED" }, { ...order(a, 16), snapshot: null },
        { ...order(a, 17), paymentData: null, status: "CANCELLED", paidAt: null },
        { ...order(a, 18), status: "PENDING", createdAt: time(0, 6), paidAt: null },
      ]);
      const read = () => conversionSummary(start, now, tx);
      const initial = await read();
      expect(initial.steps).toEqual([3, 2, 1, 1, 1, 1, 1, 0, 0, 0]);
      expect(initial.registration).toEqual({ converted: 2, eligible: 3 });
      expect(initial.tryout).toEqual({ converted: 2, eligible: 2 });
      expect(initial.completion).toEqual({ converted: 1, eligible: 2 });
      expect(initial.paid).toEqual({ converted: 1, eligible: 2 });
      expect(initial.retention).toEqual([
        { day: 1, eligible: 2, converted: 1 }, { day: 7, eligible: 1, converted: 1 }, { day: 30, eligible: 1, converted: 1 },
      ]);
      await tx.insert(schema.appConversionEvents).values(event("pricing_viewed", a, 10));
      expect((await read()).steps.slice(-3)).toEqual([1, 1, 0]);
      await tx.update(schema.appOrders).set({ status: "PAID", paidAt: time(1, 2) }).where(eq(schema.appOrders.id, pending.id));
      const final = await read();
      expect(final.steps.slice(-3)).toEqual([1, 1, 1]);
      expect(final.abandonment).toEqual({ converted: 1, eligible: 3 });
      expect(final.channels).toEqual([
        { channel: "Google", orders: 2, revenue: 100000 }, { channel: "Tanpa atribusi", orders: 1, revenue: 50000 },
      ]);
      expect(await read()).toEqual(final);
      throw cleanup;
    })).rejects.toBe(cleanup);
  });
});
