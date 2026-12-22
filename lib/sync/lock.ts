import { blobHead } from "./blob";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { localDir, storageMode } from "../storage";

export const BLOB_LEASE_MS = 30 * 60_000;
const BUSY = "Sinkronisasi BKN lain masih berjalan";
const code = (e: unknown) => (e as NodeJS.ErrnoException).code;

// Rename direktori berisi nama pemilik bersifat eksklusif. Pemulihan hanya menghapus
// tanda pemilik spesifik yang prosesnya sudah mati, tidak pernah lock pengganti.
async function localLock() {
  const dir = path.join(localDir(), "bkn-sync.lock");
  const owner = process.pid + "-" + randomUUID();
  const tmp = dir + "." + owner;
  await fs.mkdir(tmp, { recursive: true });
  await fs.writeFile(path.join(tmp, owner), "");
  const release = async (root: string) => {
    await fs.unlink(path.join(root, owner));
    await fs.rmdir(root);
  };
  try {
    try {
      await fs.rename(tmp, dir);
    } catch (error) {
      if (!["ENOTEMPTY", "EEXIST"].includes(code(error) ?? "")) throw error;
      const [file] = await fs.readdir(dir);
      const match = file?.match(/^(\d+)-[a-f0-9-]{36}$/);
      if (!match) throw new Error(BUSY);
      try {
        process.kill(Number(match[1]), 0);
        throw new Error(BUSY);
      } catch (e) {
        if (code(e) !== "ESRCH") throw e;
      }
      await fs.unlink(path.join(dir, file));
      await fs.rename(tmp, dir);
    }
  } catch (e) {
    await release(tmp);
    throw e;
  }
  return () => release(dir);
}

export async function acquireSyncLock() {
  if (storageMode() === "local") return localLock();
  const { put, del } = await import("@vercel/blob");
  const key = "bkn-sync.lock";
  const lock = await blobHead(key);
  if (lock && Date.now() - lock.uploadedAt.getTime() < BLOB_LEASE_MS) throw new Error(BUSY);
  const result = await put(key, randomUUID(), {
    access: "public", addRandomSuffix: false, allowOverwrite: !!lock, ifMatch: lock?.etag,
  });
  return () => del(key, { ifMatch: result.etag });
}
