/** Halaman tujuan setelah masuk. Hanya jalur di situs ini yang diterima, agar tautan masuk tidak bisa mengarah ke situs lain. */
export function safeNextPath(raw: string | null | undefined): string | null {
  const s = raw?.trim() ?? "";
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") ? s : null;
}

/** Sisipkan halaman tujuan ke tautan masuk, daftar, atau lupa sandi. */
export function withNext(path: string, next: string | null): string {
  return next ? `${path}?next=${encodeURIComponent(next)}` : path;
}
