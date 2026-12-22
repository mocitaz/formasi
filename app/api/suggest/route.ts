import { NextRequest, NextResponse } from "next/server";
import { dataVersion, getDataset, getMeta } from "@/lib/data";
import { koreksiKetik } from "@/lib/koreksi";
import { expandAlias, parseQuery, scoreProdi, scoreText, type EntityHit, type ParsedQuery, type Suggestions } from "@/lib/search-engine";
import { titleCase } from "@/lib/normalize";

const LIMIT_PER_GROUP = 4;

type InstansiMeta = Record<string, [string, string, string, string | null]>;

function cariSaran(ds: Awaited<ReturnType<typeof getDataset>>, parsed: ParsedQuery): { suggestions: Suggestions; instansi: InstansiMeta } {
  const variants = parsed.variants.length ? parsed.variants : [parsed.raw.toLowerCase()];

  const jurusanHits: EntityHit[] = [];
  for (const p of ds.prodi) {
    const s = scoreProdi(parsed, p);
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
  const instansiMeta: InstansiMeta = {};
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

  return { suggestions, instansi: instansiMeta };
}

const kosong = (s: Suggestions) => !s.jurusan.length && !s.jabatan.length && !s.instansi.length && !s.lokasi.length;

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
  let hasil = cariSaran(ds, parsed);
  // Tidak ada saran sama sekali: mungkin salah ketik. Usulan ditandai agar pelamar tahu kata kuncinya diganti.
  let koreksi: string | null = null;
  if (parsed.text && kosong(hasil.suggestions)) {
    const text = koreksiKetik(ds, parsed.text);
    if (text) {
      const ulang = cariSaran(ds, { ...parsed, text, variants: expandAlias(text) });
      if (!kosong(ulang.suggestions)) {
        hasil = ulang;
        koreksi = [...parsed.jenjang, text].join(" ");
      }
    }
  }

  return NextResponse.json(
    { ...hasil, koreksi },
    {
      headers: {
        "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
      },
    },
  );
}
