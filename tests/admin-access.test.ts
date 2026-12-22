import { mkdtempSync, readdirSync, readFileSync, statSync, symlinkSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

/** Memanggil rute admin sungguhan sebagai tiap peran. Penyimpanan lokal diarahkan ke folder sementara. */
const root = process.cwd();
const me = vi.hoisted(() => ({ user: null as null | { id: string; email: string; role: string } }));
vi.mock("@/lib/auth/session", async (original) => ({ ...(await original<object>()), getCurrentUser: async () => me.user }));

const as = (role: "ADMIN" | "EDITOR" | "USER" | null) => {
  me.user = role && { id: `usr-${role}`, email: `${role.toLowerCase()}@contoh.id`, role };
};
const modules = (import.meta as unknown as { glob: (p: string) => Record<string, () => Promise<unknown>> }).glob("../app/api/admin/**/route.ts");
type Handler = (req: Request) => Promise<Response>;
const call = async (route: string, method: string, body?: unknown, query = "") => {
  const mod = (await modules[`../app/api/admin/${route}/route.ts`]()) as Record<string, Handler>;
  const res = await mod[method](new Request(`http://x/api/admin/${route}${query}`, { method, body: body === undefined ? undefined : JSON.stringify(body) }));
  const text = await res.text();
  return { status: res.status, text, json: (text.startsWith("{") ? JSON.parse(text) : {}) as Record<string, never> };
};
const store = async () => (await import("@/lib/tryout/bank")).readBankStore();

beforeAll(() => {
  vi.stubEnv("DATABASE_URL", "");
  const tmp = mkdtempSync(path.join(os.tmpdir(), "formasi-"));
  symlinkSync(path.join(root, "data"), path.join(tmp, "data"));
  vi.spyOn(process, "cwd").mockReturnValue(tmp);
});
beforeEach(() => as(null));

const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(path.join(dir, f)).isDirectory() ? files(path.join(dir, f)) : [path.join(dir, f)]));
const routes = files(path.join(root, "app/api/admin")).map((f) => {
  const src = readFileSync(f, "utf8");
  return { name: path.relative(path.join(root, "app/api/admin"), path.dirname(f)), src, methods: [...src.matchAll(/export (?:const|async function|function) (GET|POST|PUT|PATCH|DELETE)\b(.*)/g)] };
});

describe("rute admin", () => {
  it("semuanya dibungkus staffRoute", () => {
    expect(routes.length).toBeGreaterThan(8);
    for (const r of routes) for (const m of r.methods) expect(`${r.name} ${m[0]}`).toContain("= staffRoute(");
  });
  it("menolak tamu dan peserta di setiap metode", async () => {
    for (const r of routes) {
      for (const m of r.methods) {
        as(null);
        expect([r.name, m[1], (await call(r.name, m[1], m[1] === "GET" ? undefined : {})).status]).toEqual([r.name, m[1], 401]);
        as("USER");
        expect([r.name, m[1], (await call(r.name, m[1], m[1] === "GET" ? undefined : {})).status]).toEqual([r.name, m[1], 403]);
      }
    }
  });
  it("editor ditolak di semua rute khusus admin", async () => {
    as("EDITOR");
    const denied = [
      ["analytics", "GET"], ["growth", "GET"], ["orders", "GET"], ["orders", "PATCH"], ["orders/csv", "GET"], ["pricing", "PATCH"], ["review", "POST"],
      ["revisions", "POST"], ["users", "GET"], ["users", "POST"], ["users", "PATCH"], ["users", "DELETE"], ["packages", "POST"], ["packages", "DELETE"],
    ];
    for (const [r, m] of denied) expect([r, m, (await call(r, m, m === "GET" ? undefined : {})).status]).toEqual([r, m, 403]);
    for (const type of ["create_voucher", "toggle_voucher", "delete_voucher", "update_announcement"]) expect((await call("growth", "POST", { type })).status).toBe(403);
    expect((await call("revisions", "GET", undefined, "?kind=PRODUCT&id=prod-eceran-to")).status).toBe(403);
    expect((await call("revisions", "GET", undefined, "?kind=QUESTION")).status).toBe(403);
  });
});

