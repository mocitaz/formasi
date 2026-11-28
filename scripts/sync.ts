/**
 * Crawler formasi: `pnpm sync` (tambahkan `--force` untuk menulis ulang walau hash sama).
 * Membaca .env.local / .env bila ada.
 */
import { existsSync } from "node:fs";
import { runSync } from "@/lib/sync/run";

for (const f of [".env.local", ".env"]) {
  if (existsSync(f)) {
    try {
      process.loadEnvFile(f);
    } catch {
      /* abaikan */
    }
  }
}

const fmt = (n: number) => n.toLocaleString("id-ID");

async function main() {
  const force = process.argv.includes("--force");
  const res = await runSync({ log: (m) => console.log(m), force });
  console.log("");
  if (!res.ok) {
    console.error(`Sync gagal: ${res.error}`);
    process.exit(1);
  }
  const m = res.meta;
  console.log("== LAPORAN SYNC ==");
  console.log(`Status           : ${m.status}${res.changed ? " (data berubah)" : " (tidak berubah)"}`);
  console.log(`Durasi           : ${m.durationMs} ms`);
  console.log(`Jumlah baris     : ${fmt(m.rows)}`);
  console.log(`Total kuota      : ${fmt(m.totalKuota)}`);
  console.log(`Instansi/Jabatan : ${m.counts.instansi} / ${m.counts.jabatan}`);
  if (res.diff) console.log(`Diff             : +${res.diff.baru} baru, -${res.diff.dihapus} dihapus, ${res.diff.kuota} kuota berubah`);
  if (res.qa) {
    const qa = res.qa;
    console.log(`Prodi unik       : ${qa.prodiRawUnique} ejaan mentah -> ${qa.prodiCanonicalUnique} prodi kanonik`);
    console.log("Prodi per jenjang (kanonik):");
    for (const [j, n] of Object.entries(qa.prodiPerJenjang).sort((a, b) => b[1] - a[1])) console.log(`  ${j.padEnd(14)} ${n}`);
    console.log(`Prodi LAINNYA    : ${qa.lainnya.length} (${qa.lainnyaPct}%)`);
    for (const l of qa.lainnya) console.log(`  - ${l}`);
    console.log(`Formasi tanpa pendidikan: ${fmt(qa.formasiTanpaPendidikan)} (mapel diturunkan: ${fmt(qa.mapelTurunan)})`);
    console.log(`Lokasi kab/kota tak terpetakan: ${qa.lokasiTakTerpetakan.length ? qa.lokasiTakTerpetakan.join(", ") : "-"}`);
    console.log(`Instansi tanpa logo (monogram): ${qa.instansiTanpaLogo.join(", ") || "-"}`);
    if (qa.instansiTanpaLogo.length) {
      console.warn(`⚠️  PERINGATAN: ${qa.instansiTanpaLogo.length} instansi belum punya logo di data/logo-map.json -> ${qa.instansiTanpaLogo.join(", ")}`);
    }
    if (qa.lokasiTakTerpetakan.length) {
      console.warn(`⚠️  PERINGATAN: ${qa.lokasiTakTerpetakan.length} lokasi kab/kota belum terpetakan di data/wilayah.json`);
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
