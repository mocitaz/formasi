import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { campaignMessage, campaignOpen, currentCampaign, sendCampaignBatch, sendCampaignSample, campaignStatus, unsubscribe } from "@/lib/email/campaign";
import { readRuntimeStore, writeRuntimeStore } from "@/lib/tryout/runtime";

// Harus sebelum impor di atas: lokasi file data dihitung saat modulnya dimuat, jadi kalau terlambat data lokal ikut tertimpa
await vi.hoisted(async () => {
  const [{ mkdtempSync, symlinkSync }, os, path] = await Promise.all([import("node:fs"), import("node:os"), import("node:path")]);
  const root = process.cwd();
  const tmp = mkdtempSync(path.join(os.tmpdir(), "formasi-"));
  for (const dir of ["data", "scripts", "public"]) symlinkSync(path.join(root, dir), path.join(tmp, dir));
  vi.spyOn(process, "cwd").mockReturnValue(tmp);
});
const me = vi.hoisted(() => ({ user: { id: "usr-admin", email: "admin-uji@contoh.id", name: "Admin", role: "ADMIN" } }));
vi.mock("@/lib/auth/session", async (original) => ({ ...(await original<object>()), getCurrentUser: async () => me.user, getSessionAgeMs: async () => null }));

const H1 = "h1-pendaftaran-2026";
const wib = (s: string) => Date.parse(`${s}+07:00`);
const people = (n: number) => Array.from({ length: n }, (_, i) => ({
  id: `u${i}`, email: `P${i}@contoh.id`, name: `Peserta ${i}`, targetInstansiNama: null, role: "USER" as const, status: "ACTIVE" as const,
  jalurKebutuhan: "UMUM" as const, activeTier: i === 0 ? ("PRO" as never) : ("FREE" as const), attemptsCount: 0, createdAt: new Date().toISOString(),
}));

const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
const mails = () => fetchMock.mock.calls.filter(([url]) => url.endsWith("/smtp/email")).map(([, init]) => JSON.parse(String(init.body)));
let credits: number | null = null;
let reply: (n: number) => Response = () => new Response("{}");

afterEach(() => vi.unstubAllGlobals());

function brevo() {
  credits = null;
  reply = () => new Response("{}");
  vi.stubEnv("BREVO_API_KEY", "uji");
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
  fetchMock.mockReset().mockImplementation(async (url) => url.endsWith("/account")
    ? credits === null ? new Response("", { status: 500 }) : Response.json({ plan: [{ type: "sms", credits: 9 }, { type: "free", credits }] })
    : reply(mails().length));
}

describe("isi email H-1", () => {
  it("menyebut besok di H-1 dan hari ini di hari terakhir", () => {
    const h1 = campaignMessage(H1, "Nadia Putri", "https://x/b?t=1", wib("2026-12-26T23:59:58"));
    expect(h1.subject).toMatch(/^Besok terakhir/);
    expect(h1.text).toContain("Halo Nadia,");
    expect(h1.text).toContain("ditutup besok, Minggu, 27 Desember");
    const last = campaignMessage(H1, "Nadia", "https://x/b?t=1", wib("2026-12-27T00:00:00"));
    expect(last.subject).toMatch(/^Hari ini terakhir/);
    expect(last.text).toContain("ditutup hari ini, Minggu, 27 Desember");
    for (const body of [last.html, last.text]) expect(body).toContain("https://x/b?t=1");
  });
  it("nama tidak bisa menyisipkan HTML", () => {
    expect(campaignMessage(H1, "<img/onerror=x>", "#").html).not.toContain("<img/onerror");
  });
  it("hanya terbuka dari H-1 sampai pendaftaran ditutup", () => {
    const at = (s: string) => campaignOpen(H1, wib(s));
    expect([at("2026-12-25T23:59:59"), at("2026-12-26T00:00:00"), at("2026-12-27T23:59:59"), at("2026-12-28T00:00:01")]).toEqual([false, true, true, false]);
    expect(currentCampaign(wib("2026-12-26T20:00:00"))).toBe(H1);
    expect(currentCampaign(wib("2026-12-28T08:00:00"))).toBe("pasca-pendaftaran-2026");
    expect(currentCampaign(wib("2027-01-05T00:00:00"))).toBe("lolos-administrasi-2027");
  });
  it("email pasca-pendaftaran berhenti sebelum hasil administrasi diumumkan", () => {
    const id = "pasca-pendaftaran-2026";
    const at = (s: string) => campaignOpen(id, wib(s));
    expect([at("2026-12-27T23:59:59"), at("2026-12-28T00:00:00"), at("2027-01-04T23:59:00"), at("2027-01-05T00:00:00")]).toEqual([false, true, true, false]);
    expect(campaignMessage(id, "Nadia", "#").text).toContain("SKD mulai 2 Februari");
  });
});

