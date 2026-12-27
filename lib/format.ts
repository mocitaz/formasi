export const nf = new Intl.NumberFormat("id-ID");

export function num(n: number | null | undefined): string {
  return n === null || n === undefined ? "–" : nf.format(n);
}

/** Satu desimal dengan koma di bawah 100, bulat di atasnya: 7,3 · 14,4 · 109 */
export function angkaRasio(r: number): string {
  return r < 99.95 ? r.toFixed(1).replace(".", ",") : nf.format(Math.round(r));
}

/** Satu-satunya format rasio pelamar per kursi di seluruh situs dan PDF: 1:14,4 */
export function fmtRasio(r: number): string {
  return `1:${angkaRasio(r)}`;
}

function jt(n: number): string {
  const v = n / 1_000_000;
  return Number.isInteger(v) ? String(v) : v.toFixed(1).replace(".", ",");
}

/** Rp12,3 jt · Rp850 rb · untuk tempat sempit */
export function rupiahRingkas(n: number): string {
  if (n >= 999_500_000) return `Rp${(n / 1_000_000_000).toFixed(1).replace(".", ",").replace(",0", "")} M`;
  if (n >= 999_500) return `Rp${(n / 1_000_000).toFixed(1).replace(".", ",").replace(",0", "")} jt`;
  if (n >= 1_000) return `Rp${Math.round(n / 1_000)} rb`;
  return `Rp${nf.format(n)}`;
}

/** Rp18–19 jt */
export function gajiRange(min: number | null, max: number | null): string | null {
  if (!min && !max) return null;
  if (min && max && min !== max) return `Rp${jt(min)}–${jt(max)} jt`;
  return `Rp${jt((max ?? min)!)} jt`;
}

export function gajiFull(min: number | null, max: number | null): string | null {
  if (!min && !max) return null;
  const f = (n: number) => `Rp${nf.format(n)}`;
  if (min && max && min !== max) return `${f(min)} – ${f(max)}`;
  return f((max ?? min)!);
}

export function usiaRange(min: number | null, max: number | null): string | null {
  if (min === null && max === null) return null;
  if (min !== null && max !== null) return `${min}–${max} th`;
  if (max !== null) return `maks. ${max} th`;
  return `min. ${min} th`;
}

const dateFmt = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
const dateTimeFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

export function tanggal(iso: string | null | undefined): string {
  return iso ? dateFmt.format(new Date(iso)) : "–";
}

export function tanggalJam(iso: string | null | undefined): string {
  return iso ? `${dateTimeFmt.format(new Date(iso))} WIB` : "–";
}

export function relatif(iso: string | null | undefined, now = Date.now()): string {
  if (!iso) return "belum pernah";
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "baru saja";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} menit lalu`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h} jam lalu`;
  return `${Math.round(h / 24)} hari lalu`;
}

export function jenjangLabel(j: string): string {
  if (j === "SLTA") return "SMA/SLTA";
  // "PROFESI" dan "SPESIALIS" adalah kata biasa, bukan singkatan
  return /^[A-Z]{5,}$/.test(j) ? j[0] + j.slice(1).toLowerCase() : j;
}

/** "A (1.329 kuota), B (185 kuota), dan C (80 kuota)" */
export function daftarKuota(items: { label: string; value: number }[]): string {
  const teks = items.map((x) => `${x.label} (${num(x.value)} kuota)`);
  if (teks.length < 3) return teks.join(" dan ");
  return `${teks.slice(0, -1).join(", ")}, dan ${teks.at(-1)}`;
}
