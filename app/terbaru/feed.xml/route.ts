import { NextRequest } from "next/server";
import { getChanges, getDataset, getMeta } from "@/lib/data";
import { prettyJabatan, slugify } from "@/lib/normalize";
import { SELEKSI_LABEL, SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 1800;

function escXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * RSS 2.0 feed perubahan formasi terbaru.
 * Query opsional: ?instansi=<slug>, ?jurusan=<slug>, ?type=baru|kuota|dihapus, ?limit=<1..100>
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const instansiFilter = sp.get("instansi")?.trim().toLowerCase() || null;
  const jurusanFilter = sp.get("jurusan")?.trim().toLowerCase() || null;
  const typeFilter = sp.get("type")?.trim().toLowerCase() || null;
  const limit = Math.min(100, Math.max(1, Number(sp.get("limit")) || 50));

  const [changes, ds, meta] = await Promise.all([getChanges(), getDataset(), getMeta()]);
  const prodiTarget = jurusanFilter ? ds.prodiBySlug.get(jurusanFilter) : undefined;

  let items = changes;
  if (typeFilter && ["baru", "kuota", "dihapus"].includes(typeFilter)) {
    items = items.filter((c) => c.type === typeFilter);
  }
  if (instansiFilter) {
    items = items.filter((c) => slugify(c.instansi) === instansiFilter || c.instansi.toLowerCase().includes(instansiFilter));
  }
  if (jurusanFilter) {
    items = items.filter((c) => {
      const f = ds.byId.get(c.formasiId);
      if (!f) return false;
      return f.prodi.some((p) => p.slug === jurusanFilter) || (prodiTarget ? f.terbukaSemuaJurusan.includes(prodiTarget.jenjang) : false);
    });
  }

  const sliced = items.slice(0, limit);
  const base = SITE_URL.replace(/\/+$/, "");
  const filterParts = [
    instansiFilter ? `instansi=${instansiFilter}` : null,
    jurusanFilter ? `jurusan=${jurusanFilter}` : null,
    typeFilter ? `type=${typeFilter}` : null,
  ].filter(Boolean);
  const feedTitle = filterParts.length
    ? `${SITE_NAME} · Perubahan Formasi (${filterParts.join(", ")})`
    : `${SITE_NAME} · Perubahan Formasi ${SELEKSI_LABEL}`;
  const lastBuild = new Date(meta?.syncedAt ?? meta?.checkedAt ?? Date.now()).toUTCString();
  const selfUrl = `${base}/terbaru/feed.xml${sp.toString() ? `?${sp.toString()}` : ""}`;

  const xmlItems = sliced
    .map((c) => {
      const action =
        c.type === "baru"
          ? `[Baru +${c.after ?? 0} kuota]`
          : c.type === "kuota"
            ? `[Kuota ${c.before ?? 0} → ${c.after ?? 0}]`
            : `[Dihapus −${c.before ?? 0} kuota]`;
      const title = `${action} ${prettyJabatan(c.jabatan)} — ${c.instansi}`;
      const link = c.type === "dihapus" ? `${base}/terbaru` : `${base}/formasi/${c.formasiId}`;
      const desc = `${c.instansi} · ${c.lokasi}. ${action} (dicatat pada ${c.at}).`;
      const guid = `${c.formasiId}-${c.type}-${c.at}`;
      const pubDate = new Date(c.at).toUTCString();
      return [
        "    <item>",
        `      <title>${escXml(title)}</title>`,
        `      <link>${escXml(link)}</link>`,
        `      <guid isPermaLink="false">${escXml(guid)}</guid>`,
        `      <pubDate>${pubDate}</pubDate>`,
        `      <category>${escXml(c.instansi)}</category>`,
        `      <description>${escXml(desc)}</description>`,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escXml(feedTitle)}</title>
    <link>${escXml(`${base}/terbaru`)}</link>
    <atom:link href="${escXml(selfUrl)}" rel="self" type="application/rss+xml" />
    <description>${escXml(`Pembaruan otomatis formasi ${SELEKSI_LABEL} dari SSCASN BKN setiap jam.`)}</description>
    <language>id</language>
    <lastBuildDate>${lastBuild}</lastBuildDate>
${xmlItems}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
    },
  });
}
