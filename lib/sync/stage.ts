import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { promises as fs } from "node:fs";
import path from "node:path";
import { localDir, readBuffer, storageMode, write } from "../storage";
import { blobHead } from "./blob";
import { fileKey } from "./manifest";

const digest = (buf: Buffer) => createHash("sha256").update(buf).digest("hex");

export async function stageRelease(release: string) {
  if (storageMode() === "local") {
    const root = path.join(localDir(), "releases");
    await fs.mkdir(root, { recursive: true });
    const dir = path.join(localDir(), fileKey(release, ""));
    await fs.mkdir(dir);
    await fs.writeFile(path.join(dir, ".bkn-release"), release, { flag: "wx" });
  }
  const receipts = new Map<string, string>();
  async function save(file: string, data: unknown) {
    const raw = file === "raw.json.gz";
    const key = raw ? `snapshot/${release}.json.gz` : fileKey(release, file);
    const body = raw ? gzipSync(JSON.stringify(data)) : Buffer.from(JSON.stringify(data));
    receipts.set(key, digest(body));
    await write(key, body, raw ? "application/gzip" : "application/json", { immutable: true });
  }

  // Baca ulang satu per satu setelah penulisan terakhir. Bandingkan byte hasil serialisasi,
  // tanpa membangun salinan kedua seluruh objek snapshot dan indeks MiniSearch di heap.
  async function verify() {
    for (const [key, expected] of receipts) {
      let buf: Buffer | null;
      if (storageMode() === "blob") {
        const { get } = await import("@vercel/blob");
        const res = await get(key, { access: "public", useCache: false });
        buf = res?.stream ? Buffer.from(await new Response(res.stream).arrayBuffer()) : null;
      } else {
        buf = await readBuffer(key);
      }
      if (!buf || digest(buf) !== expected) throw new Error(`Verifikasi berkas BKN gagal: ${key}`);
    }
  }
  return { save, verify };
}

export async function exists(file: string) {
  if (storageMode() === "blob") {
    return ((await blobHead(file))?.size ?? 0) > 0;
  }
  try { return (await fs.stat(path.join(localDir(), file))).size > 0; }
  catch (e) { if ((e as NodeJS.ErrnoException).code === "ENOENT") return false; throw e; }
}
