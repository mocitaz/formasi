import { promises as fs } from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";

/**
 * Penyimpanan file olahan. Vercel Blob bila BLOB_READ_WRITE_TOKEN tersedia,
 * selain itu folder lokal `.data/` (untuk pengembangan & uji).
 */

export const localDir = () => path.join(process.cwd(), ".data");

export function storageMode(): "blob" | "local" {
  return process.env.BLOB_READ_WRITE_TOKEN?.trim() ? "blob" : "local";
}

/** Base URL publik Blob: env BLOB_BASE_URL, atau diturunkan dari token (vercel_blob_rw_<storeId>_<secret>). */
export function blobBaseUrl(): string | null {
  const explicit = process.env.BLOB_BASE_URL?.trim().replace(/\/+$/, "");
  if (explicit) return explicit;
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  const m = token?.match(/^vercel_blob_rw_([a-z0-9]+)_/i);
  return m ? `https://${m[1].toLowerCase()}.public.blob.vercel-storage.com` : null;
}

export async function readBuffer(pathname: string): Promise<Buffer | null> {
  if (storageMode() === "local") {
    try {
      return await fs.readFile(path.join(localDir(), pathname));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
      return null;
    }
  }
  const base = blobBaseUrl();
  if (!base) throw new Error("BLOB_BASE_URL tidak dapat ditentukan");
  // Tanpa opsi cache: di Next 15 fetch default tidak di-cache dan tidak memaksa render dinamis.
  // Query `t` melewati cache CDN Blob agar selalu dapat versi terbaru.
  const res = await fetch(`${base}/${pathname}?t=${Math.floor(Date.now() / 60000)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Gagal membaca ${pathname}: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

export async function readJSON<T>(pathname: string): Promise<T | null> {
  const buf = await readBuffer(pathname);
  if (!buf) return null;
  const text = pathname.endsWith(".gz") ? gunzipSync(buf).toString("utf8") : buf.toString("utf8");
  return JSON.parse(text) as T;
}

export async function write(
  pathname: string,
  body: string | Buffer,
  contentType: string,
  opts: { immutable?: boolean } = {},
): Promise<void> {
  if (storageMode() === "local") {
    const file = path.join(localDir(), pathname);
    await fs.mkdir(path.dirname(file), { recursive: true });
    const tmp = file + "." + crypto.randomUUID() + ".tmp";
    try {
      await fs.writeFile(tmp, body, { flag: "wx", flush: true });
      await fs.rename(tmp, file);
    } finally {
      await fs.unlink(tmp).catch(() => {});
    }
    return;
  }
  const { put } = await import("@vercel/blob");
  await put(pathname, body, {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: !opts.immutable,
    contentType,
    cacheControlMaxAge: opts.immutable ? 60 * 60 * 24 * 30 : 60,
  });
}

export async function writeJSON(pathname: string, data: unknown): Promise<void> {
  await write(pathname, JSON.stringify(data), "application/json; charset=utf-8");
}
