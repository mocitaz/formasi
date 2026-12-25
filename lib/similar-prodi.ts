import type { ProdiAgg } from "./aggregate";

const STOP = new Set(["DAN", "ATAU", "DI", "KE", "DARI", "UNTUK", "JURUSAN", "PROGRAM", "STUDI", "BIDANG", "SMA", "SMK", "SLTA"]);

function tokensOf(nama: string): string[] {
  return nama
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP.has(w));
}

/**
 * Cari prodi lain yang namanya mirip / serumpun (untuk saran terpisah dengan peringatan ijazah).
 * Mis. "S-1 INFORMATIKA" -> "S-1 ILMU INFORMATIKA", "S-1 TEKNIK INFORMATIKA", "D-IV INFORMATIKA".
 */
export function findSimilarProdi<T extends Pick<ProdiAgg, "slug" | "nama" | "jenjang" | "totalKuota">>(all: T[], target: T, limit = 8): T[] {
  const baseNama = target.nama.toUpperCase().trim();
  const baseCore = baseNama.replace(/^(ILMU|TEKNIK|PENDIDIKAN)\s+/, "");
  const baseTokens = new Set(tokensOf(baseNama));
  if (!baseTokens.size) return [];

  const scored: { p: T; score: number }[] = [];
  for (const p of all) {
    if (p.slug === target.slug) continue;
    const pNama = p.nama.toUpperCase().trim();
    const pCore = pNama.replace(/^(ILMU|TEKNIK|PENDIDIKAN)\s+/, "");
    let score = 0;
    // Sama persis nama prodi tapi beda jenjang (mis. S-1 Informatika <-> D-IV Informatika)
    if (pNama === baseNama) score += 100;
    // Beda awalan Ilmu / Teknik / Pendidikan (mis. S-1 Hukum <-> S-1 Ilmu Hukum, S-1 Informatika <-> S-1 Teknik Informatika)
    else if (pCore === baseCore && pCore.length >= 4) score += p.jenjang === target.jenjang ? 90 : 70;
    else {
      const pTokens = tokensOf(pNama);
      const overlap = pTokens.filter((t) => baseTokens.has(t));
      if (!overlap.length) continue;
      // Jangan cocokkan hanya karena kata umum seperti "TEKNIK" atau "ILMU" saja
      const meaningful = overlap.filter((t) => !["ILMU", "TEKNIK", "PENDIDIKAN", "MANAJEMEN", "ADMINISTRASI", "SISTEM"].includes(t));
      if (!meaningful.length) continue;
      score += meaningful.length * 25 + overlap.length * 10 + (p.jenjang === target.jenjang ? 15 : 0);
    }
    if (score > 0) scored.push({ p, score });
  }
  return scored
    .sort((a, b) => b.score - a.score || b.p.totalKuota - a.p.totalKuota)
    .slice(0, limit)
    .map((x) => x.p);
}
