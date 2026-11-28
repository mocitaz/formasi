import { readBuffer } from "@/lib/storage";

// Index pencarian untuk klien. URL memuat ?v=<hash> sehingga aman di-cache CDN lama.
export async function GET() {
  const buf = await readBuffer("index/search.json");
  if (!buf) return Response.json({ error: "Index belum tersedia" }, { status: 503 });
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
