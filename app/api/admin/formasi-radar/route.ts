import { appendAuditLog } from "@/lib/tryout/runtime";
import { revalidatePath, revalidateTag } from "next/cache";
import { runSync } from "@/lib/sync/run";
import { NextResponse } from "next/server";
import { INSTANSI_EDARAN_LIST } from "@/data/timeline-cpns-2026";
import { staffRoute } from "@/lib/auth/admin-api";
import { DATA_TAG, getDataset, getMeta } from "@/lib/data";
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

  // Satu jabatan di satu instansi sering punya puluhan baris formasi; gabungkan supaya daftarnya tidak berulang
  const grouped = new Map<string, { id: string; jabatan: string; instansiNama: string; instansiSlug: string; kuota: number; formasi: number; lastChanged: string }>();
  for (const f of ds.list) {
    if (!f.lastChanged) continue;
    const key = `${f.instansi.slug}|${f.jabatan.nama}`;
    const row = grouped.get(key);
    if (!row) {
      grouped.set(key, { id: f.id, jabatan: prettyJabatan(f.jabatan.nama), instansiNama: f.instansi.nama, instansiSlug: f.instansi.slug, kuota: f.jumlah, formasi: 1, lastChanged: f.lastChanged });
      continue;
    }
    row.kuota += f.jumlah;
    row.formasi += 1;
    if (f.lastChanged > row.lastChanged) row.lastChanged = f.lastChanged;
  }
  const recentChanges = [...grouped.values()].sort((a, b) => b.lastChanged.localeCompare(a.lastChanged) || b.kuota - a.kuota).slice(0, 15);

  const meta = await getMeta().catch(() => null);
  return NextResponse.json({
    sync: meta ? { checkedAt: meta.checkedAt, lastAttemptAt: meta.lastAttemptAt, failStreak: meta.failStreak, lastError: meta.lastError } : null,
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

export const POST = staffRoute("ADMIN", async ({ req, staff }) => {
  const body = (await req.json().catch(() => null)) as { action?: unknown } | null;
  if (body?.action === "sync") {
    const result = await runSync({ skipRevalidate: true });
    await appendAuditLog(staff.email, "SYNC_DATA", "data formasi", result.ok ? (result.changed ? "Data diperbarui" : "Tidak ada perubahan") : `Gagal: ${result.error}`);
    if (!result.ok) return NextResponse.json({ error: `Sinkron gagal: ${result.error}` }, { status: 502 });
    revalidateTag(DATA_TAG);
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, changed: result.changed });
  }
  const paths = ["/", "/cari", "/instansi", "/jabatan", "/statistik", "/informasi", "/sitemap.xml"];
  for (const p of paths) {
    revalidatePath(p);
  }
  await appendAuditLog(staff.email, "REVALIDATE_DATA", "halaman publik", `${paths.length} halaman disegarkan`);
  return NextResponse.json({
    ok: true,
    revalidatedPaths: paths,
    revalidatedAt: new Date().toISOString(),
  });
});