describe("pengiriman", () => {
  let all = 0;
  beforeEach(async () => {
    vi.stubEnv("DATABASE_URL", "");
    brevo();
    await writeRuntimeStore({ ...(await readRuntimeStore()), users: people(5), emailLog: [], emailOptOuts: [], campaignClaims: [] });
    // Akun demo ikut terhitung
    all = (await campaignStatus(H1)).waiting;
  });

  it("tiap email diterima sekali per orang, dan email lain tetap bisa dikirim", async () => {
    expect(await sendCampaignBatch(H1)).toEqual({ sent: all, failed: 0, unsure: 0, stopped: null });
    expect(await sendCampaignBatch(H1)).toMatchObject({ sent: 0 });
    expect(new Set(mails().map((m) => m.to[0].email)).size).toBe(all);
    expect(await campaignStatus(H1)).toMatchObject({ sent: all, waiting: 0 });
    expect(await campaignStatus("lolos-administrasi-2027")).toMatchObject({ sent: 0, waiting: all });
  });

  it("tujuan membatasi penerima", async () => {
    const [paid, free] = [await campaignStatus(H1, "PAID"), await campaignStatus(H1, "FREE")];
    expect(paid.waiting + free.waiting).toBe(all);
    await sendCampaignBatch(H1, "PAID");
    const to = mails().map((m) => m.to[0].email);
    expect(to).toHaveLength(paid.waiting);
    expect(to).toContain("p0@contoh.id");
    expect(to).not.toContain("p1@contoh.id");
  });

  it("menyisakan jatah untuk OTP", async () => {
    credits = 52;
    expect(await campaignStatus(H1)).toMatchObject({ credits: 52, next: 2 });
    expect(await sendCampaignBatch(H1)).toMatchObject({ sent: 2 });
    credits = 50;
    expect(await sendCampaignBatch(H1)).toMatchObject({ sent: 0 });
  });

  it("paling banyak 250 per pengiriman, juga saat sisa jatah tidak terbaca", async () => {
    await writeRuntimeStore({ ...(await readRuntimeStore()), users: people(260) });
    expect((await campaignStatus(H1)).next).toBe(250);
    credits = 300;
    expect((await campaignStatus(H1)).next).toBe(250);
  });

  it("berhenti saat kuota habis, dan sisanya bisa dikirim lagi", async () => {
    reply = (n) => new Response("{}", { status: n > 2 ? 402 : 201 });
    expect(await sendCampaignBatch(H1)).toEqual({ sent: 2, failed: 1, unsure: 0, stopped: "Kuota Brevo habis." });
    reply = () => new Response("{}");
    expect(await sendCampaignBatch(H1)).toMatchObject({ sent: all - 2 });
  });

  it("tidak mengirim ulang bila hasilnya tidak pasti", async () => {
    reply = (n) => { if (n === 1) throw new Error("timeout"); return new Response("{}"); };
    expect(await sendCampaignBatch(H1)).toEqual({ sent: all - 1, failed: 0, unsure: 1, stopped: null });
    expect(await sendCampaignBatch(H1)).toMatchObject({ sent: 0 });
  });

  it("contoh tidak dihitung, dan tautan berhentinya berlaku", async () => {
    expect((await sendCampaignSample(H1, "P1@contoh.id")).ok).toBe(true);
    const [mail] = mails();
    expect(mail.subject).toMatch(/^\[TEST\]/);
    expect(await campaignStatus(H1)).toMatchObject({ sent: 0, waiting: all });
    expect(await unsubscribe(/berhenti-email\?t=([\w-]+)/.exec(mail.textContent)![1])).toBe(true);
    expect(await campaignStatus(H1)).toMatchObject({ optedOut: 1, waiting: all - 1 });
  });

  it("rute menolak tanpa konfirmasi dan pilihan yang tidak dikenal", async () => {
    const { POST } = await import("@/app/api/admin/email/campaign/route");
    const post = async (body: object) => (await (POST as unknown as (r: Request) => Promise<Response>)(new Request("http://x/api", { method: "POST", body: JSON.stringify(body) }))).status;
    expect(await post({ campaign: H1, segment: "ALL" })).toBe(400);
    expect(await post({ campaign: "lain", segment: "ALL", reason: "uji coba", password: "x" })).toBe(400);
    expect(await post({ campaign: H1, segment: "ALL", sampleTo: "bukan-email" })).toBe(400);
    expect(mails()).toHaveLength(0);
  });
});

const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("PostgreSQL", () => {
  it("dua pengiriman bersamaan tidak menghasilkan email ganda", async () => {
    vi.stubEnv("DATABASE_URL", url!);
    brevo();
    const { getDb, schema } = await import("@/lib/db");
    const tag = `blast-${Math.random().toString(36).slice(2)}`;
    const mail = Array.from({ length: 6 }, (_, i) => `${tag}-${i}@contoh.id`);
    await getDb().insert(schema.users).values(mail.map((email) => ({ email, name: "Uji" })));
    for (let i = 0; i < 20; i++) {
      const [a, b] = await Promise.all([sendCampaignBatch(H1), sendCampaignBatch(H1)]);
      if (!a.sent && !b.sent) break;
    }
    const to = mails().map((m) => m.to[0].email as string);
    expect(to.filter((e) => e.startsWith(tag)).sort()).toEqual(mail);
    expect(new Set(to).size).toBe(to.length);
    // Database uji bisa menyimpan ribuan peserta dari tes lain
  }, 30_000);
});
