import { createHash } from "node:crypto";
import type { Formasi, Jenjang } from "@/lib/types";

export function normalizeQuery(q: string): string {
  return q
    .trim()
    .toLowerCase()
    .replace(/\bjawabarat\b/g, "jawa barat")
    .replace(/\bjawatengah\b/g, "jawa tengah")
    .replace(/\bjawatimur\b/g, "jawa timur");
}

type Matches = { top: Formasi[]; count: number; totalKuota: number };
const cache = new WeakMap<Formasi[], Map<string, { expires: number; result: Matches }>>();

// Daftar formasi berubah identitas saat manifest berganti, termasuk sync --force.
// Cache hanya menyimpan enam formasi publik dan total, bukan hasil evaluasi profil.
export function searchFormasiList(list: Formasi[], rawQuery: string, jenjang: Jenjang | null): Matches {
  const q = normalizeQuery(rawQuery);
  let entries = cache.get(list);
  if (!entries) {
    entries = new Map();
    cache.set(list, entries);
  }
  const key = createHash("sha256").update(JSON.stringify([q, jenjang])).digest("hex");
  const hit = entries.get(key);
  if (hit && hit.expires > Date.now()) return hit.result;
  const tokens = q.split(/\s+/).filter((t) => t.length >= 2);
  let count = 0;
  let totalKuota = 0;
  const scored: { f: Formasi; score: number }[] = [];

  for (const f of list) {
    if (jenjang) {
      const hasJenjang =
        f.terbukaSemuaJurusan.includes(jenjang) || f.prodi.some((p) => p.jenjang === jenjang);
      if (!hasJenjang) continue;
    }
    const hay = [
      f.jabatan.nama,
      f.instansi.nama,
      f.instansi.singkatan ?? "",
      f.lokasi.nama,
      f.lokasi.provinsi ?? "",
      ...f.prodi.map((p) => `${p.jenjang} ${p.nama}`),
      f.terbukaSemuaJurusan.length ? "semua jurusan" : "",
    ]
      .join(" ")
      .toLowerCase();

    if (tokens.length > 0 && !tokens.every((t) => hay.includes(t))) continue;

    let score = f.jumlah;
    if (f.prodi.some((p) => p.nama.toLowerCase().includes(q))) score += 5000;
    if (f.jabatan.nama.toLowerCase().includes(q)) score += 3000;
    if (f.instansi.nama.toLowerCase().includes(q) || (f.instansi.singkatan ?? "").toLowerCase() === q) score += 2000;
    count++;
    totalKuota += f.jumlah;
    let pos = scored.length;
    while (pos > 0 && scored[pos - 1].score < score) pos--;
    if (pos < 6) {
      scored.splice(pos, 0, { f, score });
      if (scored.length > 6) scored.pop();
    }
  }

  const result = { top: scored.map(x => x.f), count, totalKuota };
  entries.delete(key);
  if (entries.size >= 128) entries.delete(entries.keys().next().value!);
  entries.set(key, { expires: Date.now() + 60_000, result });
  return result;
}
