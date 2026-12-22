import { blobHead } from "./blob";
import { promises as fs } from "node:fs";
import path from "node:path";
import { localDir, readBuffer, readJSON, storageMode, writeJSON } from "../storage";
import type { Meta, SyncLogEntry } from "../types";

const KEY = "manifest.json";
export const RETENTION_MS = 2 * 3600_000;
const RELEASE = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
export type Manifest = {
  version: 1;
  meta: Meta | null;
  log: SyncLogEntry[];
  history: { release: string; retiredAt: number }[];
};

export function fileKey(release: string | undefined, file: string) {
  if (release === undefined) return file;
  if (!RELEASE.test(release)) throw new Error("ID versi BKN tidak valid");
  return `releases/${release}/${file}`;
}

export async function readManifest(): Promise<{ state: Manifest; etag?: string }> {
  let state: Manifest | null;
  let etag: string | undefined;
  if (storageMode() === "blob") {
    const { get } = await import("@vercel/blob");
    const info = await blobHead(KEY);
    state = null;
    if (info) {
      const res = await get(info.url + "?v=" + encodeURIComponent(info.etag), { access: "public" });
      if (!res?.stream || res.blob.etag.replace(/^"|"$/g, "") !== info.etag.replace(/^"|"$/g, "")) {
        await res?.stream?.cancel();
        throw new Error("Manifest BKN berubah saat dibaca");
      }
      state = await new Response(res.stream).json();
      etag = info.etag;
    }
  } else {
    const raw = await readBuffer(KEY);
    state = raw ? JSON.parse(raw.toString("utf8")) : null;
    if (raw && !state) throw new Error("Manifest BKN kosong");
  }
  if (etag && !state) throw new Error("Manifest BKN kosong");
  if (state === null) {
    const meta = await readJSON<Meta>("meta.json");
    const log = await readJSON<SyncLogEntry[]>("sync-log.json") ?? [];
    return { state: { version: 1, meta, log, history: [] } };
  }
  if (state.version !== 1 || !state.meta || !Array.isArray(state.log) || !Array.isArray(state.history)) {
    throw new Error("Manifest BKN tidak valid");
  }
  if (state.history.some(h => !RELEASE.test(h.release) || !Number.isFinite(h.retiredAt)) ||
      (state.meta.release !== undefined && (!state.meta.hash || !state.meta.syncedAt || !(state.meta.rows > 0)))) {
    throw new Error("Versi manifest BKN tidak valid");
  }
  fileKey(state.meta.release, "");
  return { state, etag };
}

export async function publish(state: Manifest, etag?: string) {
  if (storageMode() === "local") return writeJSON(KEY, state);
  const { put } = await import("@vercel/blob");
  // Jika lease kedaluwarsa dan pekerja lain sudah menerbitkan data, batalkan penimpaan.
  await put(KEY, JSON.stringify(state), {
    access: "public", addRandomSuffix: false, allowOverwrite: !!etag, ifMatch: etag,
    contentType: "application/json", cacheControlMaxAge: 60,
  });
}

// Hanya folder UUID yang dikelola sinkronisasi. Arsip gzip dan format lama tetap utuh.
export async function pruneLocal(state: Manifest) {
  if (storageMode() !== "local") return;
  // Di bawah lock penulis, berkas sementara manifest hanya mungkin tersisa dari proses mati.
  for (const name of await fs.readdir(localDir())) {
    if (name.startsWith(KEY + ".") && name.endsWith(".tmp") && RELEASE.test(name.slice(KEY.length + 1, -4))) {
      await fs.unlink(path.join(localDir(), name));
    }
  }
  const root = path.join(localDir(), "releases");
  const keep = new Set([state.meta?.release, ...state.history.map(h => h.release)]);
  for (const item of await fs.readdir(root, { withFileTypes: true })) {
    if (!item.isDirectory() || !RELEASE.test(item.name) || keep.has(item.name)) continue;
    const dir = path.join(root, item.name);
    if (Date.now() - (await fs.stat(dir)).mtimeMs <= RETENTION_MS) continue;
    const marker = await fs.readFile(path.join(dir, ".bkn-release"), "utf8").catch(() => null);
    if (marker === item.name) await fs.rm(dir, { recursive: true });
  }
}
