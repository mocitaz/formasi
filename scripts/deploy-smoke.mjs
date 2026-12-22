import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";

export async function smoke(health, sha, buildId, request = fetch, pause = delay) {
  if (!/^[a-f0-9]{40}$/.test(sha) || !buildId?.startsWith(sha + "-")) throw Error("Identitas rilis tidak valid");
  const { origin } = new URL(health);
  async function check(path, status = 200) {
    const post = status === 401;
    const response = await request(new URL(path, origin), {
      redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(5000),
      ...(post ? { method: "POST", body: "{}", headers: { "Content-Type": "application/json" } } : {}),
    });
    if (response.status !== status) {
      await response.body?.cancel();
      throw Error(`${path} mengembalikan HTTP ${response.status}`);
    }
    return response;
  }
  async function identity() {
    const result = await (await check("/api/version")).json();
    if (result.sha !== sha || result.buildId !== buildId) throw Error("Proses aktif tidak menjalankan build yang diuji");
  }
  // Beri PM2 waktu untuk mulai. Jangan mengulang seluruh rangkaian saat proses belum siap.
  for (let i = 0; ; i++) {
    try { await identity(); break; }
    catch (error) {
      if (i >= 14) throw error;
      await pause(1000);
    }
  }
  if (new URL(health).href !== origin + "/api/formasi?limit=1") await (await check(health)).body?.cancel();
  const formasi = await (await check("/api/formasi?limit=1")).json();
  if (!(formasi.total > 0 && formasi.data?.length === 1 && formasi.data[0]?.id)) {
    throw Error("Data formasi tidak tersedia");
  }
  // Berurutan untuk membatasi beban CPU dan memori saat server baru menyala.
  for (const [path, title] of [
    ["/", "CPNS"], ["/cari", "Cari Formasi"], ["/masuk", "Masuk Akun"],
    ["/tryout", "Tryout CAT"], ["/paket", "Paket Tryout"],
  ]) {
    const response = await check(path);
    const html = await response.text();
    if (!response.headers.get("content-type")?.includes("text/html") ||
        !html.match(/<title>([^<]+)<\/title>/i)?.[1].includes(title) || html.includes('id="__next_error__"')) {
      throw Error(`Halaman ${path} tidak sesuai`);
    }
  }
  // Tanpa cookie, token, atau data transaksi. Tidak membuat sesi ujian maupun order.
  for (const path of ["/api/tryout/start", "/api/checkout"]) {
    const result = await (await check(path, 401)).json();
    if (!result.error) throw Error(`Respons sesi ${path} tidak sesuai`);
  }
  await identity();
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  smoke(...process.argv.slice(2)).catch(error => {
    console.error("Pemeriksaan rilis gagal:", error.message);
    process.exitCode = 1;
  });
}
