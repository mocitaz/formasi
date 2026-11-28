import type { FormasiLite, SearchIndexFile } from "./search-config";
import type { Formasi, Jenjang } from "./types";
import { titleCase } from "./normalize";

/** Bentuk minimal yang dibutuhkan kartu formasi (server & klien). */
export type CardFormasi = {
  id: string;
  jabatan: string;
  instansi: { nama: string; slug: string; logo: string | null; singkatan: string };
  lokasi: string;
  pengadaan: string;
  jenis: string;
  usia: [number | null, number | null];
  gaji: [number | null, number | null];
  prodi: { slug: string; label: string }[];
  terbuka: Jenjang[];
  mapel: string | null;
  jumlah: number;
};

/** Lokasi unit kerja sering diawali nama instansi; ringkas agar kartu terbaca. */
export function lokasiLabel(lokasi: string, instansi: string): string {
  let s = lokasi.trim();
  if (s.toLowerCase() === instansi.toLowerCase() || s.toLowerCase().startsWith(instansi.toLowerCase() + " (")) return "Kantor pusat";
  if (s.toLowerCase().startsWith(instansi.toLowerCase() + " | ")) s = s.slice(instansi.length + 3);
  const parts = s.split(" | ").map((x) => x.trim()).filter(Boolean);
  return parts.length > 1 ? parts.slice(-2).join(" · ") : s;
}

export function toCard(f: Formasi): CardFormasi {
  return {
    id: f.id,
    jabatan: f.jabatan.nama,
    instansi: f.instansi,
    lokasi: lokasiLabel(f.lokasi.nama, f.instansi.nama),
    pengadaan: f.jenisPengadaan,
    jenis: f.jenisFormasi,
    usia: [f.usia.min, f.usia.max],
    gaji: [f.gaji.min, f.gaji.max],
    prodi: f.prodi.map((p) => ({ slug: p.slug, label: titleCase(p.label) })),
    terbuka: f.terbukaSemuaJurusan,
    mapel: f.mapel,
    jumlah: f.jumlah,
  };
}

export function liteToCard(data: SearchIndexFile, f: FormasiLite): CardFormasi {
  const [slug, nama, singkatan, logo] = data.instansi[f.i];
  return {
    id: f.id,
    jabatan: f.j,
    instansi: { nama, slug, logo, singkatan },
    lokasi: lokasiLabel(f.l, nama),
    pengadaan: f.pg,
    jenis: f.jf,
    usia: f.u,
    gaji: f.g,
    prodi: f.p.map((p) => ({ slug: data.prodi[p][0], label: data.prodi[p][1] })),
    terbuka: f.w,
    mapel: f.m,
    jumlah: f.n,
  };
}
