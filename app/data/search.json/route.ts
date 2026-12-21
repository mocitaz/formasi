import { NextRequest } from "next/server";
import { getDataset, getMeta } from "@/lib/data";
import { buildSearchIndex } from "@/lib/search-index";
import { readBuffer, writeJSON } from "@/lib/storage";

// Index pencarian untuk klien. URL memuat ?v=<hash> sehingga aman di-cache CDN lama.
export async function GET(req: NextRequest) {
  const meta = await getMeta();
  const etag = meta?.hash ? `"search-${meta.hash}"` : null;
  if (etag && req.headers.get("if-none-match") === etag) {
    return new Response(null, {
      status: 304,
      headers: {
        ETag: etag,
        "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
        Vary: "Accept-Encoding",
      },
    });
  }

  let buf = await readBuffer("index/search.json");

  // Auto-build on-demand jika file index belum ada (mis. lokal/fresh clone tanpa sync ulang)
  if (!buf) {
    const ds = await getDataset();
    if (ds.list.length > 0) {
      const idx = buildSearchIndex(ds.list, ds.hash ?? "local", new Date().toISOString());
      await writeJSON("index/search.json", idx).catch(() => {
        /* abaikan bila read-only filesystem */
      });
      buf = Buffer.from(JSON.stringify(idx), "utf8");
    }
  }

  if (!buf) return Response.json({ error: "Index belum tersedia" }, { status: 503 });
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      Vary: "Accept-Encoding",
      ...(etag ? { ETag: etag } : {}),
    },
  });
}
