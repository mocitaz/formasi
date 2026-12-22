/**
 * Crawler formasi: `pnpm sync` (tambahkan `--force` untuk menulis ulang walau hash sama).
 * Membaca .env.local / .env bila ada.
 */
import { closeSync, existsSync, openSync } from "node:fs";
import { spawnSync } from "node:child_process";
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

// Di Linux flock mengikuti deskripsi berkas yang dibagikan dengan proses anak.
// Pegang fd selama sync agar deploy tidak menukar kode atau dependensi di tengah cron.
async function runWithDeployLock() {
  const file = ".git/formasi-deploy.lock";
  if (process.platform !== "linux" || !existsSync(file)) return main();
  const fd = openSync(file, "r");
  try {
    const lock = spawnSync("flock", ["-s", "-n", "-E", "75", "3"], { stdio: ["ignore", "ignore", "inherit", fd] });
    if (lock.status === 75) {
      console.log("Deploy VPS sedang berjalan. Sinkronisasi ditunda hingga jadwal berikutnya.");
      return;
    }
    if (lock.status !== 0) throw lock.error ?? new Error("Gagal mengunci sinkronisasi VPS");
    await main();
  } finally {
    closeSync(fd);
  }
}

runWithDeployLock().catch((e) => {
  console.error(e);
  process.exit(1);
});
