import { NextResponse } from "next/server";
import { getDataset } from "@/lib/data";
import { parseQuery, scoreProdi } from "@/lib/search-engine";
import { JENJANG_ORDER, type Jenjang } from "@/lib/types";

export const runtime = "nodejs";

const VALID_JENJANG = new Set<string>(JENJANG_ORDER.filter((j) => j !== "LAINNYA"));

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawJenjang = (searchParams.get("jenjang") ?? "").trim().toUpperCase();
  const q = (searchParams.get("q") ?? "").trim().slice(0, 120);
  const limitParam = Number(searchParams.get("limit") ?? 60);
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(1, Math.floor(limitParam)), 100) : 60;

  const jenjang: Jenjang | null = VALID_JENJANG.has(rawJenjang) ? (rawJenjang as Jenjang) : null;

  const ds = await getDataset();
  let list = ds.prodi.filter((p) => p.jenjang !== "LAINNYA");

  if (jenjang) {
    list = list.filter((p) => p.jenjang === jenjang);
  }

  if (q) {
    // Jenjang dari pilihan form menang atas jenjang yang ikut diketik ("s1 informatika" saat memilih S-1)
    const parsed = parseQuery(q);
    if (jenjang) parsed.jenjang = [jenjang];
    list = list
      .map((p) => ({ p, s: scoreProdi(parsed, p) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s || b.p.totalKuota - a.p.totalKuota || a.p.nama.localeCompare(b.p.nama, "id"))
      .map((x) => x.p);
  } else {
    list = [...list].sort((a, b) => b.totalKuota - a.totalKuota || a.nama.localeCompare(b.nama, "id"));
  }

  const items = list.slice(0, limit).map((p) => ({
    jenjang: p.jenjang,
    nama: p.nama,
    label: p.label,
    totalKuota: p.totalKuota,
  }));

  return NextResponse.json(
    { items, total: list.length },
    {
      headers: {
        "Cache-Control": "public, max-age=300, stale-while-revalidate=3600",
      },
    },
  );
}