describe("batas wewenang editor", () => {
  it("data soal untuk editor tidak memuat harga atau metode bayar", async () => {
    as("EDITOR");
    const { text } = await call("store", "GET");
    expect(text).not.toMatch(/priceIdr|paymentMethods/);
  });
  it("hanya judul dan deskripsi paket yang bisa diubah", async () => {
    as("EDITOR");
    const pkg = (await store()).packages.find((p) => !p.isFree)!;
    expect((await call("packages", "PATCH", { id: pkg.id, isFree: true })).status).toBe(403);
    expect((await call("packages", "PATCH", { id: pkg.id, title: "Judul baru", status: "DRAFT" })).status).toBe(403);
    expect((await call("packages", "PATCH", { id: pkg.id, title: "Judul baru" })).status).toBe(200);
    const after = (await store()).packages.find((p) => p.id === pkg.id)!;
    expect([after.title, after.isFree, after.status]).toEqual(["Judul baru", false, pkg.status]);
  });
  it("perubahan soal tayang menjadi usulan sampai admin menyetujui", async () => {
    const q = (await store()).questions[0];
    as("EDITOR");
    expect((await call("questions", "POST", { ...q, stem: "Usulan dari editor" })).json.proposalFor).toBe(q.id);
    expect((await store()).questions.find((x) => x.id === q.id)?.stem).toBe(q.stem);
    expect((await call("questions", "DELETE", undefined, `?id=${q.id}`)).status).toBe(403);

    const proposal = (await call("store", "GET", undefined, "?id=" + encodeURIComponent(q.id))).json.proposal as { id: string; targetId: string };
    expect(proposal.targetId).toBe(q.id);
    expect((await call("review", "POST", { target: "proposal", id: proposal.id, approve: true })).status).toBe(403);
    as("ADMIN");
    expect((await call("review", "POST", { target: "proposal", id: proposal.id, approve: true })).status).toBe(200);
    expect((await store()).questions.find((x) => x.id === q.id)?.stem).toBe("Usulan dari editor");
    expect((await call("review", "POST", { target: "proposal", id: proposal.id, approve: true })).status).toBe(409);
  });
  it("soal baru tidak bisa langsung ditayangkan, dan impor masuk tinjauan", async () => {
    const { id: _id, ...base } = (await store()).questions[1];
    void _id;
    as("EDITOR");
    expect((await call("questions", "POST", { ...base, status: "PUBLISHED" })).status).toBe(403);
    expect((await call("questions", "POST", { bulk: [{ ...base, id: "uji-impor", status: "PUBLISHED" }] })).status).toBe(201);
    expect((await store()).questions.find((q) => q.id === "uji-impor")?.status).toBe("REVIEW");
    expect((await call("questions", "POST", { bulk: [{ ...base, id: (await store()).questions.find((q) => q.status === "PUBLISHED")!.id }] })).status).toBe(403);
  });
  it("simpanan dari versi lama ditolak", async () => {
    as("ADMIN");
    const q = (await store()).questions[2];
    const seen = { updatedAt: q.updatedAt ?? null, proposalId: null };
    expect((await call("questions", "POST", { ...q, stem: "Simpanan pertama", seen })).status).toBe(201);
    expect((await call("questions", "POST", { ...q, stem: "Simpanan kedua", seen })).status).toBe(409);
  });
  it("alamat gambar berbahaya dan berkas bukan gambar ditolak", async () => {
    as("EDITOR");
    const q = (await store()).questions[3];
    expect((await call("questions", "POST", { ...q, imageUrl: "javascript:alert(1)" })).status).toBe(400);
    expect((await call("images", "POST", "<svg onload=alert(1)>")).status).toBe(400);
  });
});

