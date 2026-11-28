"use client";

import type { Engine } from "./search-engine";
import type { SearchIndexFile } from "./search-config";

let enginePromise: Promise<{ engine: Engine; lib: typeof import("./search-engine") }> | null = null;

/** Muat index pencarian (sekali per tab). MiniSearch & index baru diunduh saat dibutuhkan. */
export function loadEngine(version?: string | null) {
  if (!enginePromise) {
    enginePromise = (async () => {
      const [lib, res] = await Promise.all([
        import("./search-engine"),
        fetch(`/data/search.json${version ? `?v=${encodeURIComponent(version)}` : ""}`),
      ]);
      if (!res.ok) throw new Error(`Index pencarian gagal dimuat (HTTP ${res.status})`);
      const data = (await res.json()) as SearchIndexFile;
      return { engine: lib.createEngine(data), lib };
    })();
    enginePromise.catch(() => {
      enginePromise = null;
    });
  }
  return enginePromise;
}
