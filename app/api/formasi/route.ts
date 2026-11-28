import { NextRequest } from "next/server";
import { getDataset, getMeta } from "@/lib/data";
import { matchLokasi } from "@/lib/aggregate";

/**
 * JSON publik read-only.
 * Query: ids (koma), jurusan, jabatan, instansi, lokasi (slug), pengadaan, jenis, limit (maks 5000), offset.
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const [ds, meta] = await Promise.all([getDataset(), getMeta()]);
  const idsParam = sp.get("ids");
  let list = ds.list;
  if (idsParam) {
    const ids = idsParam.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 100);
    list = ids.map((id) => ds.byId.get(id)).filter((x): x is NonNullable<typeof x> => Boolean(x));
  }
  const jurusan = sp.get("jurusan");
  if (jurusan) {
    const p = ds.prodiBySlug.get(jurusan);
    list = list.filter((f) => f.prodi.some((x) => x.slug === jurusan) || (p && f.terbukaSemuaJurusan.includes(p.jenjang)));
  }
  const jabatan = sp.get("jabatan");
  if (jabatan) list = list.filter((f) => f.jabatan.slug === jabatan);
  const instansi = sp.get("instansi");
  if (instansi) list = list.filter((f) => f.instansi.slug === instansi);
  const lokasi = sp.get("lokasi");
  if (lokasi) list = list.filter((f) => matchLokasi(f, lokasi));
  const pengadaan = sp.get("pengadaan");
  if (pengadaan) list = list.filter((f) => f.jenisPengadaan === pengadaan);
  const jenis = sp.get("jenis");
  if (jenis) list = list.filter((f) => f.jenisFormasi === jenis);

  const limit = Math.min(5000, Math.max(1, Number(sp.get("limit")) || 100));
  const offset = Math.max(0, Number(sp.get("offset")) || 0);
  return Response.json(
    {
      source: "SSCASN BKN (https://sscasn.bkn.go.id/daftar-formasi/)",
      disclaimer: "Situs independen, bukan milik BKN. Pendaftaran resmi hanya di sscasn.bkn.go.id.",
      syncedAt: meta?.syncedAt ?? null,
      checkedAt: meta?.checkedAt ?? null,
      total: list.length,
      totalKuota: list.reduce((a, f) => a + f.jumlah, 0),
      offset,
      limit,
      data: list.slice(offset, offset + limit),
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        "Access-Control-Allow-Origin": "*",
      },
    },
  );
}
