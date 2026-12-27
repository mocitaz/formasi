/** warn = boleh lanjut dengan peringatan, fail = ujian belum bisa dimulai. */
export type CheckResult = { state: "ok" | "warn" | "fail"; value: string };

/** Menilai lama jawaban server (ms); null berarti permintaan gagal. */
export function judgeConnection(samples: (number | null)[]): CheckResult {
  const good = samples.filter((s): s is number => s !== null).sort((a, b) => a - b);
  if (!good.length) return { state: "fail", value: "Server tidak terjangkau" };
  const middle = Math.round(good[Math.floor(good.length / 2)]);
  if (good.length < samples.length) return { state: "warn", value: "Putus-putus" };
  return middle < 1000 ? { state: "ok", value: `Stabil, ${middle} ms` } : { state: "warn", value: `Lambat, ${middle} ms` };
}

export function judgeDevice(width: number, battery: { level: number; charging: boolean } | null): CheckResult {
  const name = width < 640 ? "HP" : width < 1024 ? "Tablet" : "Komputer";
  if (width < 320) return { state: "warn", value: "Layar terlalu sempit" };
  if (!battery) return { state: "ok", value: `${name}, layar pas` };
  const percent = Math.round(battery.level * 100);
  const low = percent < 20 && !battery.charging;
  return { state: low ? "warn" : "ok", value: low ? `Baterai ${percent}%, isi daya dulu` : `${name}, baterai ${percent}%` };
}

async function ping(): Promise<number | null> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 6000);
  const start = performance.now();
  try {
    const res = await fetch("/api/version", { cache: "no-store", signal: abort.signal });
    return res.ok ? performance.now() - start : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function checkConnection() {
  // Permintaan pertama ikut membuka sambungan, jadi hanya dipakai untuk memastikan server terjangkau
  if ((await ping()) === null && (await ping()) === null) return judgeConnection([null]);
  return judgeConnection([await ping(), await ping(), await ping()]);
}

function checkBrowser(): CheckResult {
  const modern = navigator.cookieEnabled && "showModal" in HTMLDialogElement.prototype && typeof AbortSignal.timeout === "function";
  return modern ? { state: "ok", value: "Didukung" } : { state: "warn", value: "Perlu diperbarui" };
}

function checkStorage(): CheckResult {
  const key = "formasi_cek_perangkat";
  try {
    localStorage.setItem(key, "1");
    const ok = localStorage.getItem(key) === "1";
    localStorage.removeItem(key);
    if (ok) return { state: "ok", value: "Siap" };
  } catch {
    /* mode privat atau penyimpanan penuh */
  }
  return { state: "warn", value: "Penuh atau diblokir" };
}

async function checkDevice() {
  type Battery = { level: number; charging: boolean };
  const read = (navigator as Navigator & { getBattery?: () => Promise<Battery> }).getBattery;
  // Hanya sebagian browser yang membuka info baterai
  const battery = read ? await Promise.race([read.call(navigator), new Promise<null>((r) => setTimeout(() => r(null), 1000))]).catch(() => null) : null;
  return judgeDevice(window.innerWidth, battery);
}

export const CHECKS: { label: string; run: () => CheckResult | Promise<CheckResult> }[] = [
  { label: "Koneksi", run: checkConnection },
  { label: "Browser", run: checkBrowser },
  { label: "Penyimpanan", run: checkStorage },
  { label: "Perangkat", run: checkDevice },
];
