import { NextRequest } from "next/server";
import { checkRateLimitAsync, clientIp } from "@/lib/cache/store";
import { firstResults } from "@/lib/search-server";

const NO_STORE = { "Cache-Control": "no-store" };

/** 20 hasil pertama /cari, dengan parameter yang sama seperti alamat halamannya. */
export async function GET(req: NextRequest) {
  const rl = await checkRateLimitAsync(`cari:${clientIp(req)}`, 300, 60);
  if (!rl.allowed) {
    return Response.json({ error: "Terlalu banyak permintaan. Coba lagi dalam satu menit." }, { status: 429, headers: { ...NO_STORE, "Retry-After": "60" } });
  }
  const data = await firstResults(req.nextUrl.searchParams);
  if (data === undefined) return Response.json({ error: "Versi data tidak tersedia" }, { status: 410, headers: NO_STORE });
  if (data === null) return Response.json({ error: "Index belum tersedia" }, { status: 503, headers: NO_STORE });
  return Response.json(data, { headers: { "Cache-Control": "public, max-age=300, s-maxage=3600" } });
}
