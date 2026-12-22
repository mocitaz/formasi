import { afterEach, expect, it, vi } from "vitest";
import { acquireSyncLock, BLOB_LEASE_MS } from "@/lib/sync/lock";
import { publish, readManifest, type Manifest } from "@/lib/sync/manifest";
import type { Meta } from "@/lib/types";

const blob = vi.hoisted(() => ({
  get: vi.fn(), head: vi.fn(), put: vi.fn(), del: vi.fn(), BlobNotFoundError: class extends Error {},
}));
vi.mock("@vercel/blob", () => blob);
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

it("lease Blob hanya dapat diganti setelah kedaluwarsa dan hanya dilepas oleh pemiliknya", async () => {
  vi.stubEnv("BLOB_READ_WRITE_TOKEN", "uji");
  blob.head.mockResolvedValueOnce({ etag: "aktif", uploadedAt: new Date() });
  await expect(acquireSyncLock()).rejects.toThrow(/masih berjalan/);
  expect(blob.put).not.toHaveBeenCalled();
  blob.head.mockResolvedValueOnce({ etag: "lama", uploadedAt: new Date(Date.now() - BLOB_LEASE_MS - 1) });
  blob.put.mockResolvedValueOnce({ etag: "baru" });
  const unlock = await acquireSyncLock();
  expect(blob.put).toHaveBeenCalledWith("bkn-sync.lock", expect.any(String), expect.objectContaining({
    ifMatch: "lama", allowOverwrite: true,
  }));
  await unlock();
  expect(blob.del).toHaveBeenCalledWith("bkn-sync.lock", { ifMatch: "baru" });
});

it("mencegah penimpaan manifest jika ETag berubah dan menolak respons CDN lama", async () => {
  vi.stubEnv("BLOB_READ_WRITE_TOKEN", "uji");
  const state: Manifest = { version: 1, meta: { version: 1, hash: null, status: "empty" } as Meta, log: [], history: [] };
  blob.head.mockResolvedValue({ etag: "satu", url: "https://contoh.id/manifest.json" });
  blob.get.mockResolvedValueOnce({ blob: { etag: '"satu"' }, stream: Response.json(state).body });
  const current = await readManifest();
  expect(current.state).toEqual(state);
  blob.put.mockRejectedValueOnce(new Error("precondition failed"));
  await expect(publish(state, current.etag)).rejects.toThrow(/precondition/);
  expect(blob.put).toHaveBeenCalledTimes(1);
  expect(blob.put).toHaveBeenCalledWith("manifest.json", expect.any(String), expect.objectContaining({
    ifMatch: "satu", allowOverwrite: true,
  }));
  blob.get.mockResolvedValueOnce({ blob: { etag: "lama" }, stream: Response.json(state).body });
  await expect(readManifest()).rejects.toThrow(/berubah/);
});
