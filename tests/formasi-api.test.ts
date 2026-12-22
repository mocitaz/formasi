import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { GET as csv } from "@/app/api/formasi/csv/route";
import { GET as api } from "@/app/api/formasi/route";
import { normalizeFormasi } from "@/lib/normalize";
import type { Formasi } from "@/lib/types";
import { FIXTURE_RAW } from "./fixtures";

const data = vi.hoisted(() => ({ list: [] as Formasi[] }));
vi.mock("@/lib/data", () => ({
  getMeta: async () => null,
  getDataset: async () => ({ list: data.list, byId: new Map(data.list.map((f) => [f.id, f])), prodiBySlug: new Map(), instansiBySlug: new Map() }),
}));

const base = FIXTURE_RAW.map((r) => normalizeFormasi(r, { now: "2026-11-28T15:00:00.000Z" }));
let ip = 0;
beforeAll(() => vi.stubEnv("REDIS_URL", ""));
afterAll(() => vi.unstubAllEnvs());
beforeEach(() => {
  ip += 1;
  data.list = Array.from({ length: 1101 }, (_, i) => ({ ...base[i % base.length], id: `f-${i}` }));
});
const req = (path: string, addr = `10.0.0.${ip}`) => new NextRequest(`http://x${path}`, { headers: { "x-real-ip": addr } });

it("JSON dibatasi 250 baris dan seluruh data tetap bisa diambil lewat offset", async () => {
  const ids: string[] = [];
  for (let offset = 0; ; offset += 250) {
    const json = await (await api(req(`/api/formasi?limit=5000&offset=${offset}`))).json();
    expect(json.limit).toBe(250);
    expect(json.total).toBe(1101);
    ids.push(...json.data.map((f: Formasi) => f.id));
    if (json.data.length < 250) break;
  }
  expect(ids).toEqual(data.list.map((f) => f.id));
});

it("JSON dan CSV menolak IP yang melewati batas tanpa memengaruhi IP lain", async () => {
  for (const [handler, path, max] of [[api, "/api/formasi?limit=1", 300], [csv, "/api/formasi/csv?ids=f-1", 10]] as const) {
    for (let i = 0; i < max; i++) {
      const ok = await handler(req(path));
      expect(ok.status).toBe(200);
      await ok.body?.cancel();
    }
    const blocked = await handler(req(path));
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("cache-control")).toBe("no-store");
    expect(Number(blocked.headers.get("retry-after"))).toBeGreaterThan(0);
    expect((await handler(req(path, `10.1.0.${ip}`))).status).toBe(200);
  }
});

it("CSV dikirim bertahap dan isinya lengkap", async () => {
  const res = await csv(req("/api/formasi/csv"));
  const chunks: Uint8Array[] = [];
  for await (const c of res.body as unknown as AsyncIterable<Uint8Array>) chunks.push(c);
  expect(chunks.length).toBeGreaterThan(4);
  const bytes = Buffer.concat(chunks);
  expect([...bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  const lines = bytes.toString("utf8").slice(1).split("\r\n");
  expect(lines[0].startsWith("id,instansi,")).toBe(true);
  expect(lines.slice(1).map((l) => l.split(",")[0])).toEqual(data.list.map((f) => f.id));
});

it("CSV kosong tetap berupa berkas berisi judul kolom", async () => {
  data.list = [];
  const text = await (await csv(req("/api/formasi/csv"))).text();
  expect(text.split("\r\n")).toHaveLength(1);
  expect(text).toContain("kode_jabatan");
});

it("CSV berhenti menyusun baris saat klien membatalkan unduhan", async () => {
  let read = 0;
  data.list = data.list.map((f) => Object.defineProperty({ ...f }, "id", { get: () => (read++, "x") }));
  const reader = (await csv(req("/api/formasi/csv"))).body!.getReader();
  await reader.read();
  await reader.read();
  await reader.cancel();
  await new Promise((r) => setTimeout(r, 30));
  expect(read).toBeLessThan(data.list.length * 2);
});
