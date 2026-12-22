import { NextRequest, NextResponse } from "next/server";
import { dataVersion, getDataset, getMeta } from "@/lib/data";
import { parseQuery, type EntityHit, type Suggestions } from "@/lib/search-engine";
import { titleCase } from "@/lib/normalize";

const LIMIT_PER_GROUP = 4;

function scoreText(haystackLower: string, variants: string[]): number {
  let best = 0;
  for (const v of variants) {
    if (!v) continue;
    if (haystackLower === v) return 100;
    if (haystackLower.startsWith(v)) {
      best = Math.max(best, 80);
      continue;
    }
    const idx = haystackLower.indexOf(v);
    if (idx >= 0) {
      // Bonus jika cocok di awal kata
      const wordBoundary = idx === 0 || haystackLower[idx - 1] === " " || haystackLower[idx - 1] === "-";
      best = Math.max(best, wordBoundary ? 60 : 40);
      continue;
    }
    // Multi-token AND match
    const tokens = v.split(" ").filter((t) => t.length >= 2);
    if (tokens.length > 1 && tokens.every((t) => haystackLower.includes(t))) {
      best = Math.max(best, 50);
    }
  }
  return best;
}

/**
 * Autocomplete ringan (<5 KB) untuk SearchBox di beranda & halaman publik,
 * menggantikan kebutuhan mengunduh 25 MB /data/search.json hanya untuk mengetik kata kunci.
 */
export async function GET(req: NextRequest) {
  const rawQ = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (rawQ.length < 2 || rawQ.length > 120) {
    return NextResponse.json(
      { suggestions: { jurusan: [], jabatan: [], instansi: [], lokasi: [] }, instansi: {} },
      { headers: { "Cache-Control": "public, max-age=300, s-maxage=3600" } },
    );
  }

  const meta = await getMeta();
  const version = req.nextUrl.searchParams.get("v");
  if (version && version !== dataVersion(meta)) {
    return new NextResponse(null, { status: 410, headers: { "Cache-Control": "no-store" } });
  }
  const ds = await getDataset(meta);
  const parsed = parseQuery(rawQ);
  const variants = parsed.variants.length ? parsed.variants : [parsed.raw.toLowerCase()];

  const jurusanHits: EntityHit[] = [];
  for (const p of ds.prodi) {
    if (parsed.jenjang.length > 0 && !parsed.jenjang.includes(p.jenjang)) continue;
    const labelLower = p.label.toLowerCase();
    const s = parsed.text ? scoreText(labelLower, variants) : 50;
    if (s <= 0) continue;
    jurusanHits.push({
      id: `jurusan:${p.slug}`,
      t: "jurusan",
      slug: p.slug,
      label: titleCase(p.label),
      text: p.label,
      sub: p.jenjang,
      jenjang: p.jenjang,
      count: p.totalFormasi,
      kuota: p.totalKuota,
      score: s + Math.min(15, Math.log10(Math.max(1, p.totalKuota)) * 3),
    });
  }
  jurusanHits.sort((a, b) => b.score - a.score || b.kuota - a.kuota);

  const jabatanHits: EntityHit[] = [];
  for (const j of ds.jabatan) {
    const s = scoreText(j.nama.toLowerCase(), variants);
    if (s <= 0) continue;
    jabatanHits.push({
      id: `jabatan:${j.slug}`,
      t: "jabatan",
      slug: j.slug,
      label: titleCase(j.nama),
      text: j.nama,
      sub: "Jabatan",
      jenjang: null,
      count: j.totalFormasi,
      kuota: j.totalKuota,
      score: s + Math.min(12, Math.log10(Math.max(1, j.totalKuota)) * 2.5),
    });
  }
  jabatanHits.sort((a, b) => b.score - a.score || b.kuota - a.kuota);

  const instansiHits: EntityHit[] = [];
  const instansiMeta: Record<string, [string, string, string, string | null]> = {};
  for (const i of ds.instansi) {
    const hay = `${i.nama} ${i.singkatan}`.toLowerCase();
    const s = scoreText(hay, variants);
    if (s <= 0) continue;
    instansiHits.push({
      id: `instansi:${i.slug}`,
      t: "instansi",
      slug: i.slug,
      label: i.nama,
      text: hay,
      sub: i.singkatan || "Instansi",
      jenjang: null,
      count: i.totalFormasi,
      kuota: i.totalKuota,
      score: s + Math.min(12, Math.log10(Math.max(1, i.totalKuota)) * 2.5),
    });
  }
  instansiHits.sort((a, b) => b.score - a.score || b.kuota - a.kuota);
  const topInstansi = instansiHits.slice(0, LIMIT_PER_GROUP);
  for (const hit of topInstansi) {
    const agg = ds.instansiBySlug.get(hit.slug);
    if (agg) instansiMeta[agg.slug] = [agg.slug, agg.nama, agg.singkatan, agg.logo];
  }

  const lokasiHits: EntityHit[] = [];
  for (const l of ds.lokasi) {
    if (l.tipe === "unit") continue;
    const s = scoreText(l.nama.toLowerCase(), variants);
    if (s <= 0) continue;
    lokasiHits.push({
      id: `lokasi:${l.slug}`,
      t: "lokasi",
      slug: l.slug,
      label: l.nama,
      text: l.nama,
      sub: l.tipe === "provinsi" ? "Provinsi" : "Kab/Kota",
      jenjang: null,
      count: l.totalFormasi,
      kuota: l.totalKuota,
      score: s + Math.min(10, Math.log10(Math.max(1, l.totalKuota)) * 2),
    });
  }
  lokasiHits.sort((a, b) => b.score - a.score || b.kuota - a.kuota);

  const suggestions: Suggestions = {
    jurusan: jurusanHits.slice(0, LIMIT_PER_GROUP),
    jabatan: jabatanHits.slice(0, LIMIT_PER_GROUP),
    instansi: topInstansi,
    lokasi: lokasiHits.slice(0, LIMIT_PER_GROUP),
  };

  return NextResponse.json(
    { suggestions, instansi: instansiMeta },
    {
      headers: {
        "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
      },
    },
  );
}
