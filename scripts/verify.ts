/**
 * Verifikasi data situs = sumber BKN (untuk event di EVENT_FILTER).
 *   pnpm verify                      -> bandingkan NEXT_PUBLIC_SITE_URL dengan API BKN
 *   pnpm verify -- --site=http://localhost:3000
 * Keluar dengan kode 1 bila ada selisih.
 */
import { existsSync } from "node:fs";
import { DEFAULT_SOURCE, eventFilterFromEnv, fetchSource, filterEvents } from "@/lib/sync/run";
import { SourceResponseSchema } from "@/lib/schema";

for (const f of [".env.local", ".env"]) {
  if (existsSync(f)) {
    try {
      process.loadEnvFile(f);
    } catch {
      /* abaikan */
    }
  }
}

type SiteRow = { id: string; jumlah: number; event: { nama: string } };

const fmt = (n: number) => n.toLocaleString("id-ID");

async function main() {
  const siteArg = process.argv.find((a) => a.startsWith("--site="))?.slice(7).trim();
  const site = (siteArg || process.env.NEXT_PUBLIC_SITE_URL?.trim() || "").replace(/\/+$/, "");
  if (!site) throw new Error("Isi NEXT_PUBLIC_SITE_URL atau --site=https://domainmu");
  const source = process.env.SOURCE_URL?.trim() || DEFAULT_SOURCE;
  const filter = eventFilterFromEnv();

  console.log(`Sumber : ${source}`);
  console.log(`Situs  : ${site}`);
  console.log(`Event  : ${filter.join(", ")}\n`);

  const [srcJson, siteRes] = await Promise.all([
    fetchSource(source, (m) => console.log(m)),
    fetch(`${site}/api/formasi?limit=5000&t=${Date.now()}`, { headers: { "Cache-Control": "no-cache" } }),
  ]);
  if (!siteRes.ok) throw new Error(`Situs mengembalikan HTTP ${siteRes.status}`);
  const siteJson = (await siteRes.json()) as { total: number; totalKuota: number; checkedAt: string | null; data: SiteRow[] };

  const src = filterEvents(SourceResponseSchema.parse(srcJson).data, filter).kept;
  const srcById = new Map(src.map((r) => [r.id, r.jumlah]));
  const siteById = new Map(siteJson.data.map((r) => [r.id, r.jumlah]));

  const missing = [...srcById.keys()].filter((id) => !siteById.has(id));
  const extra = [...siteById.keys()].filter((id) => !srcById.has(id));
  const diffKuota = [...srcById].filter(([id, n]) => siteById.has(id) && siteById.get(id) !== n);
  const otherEvents = [...new Set(siteJson.data.map((r) => r.event.nama))].filter((e) => !filter.some((f) => f.toLowerCase() === e.toLowerCase()));
  const srcKuota = src.reduce((a, r) => a + r.jumlah, 0);

  const rows: [string, string, string, boolean][] = [
    ["Jumlah baris", fmt(src.length), fmt(siteJson.total), src.length === siteJson.total],
    ["Total kuota", fmt(srcKuota), fmt(siteJson.totalKuota), srcKuota === siteJson.totalKuota],
    ["ID hilang di situs", "0", fmt(missing.length), missing.length === 0],
    ["ID ekstra di situs", "0", fmt(extra.length), extra.length === 0],
    ["Kuota per formasi beda", "0", fmt(diffKuota.length), diffKuota.length === 0],
    ["Event lain bocor", "0", fmt(otherEvents.length), otherEvents.length === 0],
  ];
  console.log("Cek".padEnd(26) + "Sumber".padStart(10) + "Situs".padStart(10) + "  Hasil");
  for (const [k, a, b, ok] of rows) console.log(k.padEnd(26) + a.padStart(10) + b.padStart(10) + "  " + (ok ? "OK" : "SELISIH"));
  console.log(`\nSitus terakhir cek sumber: ${siteJson.checkedAt ?? "-"}`);

  const ok = rows.every((r) => r[3]);
  if (!ok) {
    if (missing.length) console.log("Contoh ID hilang:", missing.slice(0, 5).join(", "));
    if (extra.length) console.log("Contoh ID ekstra:", extra.slice(0, 5).join(", "));
    if (diffKuota.length) console.log("Contoh kuota beda:", diffKuota.slice(0, 5).map(([id, n]) => `${id}: sumber ${n}, situs ${siteById.get(id)}`).join("; "));
    if (otherEvents.length) console.log("Event bocor:", otherEvents.join(", "));
    console.log("\nCatatan: bila sumber baru saja berubah, jalankan `pnpm sync` lalu ulangi verifikasi.");
    process.exit(1);
  }
  console.log("\nSEMUA COCOK: data situs sama persis dengan sumber BKN.");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
