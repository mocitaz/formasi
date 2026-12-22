"use client";

import type { Engine } from "./search-engine";
import type { SearchIndexFile } from "./search-config";

/** Naikkan bila bentuk FormasiLite berubah agar cache CDN/browser index lama tidak terpakai. */
const INDEX_SCHEMA = 2;

let engineVersion: string | null = null;
let enginePromise: Promise<{ engine: Engine; lib: typeof import("./search-engine") }> | null = null;

/** Muat index pencarian (sekali per tab). MiniSearch & index baru diunduh saat dibutuhkan. */
export function loadEngine(version?: string | null) {
  const key = version || null;
  if (!enginePromise || engineVersion !== key) {
    engineVersion = key;
    enginePromise = (async () => {
      const [lib, res] = await Promise.all([
        import("./search-engine"),
        fetch(`/data/search.json?s=${INDEX_SCHEMA}${version ? `&v=${encodeURIComponent(version)}` : ""}`),
      ]);
      if (res.status === 410) throw new Error("Versi data sudah kedaluwarsa. Muat ulang halaman untuk mengambil data terbaru.");
      if (!res.ok) throw new Error(`Index pencarian gagal dimuat (HTTP ${res.status})`);
      const data = (await res.json()) as SearchIndexFile;
      return { engine: lib.createEngine(data), lib };
    })();
    const pending = enginePromise;
    pending.catch(() => {
      if (enginePromise === pending) enginePromise = null;
    });
  }
  return enginePromise;
}
