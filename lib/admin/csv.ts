/** Satu sel CSV. Isi yang diketik peserta atau staf tidak boleh dijalankan Excel sebagai rumus. */
export function csvCell(v: string | number | null | undefined): string {
  const raw = String(v ?? "");
  const s = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
