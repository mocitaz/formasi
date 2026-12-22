import { beforeAll, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("halaman admin di PostgreSQL", () => {
  beforeAll(() => { process.env.DATABASE_URL = url; });

  it("mencari seluruh pengguna, memilih tier tertinggi, menghitung percobaan dan tidak mengirim kredensial", async () => {
    const { getDb, schema } = await import("@/lib/db");
    const { userPage, getManagedUser } = await import("@/lib/auth/admin-users");
    const db = getDb();
    const marker = crypto.randomUUID();
    const users = await db.insert(schema.users).values(Array.from({ length: 32 }, (_, i) => ({
      email: marker + i + "@contoh.id", name: "Akun " + i, targetInstansiNama: i === 0 ? "50%_" + marker : "500x" + marker,
      role: i === 1 ? "EDITOR" as const : "USER" as const, passwordHash: "dummy",
    }))).returning();
    const u = users[0];
    await db.insert(schema.userEntitlements).values((["ECERAN", "SKD_INTENSIF", "ALL_ACCESS"] as const)
      .map((tier, i) => ({ userId: u.id, tier, expiresAt: new Date(Date.now() + (i === 2 ? -1 : 1) * 86_400_000) })));
    await db.insert(schema.appAttempts).values({ id: marker, userEmail: u.email, userName: u.name, packageSlug: marker, packageId: marker, packageTitle: "Uji" });
    const page = (opts: Record<string, string>) => userPage(new URLSearchParams({ search: marker, ...opts }));
    const first = await page({});
    const last = await page({ page: "2" });
    expect(first.users).toHaveLength(25);
    expect(last.users).toHaveLength(7);
    expect(new Set([...first.users, ...last.users].map(x => x.id)).size).toBe(32);
    expect((await page({ tier: "PAID" })).total).toBe(2);
    expect((await page({ role: "USER", tier: "PAID" })).total).toBe(1);
    expect((await page({ search: "50%_" + marker })).total).toBe(1);
    expect(await getManagedUser(u.id)).toMatchObject({ attemptsCount: 1, activeTier: "SKD_INTENSIF" });
    expect(JSON.stringify(first)).not.toContain("passwordHash");
  });

  it("menjangkau pesanan lama dan memakai batas tanggal WIB inklusif", async () => {
    const { getDb, schema } = await import("@/lib/db");
    const { adminOrderPage } = await import("@/lib/tryout/orders");
    const marker = crypto.randomUUID();
    await getDb().insert(schema.appOrders).values(Array.from({ length: 27 }, (_, i) => ({
      id: marker + i, orderCode: marker + i, userEmail: "uji@contoh.id", userName: "Uji", productName: "Basic", productId: marker,
      amountIdr: 1000, tier: "ECERAN" as const, createdAt: new Date(Date.parse("2020-01-01T17:00:00Z") + (i - 1) * 3600_000),
      paymentIssue: i === 0 ? "UNCONFIRMED" as const : null,
    })));
    const page = (opts: Record<string, string>) => adminOrderPage(new URLSearchParams({ search: marker, ...opts }));
    expect((await page({ page: "2" })).orders).toHaveLength(2);
    expect((await page({ from: "2020-01-02", to: "2020-01-02" })).total).toBe(24);
    expect((await page({ status: "REVIEW" })).orders.map(o => o.id)).toEqual([marker + "0"]);
  });

  it("analisis lintas kelompok mengabaikan mode belajar dan berbagi hasil antarpermintaan", async () => {
    const { getDb, schema } = await import("@/lib/db");
    const { itemSummary } = await import("@/lib/admin/analysis");
    const { readBankStore } = await import("@/lib/tryout/bank");
    const marker = crypto.randomUUID();
    const q = (await readBankStore()).questions[60];
    const { sql } = await import("drizzle-orm");
    const [baseline] = await getDb().select({ previous: sql<number>`count(*)::int` }).from(schema.appAttempts)
      .where(sql`${schema.appAttempts.mode} = 'EXAM' AND ${schema.appAttempts.answers} ? ${q.id}`);
    const best = q.options.find(o => o.score === 5)!.key;
    await getDb().insert(schema.appAttempts).values(Array.from({ length: 211 }, (_, i) => ({
      id: marker + i, userEmail: "sample@contoh.id", userName: "Uji", packageSlug: marker, packageId: marker,
      packageTitle: "Uji", mode: i === 0 ? "STUDY" : "EXAM",
      answers: { [q.id]: { selected: best, score: 5, timeSpentSec: 2 } }, scoreTotal: 5,
    })));
    const [a, b] = await Promise.all([itemSummary(), itemSummary()]);
    expect(a).toBe(b);
    expect(await itemSummary()).toBe(a);
    const sample = a.items.find(item => item.questionId === q.id)?.sample;
    expect(sample).toBeGreaterThanOrEqual(210);
    expect(sample).toBeLessThanOrEqual(baseline.previous + 210);
    expect(JSON.stringify(a)).not.toContain("sample@contoh.id");
  });

  it("trafik ringkasan cocok dengan analitik lengkap termasuk pengunjung berulang", async () => {
    const { getDb, schema } = await import("@/lib/db");
    const { getOverviewTraffic, getVisitorAnalyticsSummary } = await import("@/lib/analytics/store");
    const visitorHash = crypto.randomUUID();
    await getDb().insert(schema.appPageViews).values([0, 1, 5, 9].map(days => ({
      visitorHash, path: "/uji", createdAt: new Date(Date.now() - days * 86_400_000),
    })));
    const [short, full] = await Promise.all([getOverviewTraffic(), getVisitorAnalyticsSummary(14)]);
    expect(full.conversion?.steps).toHaveLength(10);
    expect(short.last7dUnique).toBe(full.last7dUnique);
    expect(short.todayUnique).toBe(full.todayUnique);
    expect(short.daily).toEqual(full.daily.slice(-10).map(({ date, uniqueVisitors }) => ({ date, uniqueVisitors })));
  });

  it("mengukur data ringkasan dibanding ukuran bank yang sebelumnya ikut di setiap halaman", async () => {
    const { panelData } = await import("@/lib/admin/panel");
    const { readBankStore } = await import("@/lib/tryout/bank");
    const bankBytes = Buffer.byteLength(JSON.stringify((await readBankStore()).questions));
    const summary = await panelData("overview", true);
    const bytes = Buffer.byteLength(JSON.stringify(summary));
    console.info("Admin JSON bytes", { bankBytes, bytes });
    expect(bytes).toBeLessThan(bankBytes * 0.3);
    expect(summary.summary?.business?.attempts.length).toBeLessThanOrEqual(6);
    expect(summary.summary?.business?.orders.length).toBeLessThanOrEqual(6);
    expect(JSON.stringify(summary)).not.toMatch(/answers|userEmail|paymentData|passwordHash|questionIds/);
  });
});
