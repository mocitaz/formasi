import { mkdtempSync, symlinkSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { isAllowedAvatar } from "@/lib/avatar";
import { rupiahRingkas } from "@/lib/format";
import { summarizeAttempt } from "@/lib/tryout/attempt-summary";
import type { AttemptRecord } from "@/lib/tryout/runtime";
import { bankNotes } from "../scripts/bank-notes";
import { generatePackages, loadQuestions } from "../scripts/bank-catalog";

const root = process.cwd();
const me = vi.hoisted(() => ({ user: { id: "usr-admin", email: "admin-uji@contoh.id", name: "Admin", role: "ADMIN" } }));
vi.mock("@/lib/auth/session", async (original) => ({ ...(await original<object>()), getCurrentUser: async () => me.user, getSessionAgeMs: async () => null }));

const send = (handler: unknown, method: string, body?: unknown) =>
  (handler as (req: Request) => Promise<Response>)(new Request("http://x/api", { method, body: body === undefined ? undefined : JSON.stringify(body) }));
const people = (n: number) => Array.from({ length: n }, (_, i) => ({
  id: `u${i}`, email: `p${i}@contoh.id`, name: `Peserta ${i}`, targetInstansiNama: null, role: "USER" as const, status: "ACTIVE" as const,
  jalurKebutuhan: "UMUM" as const, activeTier: "FREE" as const, attemptsCount: 0, createdAt: new Date().toISOString(),
}));

beforeAll(() => {
  vi.stubEnv("DATABASE_URL", "");
  const tmp = mkdtempSync(path.join(os.tmpdir(), "formasi-"));
  for (const dir of ["data", "scripts", "public"]) symlinkSync(path.join(root, dir), path.join(tmp, dir));
  vi.spyOn(process, "cwd").mockReturnValue(tmp);
});

describe("gelombang email", () => {
  const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
  const to = () => fetchMock.mock.calls.map(([, init]) => JSON.parse(String(init.body)).to[0].email as string);
  let all = 0;
  const load = async () => import("@/lib/email/campaign");

  beforeEach(async () => {
    vi.stubEnv("BREVO_API_KEY", "uji");
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockReset().mockImplementation(async () => new Response("{}"));
    const { readRuntimeStore, writeRuntimeStore } = await import("@/lib/tryout/runtime");
    const runtime = await readRuntimeStore();
    await writeRuntimeStore({ ...runtime, users: people(5), emailLog: [], emailOptOuts: [], campaignClaims: [] });
    // Akun demo ikut terhitung
    all = (await (await load()).campaignStatus()).waiting;
  });
  afterEach(() => vi.unstubAllGlobals());

  it("mengirim sekali per orang dan memakai batas waktu", async () => {
    const { sendCampaignBatch, campaignStatus } = await load();
    expect(await sendCampaignBatch()).toEqual({ sent: all, failed: 0, unsure: 0, stopped: null });
    expect(await sendCampaignBatch()).toMatchObject({ sent: 0 });
    expect(new Set(to()).size).toBe(all);
    expect(to()).toHaveLength(all);
    expect(fetchMock.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
    expect(await campaignStatus()).toMatchObject({ sent: all, waiting: 0, unsure: 0 });
  });

  it("berhenti saat kuota habis di tengah, dan sisanya bisa dikirim lagi", async () => {
    const { sendCampaignBatch } = await load();
    fetchMock.mockImplementation(async () => new Response("{}", { status: fetchMock.mock.calls.length > 2 ? 402 : 201 }));
    expect(await sendCampaignBatch()).toEqual({ sent: 2, failed: 1, unsure: 0, stopped: "Kuota Brevo habis." });
    fetchMock.mockImplementation(async () => new Response("{}"));
    expect(await sendCampaignBatch()).toMatchObject({ sent: all - 2 });
  });

  it("tidak mengirim ulang bila hasilnya tidak pasti", async () => {
    const { sendCampaignBatch, campaignStatus } = await load();
    fetchMock.mockImplementationOnce(async () => { throw new Error("timeout"); });
    expect(await sendCampaignBatch()).toEqual({ sent: all - 1, failed: 0, unsure: 1, stopped: null });
    expect(await campaignStatus()).toMatchObject({ sent: all - 1, unsure: 1, waiting: 0 });
    expect(await sendCampaignBatch()).toMatchObject({ sent: 0 });
  });
});

describe("avatar", () => {
  it("hanya menerima preset, unggahan, dan foto Google", () => {
    for (const ok of ["/avatars/preset-01.webp", "data:image/webp;base64,AAAA", "https://lh3.googleusercontent.com/a/x=s96-c"]) expect(isAllowedAvatar(ok), ok).toBe(true);
    for (const bad of ["https://contoh.id/a.png", "https://googleusercontent.com.contoh.id/a", "http://lh3.googleusercontent.com/a", "https://x@lh3.googleusercontent.com/a", "/avatars/preset-31.webp", "javascript:alert(1)"]) {
      expect(isAllowedAvatar(bad), bad).toBe(false);
    }
  });
  it("foto dari server lain ditolak saat menyimpan profil", async () => {
    const { PATCH } = await import("@/app/api/auth/me/route");
    expect((await send(PATCH, "PATCH", { avatarUrl: "https://contoh.id/lacak.png" })).status).toBe(400);
  });
});

it("unduhan pesanan tercatat di riwayat tindakan", async () => {
  const { GET } = await import("@/app/api/admin/orders/csv/route");
  expect((await send(GET, "GET")).status).toBe(200);
  const { readRuntimeStore } = await import("@/lib/tryout/runtime");
  expect((await readRuntimeStore()).auditLogs?.[0]).toMatchObject({ action: "EXPORT_ORDERS", actor: me.user.email });
});

it("kirim jawaban dibatasi, dan ruang ujian mencoba lagi pada 429", async () => {
  const { POST } = await import("@/app/api/tryout/submit/route");
  const codes = [];
  for (let i = 0; i < 31; i++) codes.push((await send(POST, "POST", {})).status);
  expect(codes.slice(0, 30)).toEqual(Array(30).fill(400));
  expect(codes[30]).toBe(429);
});

it("ringkasan hasil tidak membawa jawaban", () => {
  const a = { id: "x", answers: { q1: { selected: "A", score: 5, timeSpentSec: 1 }, q2: { selected: null, score: 0, timeSpentSec: 0 } } } as unknown as AttemptRecord;
  expect(summarizeAttempt(a)).toEqual({ id: "x", questionCount: 2, answeredCount: 1 });
});

it("menyingkat rupiah", () => {
  expect([500, 45_000, 999_600, 1_000_000, 12_345_678, 2_500_000_000].map(rupiahRingkas)).toEqual(["Rp500", "Rp45 rb", "Rp1 jt", "Rp1 jt", "Rp12,3 jt", "Rp2,5 M"]);
});

describe("catatan mutu bank", () => {
  it("bank sekarang bebas rumus rusak dan dasar hukum lama", async () => {
    const rules = bankNotes(await loadQuestions(), await generatePackages()).map((n) => n.rule);
    expect(rules).not.toContain("Garis miring ganda di rumus");
    expect(rules).not.toContain("Dasar hukum yang sudah diganti");
  });
  it("mengenali kembar, label berbeda, rumus rusak, dan dasar hukum lama", async () => {
    const q = (await loadQuestions()).find((x) => x.category === "TWK" && !x.imageUrl)!;
    const notes = bankNotes([
      q, { ...q, id: "latar", stem: `${q.stem} di instansi lain` }, { ...q, id: "label", difficulty: q.difficulty === "HOTS" ? "EASY" : "HOTS" },
      { ...q, id: "rumus", stem: "Hitung $2 \\\\times 3$" }, { ...q, id: "hukum", reference: "UU Nomor 8 Tahun 1981" },
    ], []);
    expect(notes.map((n) => n.rule).sort()).toEqual(["Dasar hukum yang sudah diganti", "Garis miring ganda di rumus", "Kembar yang hanya berganti latar", "Soal sama, label kesulitan berbeda"]);
  });
});

const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("gelombang dua PostgreSQL", () => {
  beforeAll(() => vi.stubEnv("DATABASE_URL", url!));
  const tag = `g2-${Math.random().toString(36).slice(2)}`;

  it("dua pengiriman bersamaan tidak menghasilkan email ganda", async () => {
    const { getDb, schema } = await import("@/lib/db");
    const { sendCampaignBatch } = await import("@/lib/email/campaign");
    const mail = Array.from({ length: 6 }, (_, i) => `${tag}-${i}@contoh.id`);
    await getDb().insert(schema.users).values(mail.map((email) => ({ email, name: "Uji" })));
    const sentTo: string[] = [];
    vi.stubEnv("BREVO_API_KEY", "uji");
    vi.stubGlobal("fetch", async (_: string, init: RequestInit) => {
      sentTo.push(JSON.parse(String(init.body)).to[0].email);
      await new Promise((r) => setTimeout(r, 5));
      return new Response("{}");
    });
    // Peserta sisa tes lain bisa memenuhi satu gelombang, jadi diulang sampai habis
    for (let i = 0; i < 20; i++) {
      const [a, b] = await Promise.all([sendCampaignBatch(), sendCampaignBatch()]);
      if (!a.sent && !b.sent) break;
    }
    vi.unstubAllGlobals();
    expect(sentTo.filter((e) => e.startsWith(tag)).sort()).toEqual(mail);
    expect(new Set(sentTo).size).toBe(sentTo.length);
  });

  it("ringkasan aktivitas dihitung di database, dengan satu foto per orang", async () => {
    const { getDb, schema } = await import("@/lib/db");
    const { parseActivityFilter, queryActivity } = await import("@/lib/activity");
    const today = async (q = "") => queryActivity(parseActivityFilter(new URLSearchParams(q)));
    const before = (await today()).today;
    const email = `${tag}-foto@contoh.id`;
    await getDb().insert(schema.users).values({ email, name: "Foto", avatarUrl: "/avatars/preset-01.webp" });
    const row = (n: number, extra: object) => ({ id: `${tag}-${n}`, kind: "page", at: new Date(), path: `/${tag}`, detail: tag, ...extra });
    await getDb().insert(schema.appActivity).values([
      row(1, { kind: "exam_start", email }), row(2, { kind: "exam_submit", email }), row(3, { guest: tag }), row(4, { guest: tag, email }),
    ]);
    const { today: after } = await today();
    expect([after.users - before.users, after.guests - before.guests, after.started - before.started, after.finished - before.finished]).toEqual([1, 1, 1, 1]);
    const sum = (h: number[]) => h.reduce((a, b) => a + b, 0);
    expect(sum(after.hourly) - sum(before.hourly)).toBe(4);
    const mine = await today(`q=${tag}`);
    expect(mine.total).toBe(2);
    expect(mine.avatars).toEqual({ [email]: "/avatars/preset-01.webp" });
  });
});
