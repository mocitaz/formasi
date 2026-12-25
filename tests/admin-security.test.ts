import { mkdtempSync, symlinkSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";

/** Perlindungan tindakan admin: konfirmasi ulang, hapus pengguna, umur sesi staf, dan riwayat. */
const root = process.cwd();
const me = vi.hoisted(() => ({ user: { id: "usr-uji-admin", email: "admin@formasi.web.id", role: "ADMIN" } }));
vi.mock("@/lib/auth/session", async (original) => ({
  ...(await original<object>()),
  getCurrentUser: async () => me.user,
  getSessionAgeMs: async () => null,
}));

type Handler = (req: Request) => Promise<Response>;
const request = (handler: unknown, method: string, body?: unknown, query = "") =>
  (handler as Handler)(new Request(`http://x/api/admin${query}`, { method, body: body === undefined ? undefined : JSON.stringify(body) }));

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
    { ...base, id: me.user.id, email: "admin-uji@contoh.id", name: "Admin Uji", role: "ADMIN", passwordHash: await hashPassword("rahasia-uji") },
    { ...base, id: "usr-kosong", email: "kosong@contoh.id", name: "Belum Apa Apa" },
    { ...base, id: "usr-riwayat", email: "riwayat@contoh.id", name: "Ada Riwayat" },
  );
  runtime.attempts.push({
    id: "att-uji", userEmail: "riwayat@contoh.id", userName: "Ada Riwayat", packageId: "p", packageSlug: "p", packageTitle: "P", mode: "EXAM",
    isFirstAttempt: true, instansiSlug: null, instansiNama: null, jalurKebutuhan: "UMUM", scoreTwk: 0, scoreTiu: 0, scoreTkp: 0,
    scoreTotal: 0, passedPg: false, durationSec: 1, answers: {}, submittedAt: new Date().toISOString(),
  });
  await writeRuntimeStore(runtime);
});

describe("hapus pengguna", () => {
  const remove = async (id: string, body?: unknown) => {
    const { DELETE } = await import("@/app/api/admin/users/route");
    const res = await request(DELETE, "DELETE", body, `?id=${id}`);
    return { status: res.status, ...(await res.json()) };
  };

  it("menolak akun yang punya riwayat ujian", async () => {
    expect((await remove("usr-riwayat", { reason: "akun ganda", password: "rahasia-uji" })).status).toBe(409);
  });
  it("menuntut alasan dan password yang benar", async () => {
    expect((await remove("usr-kosong")).status).toBe(400);
    expect((await remove("usr-kosong", { reason: "akun ganda", password: "salah" })).status).toBe(403);
    expect((await remove("usr-kosong", { reason: "akun ganda", password: "rahasia-uji" })).status).toBe(200);
  });
  it("mencatat alasannya, dan riwayat bisa disaring serta diekspor", async () => {
    const { GET } = await import("@/app/api/admin/audit/route");
    const page = await (await request(GET, "GET", undefined, "?action=DELETE_USER")).json();
    expect(page.total).toBe(1);
    expect(page.logs[0].detail).toContain("alasan: akun ganda");
    expect((await (await request(GET, "GET", undefined, "?from=2000-01-01&to=2000-01-02")).json()).total).toBe(0);
    const csv = await (await request(GET, "GET", undefined, "?format=csv&q=kosong")).text();
    expect(csv.split("\n")[0]).toBe("created_at,actor,action,target,detail");
    expect(csv).toContain("kosong@contoh.id");
  });
});

describe("harga", () => {
  it("tidak berubah tanpa alasan dan password", async () => {
    const { PATCH } = await import("@/app/api/admin/pricing/route");
    const res = await request(PATCH, "PATCH", { type: "product", id: "prod-eceran-to", priceIdr: 1 });
    expect(res.status).toBe(400);
  });
});

describe("umur sesi", () => {
  it("staf habis setelah 12 jam, peserta tidak", async () => {
    const { staffSessionExpired } = await import("@/lib/auth/session");
    const createdHoursAgo = (h: number) => new Date(Date.now() + 30 * 86_400_000 - h * 3_600_000);
    expect(staffSessionExpired("ADMIN", createdHoursAgo(13))).toBe(true);
    expect(staffSessionExpired("EDITOR", createdHoursAgo(11))).toBe(false);
    expect(staffSessionExpired("USER", createdHoursAgo(200))).toBe(false);
  });
});
