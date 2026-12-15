import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { INSTANSI_EDARAN_LIST } from "@/data/timeline-cpns-2026";
import { staffRoute } from "@/lib/auth/admin-api";
import { getDataset } from "@/lib/data";
import { prettyJabatan } from "@/lib/normalize";

export const dynamic = "force-dynamic";

export const GET = staffRoute("ADMIN", async () => {
  const ds = await getDataset();
  const edaranSlugs = new Set(INSTANSI_EDARAN_LIST.map((e) => e.slug));

  const instMap = new Map<string, { formasiCount: number; kuotaTotal: number; latestChange: string }>();
  let totalKuota = 0;
  let latestChangeAt = "";

  for (const f of ds.list) {
    totalKuota += f.jumlah;
    if (f.lastChanged && f.lastChanged > latestChangeAt) latestChangeAt = f.lastChanged;
    const cur = instMap.get(f.instansi.slug) ?? { formasiCount: 0, kuotaTotal: 0, latestChange: "" };
    cur.formasiCount += 1;
    cur.kuotaTotal += f.jumlah;
    if (f.lastChanged && f.lastChanged > cur.latestChange) cur.latestChange = f.lastChanged;
    instMap.set(f.instansi.slug, cur);
  }

  const instansiList = ds.instansi
    .map((i) => {
      const m = instMap.get(i.slug);
      return {
        slug: i.slug,
        nama: i.nama,
        singkatan: i.singkatan ?? null,
        logo: i.logo ?? null,
        formasiCount: m?.formasiCount ?? 0,
        kuotaTotal: m?.kuotaTotal ?? 0,
        hasEdaran: edaranSlugs.has(i.slug),
        latestChange: m?.latestChange || null,
      };
    })
    .sort((a, b) => b.kuotaTotal - a.kuotaTotal);

  const recentChanges = [...ds.list]
    .filter((f) => Boolean(f.lastChanged))
    .sort((a, b) => (b.lastChanged > a.lastChanged ? 1 : -1))
    .slice(0, 15)
    .map((f) => ({
      id: f.id,
      jabatan: prettyJabatan(f.jabatan.nama),
      instansiNama: f.instansi.nama,
      instansiSlug: f.instansi.slug,
      kuota: f.jumlah,
      lastChanged: f.lastChanged,
    }));

  return NextResponse.json({
    summary: {
      totalFormasi: ds.list.length,
      totalKuota,
      totalInstansi: ds.instansi.length,
      totalProdi: ds.prodi.length,
      totalJabatan: ds.jabatan.length,
      totalLokasi: ds.lokasi.length,
      edaranCount: INSTANSI_EDARAN_LIST.length,
      edaranMatchedCount: instansiList.filter((i) => i.hasEdaran).length,
      latestChangeAt: latestChangeAt || null,
    },
    instansiList,
    recentChanges,
  });
});

export const POST = staffRoute("ADMIN", async () => {
  const paths = ["/", "/cari", "/instansi", "/jurusan", "/jabatan", "/statistik", "/informasi", "/sitemap.xml"];
  for (const p of paths) {
    revalidatePath(p);
  }
  return NextResponse.json({
    ok: true,
    revalidatedPaths: paths,
    revalidatedAt: new Date().toISOString(),
  });
});
