import type { Formasi } from "./types";

/** Keadaan formasi saat terakhir dilihat peserta. Disimpan per simpanan, jadi perubahan tidak bergantung pada log sync yang terbatas. */
export type JejakFormasi = { kuota: number; usiaMin: number | null; usiaMax: number | null; str: boolean; prodi: string; dokumen: string };
export type PerubahanFormasi = { formasiId: string; jabatan: string | null; instansi: string | null; perubahan: string[] };

/** FNV-1a: cukup untuk mendeteksi perubahan, bukan untuk keamanan. */
function sidik(parts: string[]): string {
  let h = 0x811c9dc5;
  for (const ch of [...parts].sort().join("\u0001")) {
    h ^= ch.codePointAt(0)!;
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

export function jejak(f: Formasi): JejakFormasi {
  return {
    kuota: f.jumlah,
    usiaMin: f.usia.min,
    usiaMax: f.usia.max,
    str: f.butuhStr,
    prodi: sidik([...f.prodi.map((p) => p.slug), ...f.terbukaSemuaJurusan.map((j) => `*${j}`)]),
    dokumen: sidik(f.persyaratan.map((p) => `${p.wajib ? 1 : 0}${p.khusus ?? ""}|${p.nama.replace(/\s+/g, " ").trim()}`)),
  };
}

export function bandingkanJejak(lama: JejakFormasi, kini: JejakFormasi): string[] {
  const out: string[] = [];
  const usia = (j: JejakFormasi) => `${j.usiaMin ?? "?"}–${j.usiaMax ?? "?"} tahun`;
  if (lama.kuota !== kini.kuota) out.push(`Kuota ${lama.kuota} → ${kini.kuota}`);
  if (usia(lama) !== usia(kini)) out.push(`Batas usia ${usia(lama)} → ${usia(kini)}`);
  if (lama.str !== kini.str) out.push(kini.str ? "Sekarang wajib STR" : "STR tidak lagi wajib");
  if (lama.prodi !== kini.prodi) out.push("Daftar prodi yang diterima berubah");
  if (lama.dokumen !== kini.dokumen) out.push("Dokumen persyaratan berubah");
  return out;
}
