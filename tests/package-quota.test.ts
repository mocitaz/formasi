import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as startRoute } from "@/app/api/tryout/start/route";
import { getDb, schema } from "@/lib/db";
import { listStartedPackages } from "@/lib/tryout/attempts";
import { readBankStore } from "@/lib/tryout/bank";
import * as runtime from "@/lib/tryout/runtime";

const me = vi.hoisted(() => ({ user: null as null | Record<string, unknown> }));
vi.mock("@/lib/auth/session", () => ({ getCurrentUser: async () => me.user }));
vi.mock("@/lib/email/brevo", () => ({ sendTryoutResultEmail: vi.fn() }));
vi.mock("@/lib/cache/store", () => ({ checkRateLimitAsync: async () => ({ allowed: true }) }));

const testUrl = process.env.TEST_DATABASE_URL;
for (const postgres of [false, true]) {
  describe.skipIf(postgres && !testUrl)(`Kuota paket paralel ${postgres ? "PostgreSQL" : "mode berkas"}`, () => {
    let email: string;
    beforeEach(() => {
      vi.stubEnv("DATABASE_URL", postgres ? testUrl! : "");
      if (!postgres) {
        let local = { attempts: [], users: [], examSessions: [] } as unknown as runtime.RuntimeStore;
        vi.spyOn(runtime, "readRuntimeStore").mockImplementation(async () => structuredClone(local));
        vi.spyOn(runtime, "writeRuntimeStore").mockImplementation(async (store) => { local = structuredClone(store); });
      }
    });
    afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); });

    async function login(tier: "ECERAN" | "SKD_INTENSIF", purchases = 1) {
      email = `${randomUUID()}@test.invalid`;
      let id = email;
      if (postgres) {
        const [row] = await getDb().insert(schema.users).values({ email, name: "Uji" }).returning();
        id = row.id;
        await getDb().insert(schema.userEntitlements).values(Array.from({ length: purchases }, () => ({
          userId: id, tier, startsAt: new Date(Date.now() - 60_000), expiresAt: new Date(Date.now() + 86_400_000),
        })));
      }
      me.user = { id, email, name: "Uji", role: "USER", activeTier: tier };
    }
    const paid = async (type: "SKD" | "SKB", n: number) => {
      const found = (await readBankStore()).packages.filter((p) => !p.isFree && p.status === "PUBLISHED" && (p.examType === "SKB") === (type === "SKB"));
      expect(found.length).toBeGreaterThanOrEqual(n);
      return found.slice(0, n);
    };
    const start = async (packageSlug: string) =>
      (await startRoute(new Request("http://x/", { method: "POST", body: JSON.stringify({ packageSlug, mode: "EXAM" }) }))).status;
    const count = (codes: number[], code: number) => codes.filter((c) => c === code).length;

    it("Basic hanya membuka 2 SKD dan 2 SKB walau semua diminta bersamaan", async () => {
      await login("ECERAN");
      const skd = await paid("SKD", 8);
      const skb = await paid("SKB", 5);
      const codes = await Promise.all([...skd, ...skb].map((p) => start(p.slug)));
      expect(count(codes.slice(0, 8), 200)).toBe(2);
      expect(count(codes.slice(8), 200)).toBe(2);
      expect(count(codes, 403)).toBe(9);
      const started = await listStartedPackages(email, new Date(0));
      expect(started).toHaveLength(4);
      // Paket yang sudah dimulai tetap bisa dilanjutkan setelah kuota penuh
      const open = skd.find((p) => started.includes(p.id))!;
      expect(await Promise.all([start(open.slug), start(open.slug)])).toEqual([200, 200]);
    });

    it("Pro membuka semua SKD tetapi hanya 4 SKB", async () => {
      await login("SKD_INTENSIF");
      const skd = await Promise.all((await paid("SKD", 4)).map((p) => start(p.slug)));
      const skb = await Promise.all((await paid("SKB", 5)).map((p) => start(p.slug)));
      expect(count(skd, 200)).toBe(4);
      expect(count(skb, 200)).toBe(4);
    });

    it("dua tab yang memulai paket sama memakai satu sesi dan satu kuota", async () => {
      await login("ECERAN");
      const [a, b, c] = await paid("SKD", 3);
      expect(await Promise.all([start(a.slug), start(a.slug), start(a.slug)])).toEqual([200, 200, 200]);
      expect(await start(b.slug)).toBe(200);
      expect(await start(c.slug)).toBe(403);
    });

    it.runIf(postgres)("dua pembelian Basic memberi 4 kuota SKD dan peserta lain tidak ikut terhitung", async () => {
      const skd = await paid("SKD", 8);
      await login("ECERAN", 2);
      expect(count(await Promise.all(skd.map((p) => start(p.slug))), 200)).toBe(4);
      const rows = await getDb().select().from(schema.appExamSessions).where(eq(schema.appExamSessions.userEmail, email));
      expect(rows).toHaveLength(4);
      await login("ECERAN");
      expect(count(await Promise.all(skd.map((p) => start(p.slug))), 200)).toBe(2);
    });
  });
}
