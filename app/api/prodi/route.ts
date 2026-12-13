import { NextResponse } from "next/server";
import { getDataset } from "@/lib/data";
import { JENJANG_ORDER, type Jenjang } from "@/lib/types";

export const runtime = "nodejs";

const VALID_JENJANG = new Set<string>(JENJANG_ORDER.filter((j) => j !== "LAINNYA"));

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawJenjang = (searchParams.get("jenjang") ?? "").trim().toUpperCase();
  const q = (searchParams.get("q") ?? "").trim().toLowerCase();
  const limitParam = Number(searchParams.get("limit") ?? 60);
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(1, Math.floor(limitParam)), 100) : 60;

  const jenjang: Jenjang | null = VALID_JENJANG.has(rawJenjang) ? (rawJenjang as Jenjang) : null;

  const ds = await getDataset();
  let list = ds.prodi.filter((p) => p.jenjang !== "LAINNYA");

  if (jenjang) {
    list = list.filter((p) => p.jenjang === jenjang);
  }

  if (q) {
    list = list.filter(
      (p) =>
        p.nama.toLowerCase().includes(q) ||
        p.label.toLowerCase().includes(q) ||
        p.varian.some((v) => v.toLowerCase().includes(q)),
    );
    list.sort((a, b) => {
      const aNama = a.nama.toLowerCase();
      const bNama = b.nama.toLowerCase();
      const aExact = aNama === q ? 0 : aNama.startsWith(q) ? 1 : 2;
      const bExact = bNama === q ? 0 : bNama.startsWith(q) ? 1 : 2;
      if (aExact !== bExact) return aExact - bExact;
      if (b.totalKuota !== a.totalKuota) return b.totalKuota - a.totalKuota;
      return a.nama.localeCompare(b.nama, "id");
    });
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
