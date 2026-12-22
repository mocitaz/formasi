import { NextRequest } from "next/server";
import { dataVersion, getDataset, getManifest } from "@/lib/data";
import { buildSearchIndex } from "@/lib/search-index";
import { readBuffer, readJSON } from "@/lib/storage";
import { fileKey } from "@/lib/sync/manifest";
import type { Meta } from "@/lib/types";

export async function GET(req: NextRequest) {
  const { meta, history } = await getManifest();
  const version = req.nextUrl.searchParams.get("v");
  let release = meta?.release;
  let selected = meta;
  if (version && version !== dataVersion(meta)) {
    const previous = history.find(h => h.release === version);
    if (previous) {
      release = previous.release;
    } else {
      // Tab yang dibuka sebelum migrasi masih boleh memakai indeks lama yang cocok.
      selected = /^[a-f0-9]{12}-[a-z0-9]+$/.test(version) ? await readJSON<Meta>("meta.json") : null;
      if (version !== dataVersion(selected)) {
        return Response.json({ error: "Versi indeks tidak tersedia" }, { status: 410, headers: { "Cache-Control": "no-store" } });
      }
      release = undefined;
    }
  }
  const key = version || dataVersion(meta);
  const etag = key ? `"search-2-${key}"` : null;
  const headers = {
    "Cache-Control": version ? "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800" : "public, no-cache",
    Vary: "Accept-Encoding",
    ...(etag ? { ETag: etag } : {}),
  };
  if (etag && req.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers });

  let buf = await readBuffer(fileKey(release, "index/search.json"));
  if (!buf && !release && selected?.hash) {
    const ds = await getDataset(selected);
    if (ds.list.length && ds.hash === selected.hash) {
      buf = Buffer.from(JSON.stringify(buildSearchIndex(ds.list, ds.hash, selected.syncedAt ?? new Date().toISOString())));
    }
  }
  if (!buf) return Response.json({ error: "Index belum tersedia" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  return new Response(new Uint8Array(buf), { headers: { ...headers, "Content-Type": "application/json; charset=utf-8" } });
}