describe("latihan publik", () => {
  it("soal baru tertutup sampai admin membukanya, dan soal paket tidak bisa dibuka", async () => {
    const { drillPool } = await import("@/lib/tryout/drill");
    const inPool = async (id: string) => drillPool(await store()).some((q) => q.id === id);
    const bank = await store();
    const { id: _id, practice: _practice, ...base } = bank.questions.find((q) => q.practice && q.category === "TIU")!;
    void _id;
    void _practice;

    as("ADMIN");
    const made = (await call("questions", "POST", { ...base, status: "PUBLISHED" })).json.question as { id: string };
    expect(await inPool(made.id)).toBe(false);
    expect((await call("questions", "POST", { ...base, id: made.id, status: "PUBLISHED", practice: true })).status).toBe(201);
    expect(await inPool(made.id)).toBe(true);

    // Penanda tetap ada walau simpanan tidak menyebutnya, dan bisa dicabut
    await call("questions", "POST", { ...base, id: made.id, status: "PUBLISHED" });
    expect(await inPool(made.id)).toBe(true);
    await call("questions", "POST", { ...base, id: _id, status: "PUBLISHED", practice: false });
    expect(await inPool(_id)).toBe(false);

    const packaged = bank.questions.find((q) => q.id === bank.packages[0].questionIds[5])!;
    expect((await call("questions", "POST", { ...packaged, practice: true })).status).toBe(400);

    as("EDITOR");
    expect((await call("questions", "POST", { bulk: [{ ...base, id: "uji-latihan", status: "DRAFT", practice: true }] })).status).toBe(201);
    as("ADMIN");
    const draft = (await store()).questions.find((q) => q.id === "uji-latihan")!;
    expect(draft.practice).toBe(false);
    await call("questions", "POST", { ...draft, status: "PUBLISHED" });
    expect(await inPool("uji-latihan")).toBe(false);
  });
});

describe("paket yang dihapus", () => {
  it("soalnya tidak bocor ke latihan publik, dan paketnya bisa dipulihkan", async () => {
    const { drillPool } = await import("@/lib/tryout/drill");
    as("ADMIN");
    const pkg = (await store()).packages.find((p) => p.slug === "skd-2026-akbar-nasional-1")!;
    expect((await call("packages", "DELETE", undefined, `?id=${pkg.id}`)).status).toBe(200);
    const ids = new Set(pkg.questionIds);
    const bank = await store();
    expect(bank.packages.some((p) => p.id === pkg.id)).toBe(false);
    expect(drillPool(bank).some((q) => ids.has(q.id))).toBe(false);

    const [rev] = (await call("revisions", "GET", undefined, "?kind=PACKAGE")).json.revisions as { id: string }[];
    expect((await call("revisions", "POST", { restore: rev.id })).status).toBe(200);
    const back = (await store()).packages.find((p) => p.id === pkg.id)!;
    expect([back.status, back.questionIds.length]).toEqual(["DRAFT", pkg.questionIds.length]);
  });
});

describe("admin terakhir", () => {
  it("tidak bisa menurunkan atau menonaktifkan dirinya", async () => {
    as("ADMIN");
    const admin = ((await call("users", "GET")).json.users as { id: string; email: string; role: string }[]).find((u) => u.role === "ADMIN")!;
    me.user = admin;
    expect((await call("users", "PATCH", { id: admin.id, action: "update", role: "USER" })).status).toBe(400);
    expect((await call("users", "PATCH", { id: admin.id, action: "update", status: "SUSPENDED" })).status).toBe(400);
    expect((await call("users", "DELETE", undefined, `?id=${admin.id}`)).status).toBe(400);
  });
});

describe("data panel per menu", () => {
  it("membatasi daftar soal dan memuat satu soal saat membuka editor", async () => {
    as("EDITOR");
    const first = JSON.parse((await call("store", "GET")).text);
    expect(first.result.rows).toHaveLength(25);
    const id = first.result.rows[24].id;
    const detail = JSON.parse((await call("store", "GET", undefined, "?id=" + encodeURIComponent(id))).text);
    expect(detail.result.rows).toHaveLength(1);
    expect(detail.result.siblings.next).toBe((await store()).questions[25].id);
    expect(detail.packages.every((p: { questionIds: string[] }) => p.questionIds.every(key => key === id))).toBe(true);
  });
  it("ringkasan editor dan menu privat tidak mengirim data operasional", async () => {
    const { panelData } = await import("@/lib/admin/panel");
    const data = await panelData("overview", false);
    expect(data.summary?.business).toBeNull();
    expect(JSON.stringify(data)).not.toMatch(/answers|userEmail|priceIdr|gateway|paymentData|passwordHash|questionIds/);
    for (const tab of ["users", "orders", "pricing", "promo", "analytics", "audit"] as const) {
      expect(await panelData(tab, false)).toEqual({});
    }
  });
});
