import type { Options } from "minisearch";
import type { Jenjang } from "./types";

export type EntityType = "jurusan" | "jabatan" | "instansi" | "lokasi";

export type EntityDoc = {
  id: string; // `${t}:${slug}`
  t: EntityType;
  slug: string;
  label: string; // teks tampilan
  text: string; // teks tambahan untuk dicari (varian, mapel, provinsi)
  sub: string; // keterangan kecil
  count: number; // jumlah formasi
  kuota: number;
  jenjang: Jenjang | null;
};

/** Opsi MiniSearch — harus identik saat membangun (sync) dan memuat (klien). */
export const MINISEARCH_OPTIONS: Options<EntityDoc> = {
  idField: "id",
  fields: ["label", "text"],
  storeFields: ["t", "slug", "label", "sub", "count", "kuota", "jenjang"],
  processTerm: (term) => {
    const t = term.toLowerCase().replace(/['’`]/g, "");
    return t.length ? t : null;
  },
};

export const TYPE_BOOST: Record<EntityType, number> = { jurusan: 2, jabatan: 1.6, instansi: 1.3, lokasi: 1.1 };

export type PenempatanTipe = "pusat" | "regional" | "daerah";

/** Satu baris formasi ringkas untuk pencarian & filter di klien. */
export type FormasiLite = {
  id: string;
  j: string; // nama jabatan
  js: string; // slug jabatan
  i: number; // indeks instansi
  l: string; // nama lokasi
  ls: string; // slug lokasi
  lt: PenempatanTipe; // tipe penempatan: pusat / regional / daerah
  pv: number[]; // indeks provinsi
  pg: string; // jenis pengadaan
  jf: string; // jenis formasi
  n: number; // kuota
  u: [number | null, number | null]; // usia min, max
  g: [number | null, number | null]; // gaji min, max
  p: number[]; // indeks prodi
  w: Jenjang[]; // terbuka semua jurusan
  m: string | null; // mapel
  s: 0 | 1; // butuh STR
  d: 0 | 1; // ramah disabilitas
  rq: string[]; // tag syarat kritis (toefl/bahasa, tinggi-badan, belum-menikah, buta-warna, bela-diri, dll.)
  rw?: string[]; // syarat WAJIB presisi untuk rekomendasi (lihat REC_SYARAT di lib/syarat.ts)
  ro?: string[]; // syarat OPSIONAL / nilai tambah
  ipk?: number | null; // IPK minimal yang diekstrak dari persyaratan (mis. 3.0)
  tb?: string | null; // tinggi badan minimal ringkas (mis. "165/160 cm" atau "165 cm")
  jd: string; // ringkasan uraian tugas lowercase untuk pencarian
  fs: string; // firstSeen
};

export type SearchIndexFile = {
  v: string; // hash data
  generatedAt: string;
  prodi: [slug: string, label: string, jenjang: Jenjang][];
  instansi: [slug: string, nama: string, singkatan: string, logo: string | null][];
  provinsi: [slug: string, nama: string][];
  formasi: FormasiLite[];
  index: unknown; // MiniSearch.toJSON()
};
