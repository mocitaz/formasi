import { NextRequest } from "next/server";
import { checkRateLimitAsync, clientIp } from "@/lib/cache/store";
import { matchLokasi } from "@/lib/aggregate";
import { getDataset } from "@/lib/data";
import { SITE_URL } from "@/lib/site";
import { extractAngkaSyarat, formatTinggiCompact } from "@/lib/syarat";

function csvCell(v: string | number | boolean | null | undefined): string {
  if (v === null || v === undefined) return "";
  const s = String(v);
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

const HEADERS = [
  "id",
  "instansi",
  "singkatan",
  "jabatan",
  "kode_jabatan",
  "lokasi",
  "provinsi",
  "jenis_pengadaan",
  "jenis_formasi",
  "kuota",
  "usia_min",
  "usia_max",
  "gaji_min",
  "gaji_max",
  "butuh_str",
  "ramah_disabilitas",
  "ipk_min",
  "tinggi_min",
  "pendidikan",
  "terbuka_semua_jurusan",
  "url",
];

const ROWS_PER_CHUNK = 250;

/**
 * Unduh seluruh data formasi dalam format CSV (UTF-8 + BOM agar rapi di Excel).
 * Mendukung filter opsional yang sama dengan /api/formasi: ids, jurusan, jabatan, instansi, lokasi, pengadaan, jenis.
 */
export async function GET(req: NextRequest) {
  const rl = await checkRateLimitAsync(`formasi-csv:${clientIp(req)}`, 10, 600);
  if (!rl.allowed) {
    return Response.json(
      { error: "Terlalu banyak unduhan. Coba lagi dalam 10 menit." },
      { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": "600", "Access-Control-Allow-Origin": "*" } },
    );
  }
  const sp = req.nextUrl.searchParams;
  const ds = await getDataset();

  let list = ds.list;
  const idsParam = sp.get("ids");
  if (idsParam) {
    const ids = idsParam.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 500);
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

  const base = SITE_URL.replace(/\/+$/, "");
  const toLine = (f: (typeof list)[number]) => {
    const angka = extractAngkaSyarat(f.persyaratan, f.jenisFormasi);
    const row = [
      f.id,
      f.instansi.nama,
      f.instansi.singkatan,
      f.jabatan.nama,
      f.jabatan.kode,
      f.lokasi.nama,
      f.lokasi.provinsiList.join(" | "),
      f.jenisPengadaan,
      f.jenisFormasi,
      f.jumlah,
      f.usia.min ?? "",
      f.usia.max ?? "",
      f.gaji.min ?? "",
      f.gaji.max ?? "",
      f.butuhStr ? "Ya" : "Tidak",
      f.disabilitas === true || f.jenisFormasi === "PENYANDANG DISABILITAS" ? "Ya" : "Tidak",
      angka.ipkMin ?? "",
      formatTinggiCompact(angka) ?? "",
      f.pendidikanRaw ?? f.prodi.map((p) => p.label).join(" | "),
      f.terbukaSemuaJurusan.join(" | "),
      `${base}/formasi/${f.id}`,
    ];
    return row.map(csvCell).join(",");
  };

  const slugPart = (jurusan || instansi || lokasi || jabatan || "casn-2026").replace(/[^a-z0-9-]/gi, "").slice(0, 48) || "casn-2026";
  const filename = `formasi-${slugPart}.csv`;

  // Kirim bertahap mengikuti kecepatan klien. Memori per unduhan hanya satu potongan, bukan seluruh berkas,
  // dan permintaan lain mendapat giliran di antara potongan.
  const encoder = new TextEncoder();
  let next = 0;
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode("\uFEFF" + HEADERS.join(",")));
    },
    async pull(controller) {
      await new Promise((resolve) => setImmediate(resolve));
      const rows = list.slice(next, next + ROWS_PER_CHUNK);
      next += rows.length;
      if (rows.length) controller.enqueue(encoder.encode(rows.map((f) => "\r\n" + toLine(f)).join("")));
      if (next >= list.length) controller.close();
    },
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
