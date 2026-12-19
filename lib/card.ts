import type { FormasiLite, SearchIndexFile } from "./search-config";
import type { Formasi, Jenjang } from "./types";
import { titleCase } from "./normalize";
import { extractAngkaSyarat, formatTinggiCompact } from "./syarat";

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
  butuhStr: boolean;
  disabilitas: boolean;
  ipkMin?: number | null;
  tinggiMin?: string | null;
  jumlah: number;
  /** Rasio pelamar BKN instansi (opsional, untuk badge ringkas Longgar/Sedang/Ketat). */
  rasio?: number | null;
};

/** Lokasi unit kerja sering diawali nama instansi; ringkas agar kartu terbaca. */
export function lokasiLabel(lokasi: string, instansi: string): string {
  let s = lokasi.replace(/;+\s*$/, "").trim();
  if (s.toLowerCase() === instansi.toLowerCase() || s.toLowerCase().startsWith(instansi.toLowerCase() + " (")) return "Kantor pusat";
  if (s.toLowerCase().startsWith(instansi.toLowerCase() + " | ")) s = s.slice(instansi.length + 3);
  // "KEPOLISIAN NEGARA REPUBLIK INDONESIA | POLDA ..." saat instansi = "Kepolisian Negara"
  else if (/^kepolisian negara republik indonesia\s*\|\s*/i.test(s)) s = s.replace(/^kepolisian negara republik indonesia\s*\|\s*/i, "");
  // "Kementerian Hukum - Unit Utama" -> "Unit Utama"
  else if (s.toLowerCase().startsWith(instansi.toLowerCase() + " - ")) s = s.slice(instansi.length + 3);
  // "PTP - MAHKAMAH AGUNG RI": kode unit kerja + nama instansi -> "Unit PTP" (arti kode tidak ada di data)
  const kode = s.match(/^([A-Z]{2,6})\s+-\s+(.+)$/);
  if (kode && kode[2].toLowerCase() === instansi.toLowerCase()) return `Unit ${kode[1]}`;
  const parts = s.split(" | ").map((x) => x.replace(/;+\s*$/, "").trim()).filter(Boolean);
  return parts.length > 1 ? parts.slice(-2).join(" · ") : s;
}

export function toCard(f: Formasi): CardFormasi {
  const angka = extractAngkaSyarat(f.persyaratan, f.jenisFormasi);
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
    butuhStr: f.butuhStr,
    disabilitas: f.disabilitas === true || f.jenisFormasi === "PENYANDANG DISABILITAS",
    ipkMin: angka.ipkMin,
    tinggiMin: formatTinggiCompact(angka),
    jumlah: f.jumlah,
  };
}

export function liteToCard(data: SearchIndexFile, f: FormasiLite, rasio?: number | null): CardFormasi {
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
    butuhStr: f.s === 1,
    disabilitas: f.d === 1,
    ipkMin: f.ipk ?? null,
    tinggiMin: f.tb ?? null,
    jumlah: f.n,
    ...(rasio !== undefined ? { rasio } : {}),
  };
}
