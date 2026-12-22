import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET } from "@/app/data/search.json/route";
import { getDataset, getChanges, dataVersion, getMeta } from "@/lib/data";
import { loadEngine } from "@/lib/search-client";
import { runSync } from "@/lib/sync/run";
import { acquireSyncLock } from "@/lib/sync/lock";
import { fileKey, readManifest, pruneLocal } from "@/lib/sync/manifest";
import { localDir, readJSON, writeJSON } from "@/lib/storage";
import { createFixtureSearchIndex, FIXTURE_RAW } from "./fixtures";

let root: string;
let rows = FIXTURE_RAW.slice(0, 4);
const sync = (force = false) => runSync({ force, skipRevalidate: true });
const search = (v: string, etag = "") => GET(new NextRequest("https://contoh.id/data/search.json?v=" + v, {
  headers: { "if-none-match": etag },
}));
beforeEach(async () => {
  root = await fs.mkdtemp(path.join(tmpdir(), "sync-bkn-"));
  vi.spyOn(process, "cwd").mockReturnValue(root);
  vi.stubEnv("BLOB_READ_WRITE_TOKEN", "");
  vi.stubEnv("SOURCE_URL", "https://contoh.id/uji");
  vi.stubEnv("EVENT_FILTER", "");
  vi.stubEnv("ALERT_WEBHOOK_URL", "");
  rows = FIXTURE_RAW.slice(0, 4);
  vi.stubGlobal("fetch", async (url: string) => url === process.env.SOURCE_URL ?
    Response.json({ error: false, data: rows }) : new Response(null, { status: 404 }));
});
afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  await fs.rm(root, { recursive: true, force: true });
});

it("menerbitkan snapshot lengkap, mempertahankan versi tab lama dan membedakan force dengan hash sama", async () => {
  const first = await sync();
  expect(first.error).toBeNull();
  const id = first.meta.release!;
  const ds = await getDataset();
  const initial = await search(id);
  expect((await initial.json()).v).toBe(first.meta.hash);
  const etag = initial.headers.get("etag")!;
  expect((await search(id, etag)).status).toBe(304);
  expect((await sync()).changed).toBe(false);
  expect(await getDataset()).toBe(ds);
  const second = await sync(true);
  expect(second.meta.hash).toBe(first.meta.hash);
  expect(second.meta.release).not.toBe(id);
  expect((await search(second.meta.release!, etag)).status).toBe(200);
  expect(await getDataset()).not.toBe(ds);
  rows = rows.map(r => ({ ...r, jumlah: r.jumlah + 2 }));
  const latest = await sync();
  expect(latest.diff?.kuota).toBe(rows.length);
  expect(await getChanges()).toHaveLength(rows.length);
  expect((await (await search(id)).json()).v).toBe(first.meta.hash);
  expect((await (await search(latest.meta.release!)).json()).v).toBe(latest.meta.hash);
  expect((await search(randomUUID())).status).toBe(410);
  expect((await getDataset(first.meta)).hash).toBe(first.meta.hash);
  expect((await readManifest()).state.log).toHaveLength(4);
});

it.each(["agg/lokasi.json", "manifest.json", "korup"])("menahan publikasi saat terjadi kegagalan %s", async failure => {
  const first = await sync();
  expect(first.ok).toBe(true);
  const before = await readJSON("manifest.json");
  const rename = fs.rename;
  const spy = vi.spyOn(fs, "rename").mockImplementation(async (a, b) => {
    if (String(b).endsWith("/" + failure)) throw new Error("uji gagal tulis");
    await rename(a, b);
    if (failure === "korup" && String(b).endsWith("/qa.json")) await fs.writeFile(b, "{}");
  });
  const failed = await sync(true);
  expect(failed.ok).toBe(false);
  expect(failed.error).toMatch(/gagal/);
  spy.mockRestore();
  expect(await readJSON("manifest.json")).toEqual(before);
  expect((await getDataset()).hash).toBe(first.meta.hash);
  expect((await sync(true)).ok).toBe(true);
});

it("tetap membaca format lama dan menjaga riwayat saat beralih ke manifest", async () => {
  const first = await sync();
  const legacy = { ...first.meta, release: undefined };
  await writeJSON("meta.json", legacy);
  const snapshot = await readJSON(fileKey(first.meta.release, "snapshot/latest.json"));
  await writeJSON("snapshot/latest.json", snapshot);
  await writeJSON("sync-log.json", (await readManifest()).state.log);
  await fs.unlink(path.join(localDir(), "manifest.json"));
  expect((await getDataset()).list.length).toBe(rows.length);
  expect((await sync()).ok).toBe(true);
  expect((await readManifest()).state.log).toHaveLength(2);
  expect(await readJSON("snapshot/latest.json")).toEqual(snapshot);
  expect((await search(dataVersion(legacy)!)).status).toBe(200);
  expect(await readJSON("index/search.json")).toBeNull();
});

it("menolak proses kedua, memulihkan lock proses mati dan mempertahankan data jika sumber menyusut", async () => {
  const lock = await acquireSyncLock();
  expect((await sync()).error).toMatch(/masih berjalan/);
  await lock();
  const dir = path.join(localDir(), "bkn-sync.lock");
  await fs.mkdir(dir);
  await fs.writeFile(path.join(dir, "2147483647-" + randomUUID()), "");
  const first = await sync();
  expect(first.ok).toBe(true);
  rows = rows.slice(0, 1);
  expect((await sync()).ok).toBe(false);
  expect(await getMeta()).toMatchObject({ release: first.meta.release, status: "stale", failStreak: 1 });
});

it("membersihkan hanya folder versi tak terpakai yang melewati masa tenggang", async () => {
  const first = await sync();
  const next = await sync(true);
  const orphan = randomUUID();
  const unrelated = randomUUID();
  const tmp = path.join(localDir(), "manifest.json." + randomUUID() + ".tmp");
  await fs.writeFile(tmp, "terputus");
  for (const id of [first.meta.release!, next.meta.release!, orphan, unrelated, "manual"]) {
    const dir = path.join(localDir(), "releases", id);
    await fs.mkdir(dir, { recursive: true });
    if (id === orphan) await fs.writeFile(path.join(dir, ".bkn-release"), id);
    await fs.utimes(dir, 1, 1);
  }
  await pruneLocal((await readManifest()).state);
  const dirs = await fs.readdir(path.join(localDir(), "releases"));
  await expect(fs.stat(tmp)).rejects.toMatchObject({ code: "ENOENT" });
  expect(dirs).toContain(unrelated);
  expect(dirs).not.toContain(orphan);
  expect(dirs).toEqual(expect.arrayContaining([first.meta.release, next.meta.release, "manual"]));
});

it("memo mesin per versi tahan respons lama yang gagal dan bisa dicoba ulang", async () => {
  let fail!: () => void;
  const request = vi.fn().mockImplementationOnce(() => new Promise<Response>(resolve => {
    fail = () => resolve(new Response(null, { status: 410 }));
  })).mockImplementation(async () => Response.json(createFixtureSearchIndex()));
  vi.stubGlobal("fetch", request);
  const old = loadEngine("lama");
  const current = loadEngine("baru");
  expect(loadEngine("baru")).toBe(current);
  await current;
  fail();
  await expect(old).rejects.toThrow(/kedaluwarsa/);
  expect(loadEngine("baru")).toBe(current);
  request.mockResolvedValueOnce(new Response(null, { status: 503 }));
  await expect(loadEngine("ulang")).rejects.toThrow(/503/);
  await loadEngine("ulang");
  expect(request).toHaveBeenCalledTimes(4);
});
