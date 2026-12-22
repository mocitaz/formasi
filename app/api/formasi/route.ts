import { NextRequest } from "next/server";
import pelamarJson from "@/data/pelamar.json";
import padananJson from "@/data/padanan.json";
import { getDataset, getMeta } from "@/lib/data";
import { checkRateLimitAsync, clientIp } from "@/lib/cache/store";
import { matchLokasi } from "@/lib/aggregate";
import { instansiInfo } from "@/lib/normalize";

type PelamarItem = { nama: string; pelamar: number; submit: number };
type PadananItem = { slug: string; status: "resmi" | "info" | "tidak_tersedia"; sumberLabel?: string };

const SKB_INFO_BY_SLUG: Record<string, { mode: "CAT_ONLY" | "CAT_PLUS_NON_CAT"; label: string }> = {
  "badan-pusat-statistik": { mode: "CAT_ONLY", label: "100% CAT BKN (tanpa Non-CAT)" },
  "kementerian-kehutanan": { mode: "CAT_PLUS_NON_CAT", label: "CAT + Kesamaptaan / Wawancara / Sertifikat" },
  "kementerian-imigrasi-dan-pemasyarakatan": { mode: "CAT_PLUS_NON_CAT", label: "CAT + Kesamaptaan, Kesehatan & WPFK" },
  "kementerian-hukum": { mode: "CAT_PLUS_NON_CAT", label: "CAT + Psikotes & Wawancara Substansi" },
  "kementerian-hak-asasi-manusia": { mode: "CAT_PLUS_NON_CAT", label: "CAT + Psikotes & Wawancara Substansi" },
  "kementerian-keuangan": { mode: "CAT_PLUS_NON_CAT", label: "CAT + Psikotes, Kesehatan & Wawancara" },
  "kementerian-kesehatan": { mode: "CAT_PLUS_NON_CAT", label: "CAT + Praktik Kerja / Wawancara Teknis" },
  "badan-gizi-nasional": { mode: "CAT_PLUS_NON_CAT", label: "CAT + Wawancara / Praktik Teknis" },
  "kementerian-pendidikan-dasar-dan-menengah": { mode: "CAT_PLUS_NON_CAT", label: "CAT + Microteaching & Wawancara" },
  "kementerian-pendidikan-tinggi-sains-dan-teknologi": { mode: "CAT_PLUS_NON_CAT", label: "CAT + Microteaching & Wawancara" },
  "mahkamah-agung-ri": { mode: "CAT_PLUS_NON_CAT", label: "CAT + Psikotes & Wawancara" },
  "kejaksaan-republik-indonesia": { mode: "CAT_PLUS_NON_CAT", label: "CAT + Psikotes, Kesehatan, Beladiri & Wawancara" },
  "kementerian-luar-negeri": { mode: "CAT_PLUS_NON_CAT", label: "CAT + Tes Bahasa Asing, Psikotes & Wawancara" },
  "badan-intelijen-negara": { mode: "CAT_PLUS_NON_CAT", label: "CAT + Kesehatan, Psikotes, Kesamaptaan & MI" },
};

const PELAMAR_BY_SLUG = new Map<string, PelamarItem>();
for (const item of pelamarJson.instansi as PelamarItem[]) {
  const info = instansiInfo(item.nama);
  PELAMAR_BY_SLUG.set(info.slug, item);
  PELAMAR_BY_SLUG.set(item.nama.trim().toLowerCase(), item);
}

const PADANAN_BY_SLUG = new Map<string, PadananItem>(
  (padananJson.items as PadananItem[]).map((item) => [item.slug, item]),
);

const MAX_LIMIT = 250;

/**
 * JSON publik read-only.
 * Query: ids (koma), jurusan, jabatan, instansi, lokasi (slug), pengadaan, jenis, limit (maks 250), offset.
 */
export async function GET(req: NextRequest) {
  const rl = await checkRateLimitAsync(`formasi:${clientIp(req)}`, 300, 60);
  if (!rl.allowed) {
    return Response.json(
      { error: "Terlalu banyak permintaan. Coba lagi dalam satu menit." },
      { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": "60", "Access-Control-Allow-Origin": "*" } },
    );
  }
  const sp = req.nextUrl.searchParams;
  const meta = await getMeta();
  const ds = await getDataset(meta);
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

  const limit = Math.min(MAX_LIMIT, Math.max(1, Number(sp.get("limit")) || 100));
  const offset = Math.max(0, Number(sp.get("offset")) || 0);
  const sliced = list.slice(offset, offset + limit);

  let instansiStats:
    | Record<
        string,
        {
          pelamar: number | null;
          submit: number | null;
          submitPct: number | null;
          totalKuota: number;
          rasio: number | null;
          padananStatus: "resmi" | "info" | "tidak_tersedia";
          padananLabel: string | null;
          skbMode: "CAT_ONLY" | "CAT_PLUS_NON_CAT" | "STANDARD";
          skbLabel: string;
        }
      >
    | undefined;

  if (sp.get("stats") === "1") {
    instansiStats = {};
    for (const f of sliced) {
      const slug = f.instansi.slug;
      if (instansiStats[slug]) continue;
      const agg = ds.instansiBySlug.get(slug);
      const totalKuota = agg?.totalKuota ?? f.jumlah;
      const pel =
        PELAMAR_BY_SLUG.get(slug) ??
        PELAMAR_BY_SLUG.get(f.instansi.nama.trim().toLowerCase()) ??
        null;
      const pad = PADANAN_BY_SLUG.get(slug);
      const skb = SKB_INFO_BY_SLUG[slug];
      instansiStats[slug] = {
        pelamar: pel?.pelamar ?? null,
        submit: pel?.submit ?? null,
        submitPct: pel && pel.pelamar > 0 ? Math.round((pel.submit / pel.pelamar) * 1000) / 10 : null,
        totalKuota,
        rasio: pel && totalKuota > 0 ? Math.round((pel.pelamar / totalKuota) * 10) / 10 : null,
        padananStatus: pad?.status ?? "tidak_tersedia",
        padananLabel: pad?.sumberLabel ?? null,
        skbMode: skb?.mode ?? "STANDARD",
        skbLabel: skb?.label ?? "CAT BKN (cek SE instansi untuk tambahan Non-CAT)",
      };
    }
  }

  return Response.json(
    {
      source: "SSCASN BKN (https://sscasn.bkn.go.id/daftar-formasi/)",
      disclaimer: "Situs independen, bukan milik BKN. Pendaftaran resmi hanya di sscasn.bkn.go.id.",
      syncedAt: meta?.syncedAt ?? null,
      checkedAt: meta?.checkedAt ?? null,
      ...(instansiStats
        ? {
            pelamarUpdatedLabel: pelamarJson.updatedLabel,
            instansiStats,
          }
        : {}),
      total: list.length,
      totalKuota: list.reduce((a, f) => a + f.jumlah, 0),
      offset,
      limit,
      data: sliced,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        "Access-Control-Allow-Origin": "*",
      },
    },
  );
}
