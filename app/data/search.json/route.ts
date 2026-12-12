import { getDataset } from "@/lib/data";
import { buildSearchIndex } from "@/lib/search-index";
import { readBuffer, writeJSON } from "@/lib/storage";

// Index pencarian untuk klien. URL memuat ?v=<hash> sehingga aman di-cache CDN lama.
export async function GET() {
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
      "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
