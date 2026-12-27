// Pasangan dari laporan GSC. Kuota dan keberadaan formasi selalu mengikuti snapshot.
export const focusPairs = [
  { job: "arsiparis-ahli-pertama", agency: "kementerian-kehutanan" },
  { job: "auditor-ahli-pertama", agency: "kementerian-pendidikan-dasar-dan-menengah" },
];

export const kementan = "kementerian-pertanian";
/** Instansi yang banyak dicari dengan kata "CASN" (GSC), jadi judul halamannya memakai kata itu. */
export const casnSearched = [kementan, "badan-gizi-nasional"];

// Hanya aktifkan setelah meninjau permintaan GSC. Batasi jumlah halaman per rilis.
export function selectedMajors() {
  const slugs = (process.env.SEO_JURUSAN_SLUGS ?? "").split(",").map((s) => s.trim())
    .filter((s) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) && !s.startsWith("semua-jurusan-"));
  return [...new Set(slugs)].slice(0, 8);
}

export function majorHref(slug: string, selected: string[]) {
  return selected.includes(slug) ? `/jurusan/${slug}` : `/cari?jurusan=${encodeURIComponent(slug)}`;
}
