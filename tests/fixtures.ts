import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileKey } from "@/lib/sync/manifest";
import { normalizeFormasi } from "@/lib/normalize";
import type { FormasiRaw } from "@/lib/schema";
import type { SearchIndexFile } from "@/lib/search-config";
import { buildSearchIndex } from "@/lib/search-index";

const NOW = "2026-11-28T15:00:00.000Z";

function raw(patch: Partial<FormasiRaw> & Pick<FormasiRaw, "id" | "instansi" | "nama_jabatan" | "lokasi_formasi">): FormasiRaw {
  return {
    event_id: "ev-2026",
    nama_event: "Seleksi CASN Nasional 2026",
    rekrutmen_id: "rek-2026",
    jenis_pengadaan: "CPNS",
    jenis_formasi: "UMUM",
    periode: 1,
    jabatan_kode: `JB-${patch.id}`,
    group_pendidikan: null,
    nama_pendidikan: "S-1 INFORMATIKA",
    is_disabilitas: false,
    jumlah: 10,
    usia_min: 18,
    usia_max: 35,
    jobdesc: null,
    penghasilan_min: 7_000_000,
    penghasilan_max: 11_000_000,
    is_butuh_str: false,
    persyaratan: [],
    ...patch,
  };
}

export const FIXTURE_RAW: FormasiRaw[] = [
  raw({
    id: "f-inf-1",
    instansi: "Badan Siber dan Sandi Negara",
    nama_jabatan: "Pranata Komputer Ahli Pertama",
    nama_pendidikan: "S-1 INFORMATIKA | S-1 SISTEM INFORMASI",
    lokasi_formasi: "Badan Siber dan Sandi Negara",
    jumlah: 15,
    penghasilan_min: 9_000_000,
    penghasilan_max: 13_000_000,
    jobdesc: "Mengembangkan sistem informasi keamanan siber dan infrastruktur jaringan",
  }),
  raw({
    id: "f-inf-2",
    instansi: "Kementerian Keuangan",
    nama_jabatan: "Pranata Komputer Ahli Pertama",
    nama_pendidikan: "S-1 TEKNIK INFORMATIKA | S-1 ILMU KOMPUTER",
    lokasi_formasi: "Kementerian Keuangan | DKI Jakarta",
    jumlah: 20,
    penghasilan_min: 12_000_000,
    penghasilan_max: 18_000_000,
    persyaratan: [
      { nama: "Sertifikat TOEFL ITP dengan skor minimal 550 atau IELTS minimal 6", mandatory: 1, jenis_formasi_nama: null, jabatan_id: "j-inf-2", lokasi_formasi_id: null },
    ],
  }),
  raw({
    id: "f-huk-1",
    instansi: "Kementerian Hukum",
    nama_jabatan: "Analis Hukum Ahli Pertama",
    nama_pendidikan: "S-1 HUKUM",
    lokasi_formasi: "Kementerian Hukum | Provinsi Jawa Timur",
    jumlah: 25,
    usia_max: 28,
    penghasilan_min: 8_000_000,
    penghasilan_max: 12_000_000,
  }),
  raw({
    id: "f-huk-2",
    instansi: "Kementerian Hukum",
    nama_jabatan: "Penyuluh Hukum Ahli Pertama",
    nama_pendidikan: "S-1 ILMU HUKUM | S-1 HUKUM",
    lokasi_formasi: "Kementerian Hukum | Provinsi Jawa Barat",
    jumlah: 18,
    usia_max: 35,
    penghasilan_min: 8_500_000,
    penghasilan_max: 12_500_000,
  }),
  raw({
    id: "f-jaksa-1",
    instansi: "Kejaksaan Republik Indonesia",
    nama_jabatan: "Jaksa Ahli Pertama",
    nama_pendidikan: "S-1 HUKUM",
    lokasi_formasi: "Regional Jawa",
    jumlah: 40,
    usia_max: 27,
    penghasilan_min: 11_000_000,
    penghasilan_max: 16_000_000,
    persyaratan: [
      { nama: "Surat pernyataan belum pernah menikah", mandatory: 1, jenis_formasi_nama: null, jabatan_id: null, lokasi_formasi_id: null },
      { nama: "Surat keterangan sehat yang mencantumkan tinggi badan dan tidak buta warna", mandatory: 1, jenis_formasi_nama: null, jabatan_id: null, lokasi_formasi_id: null },
    ],
  }),
  raw({
    id: "f-aku-1",
    instansi: "Badan Pemeriksa Keuangan",
    nama_jabatan: "Pemeriksa Ahli Pertama",
    nama_pendidikan: "S-1 AKUNTANSI",
    lokasi_formasi: "Regional Jawa",
    jumlah: 50,
    penghasilan_min: 13_000_000,
    penghasilan_max: 19_000_000,
    jobdesc: "Melakukan audit investigatif keuangan negara dan evaluasi tata kelola",
  }),
  raw({
    id: "f-aku-2",
    instansi: "Kementerian Koperasi",
    nama_jabatan: "Analis Keuangan Pusat dan Daerah Ahli Pertama",
    nama_pendidikan: "S-1 AKUNTANSI | D-IV AKUNTANSI",
    lokasi_formasi: "Kementerian Koperasi | Provinsi Jawa Barat",
    jumlah: 12,
    penghasilan_min: 13_000_000,
    penghasilan_max: 19_000_000,
  }),
  raw({
    id: "f-aku-3",
    instansi: "Kementerian Keuangan",
    nama_jabatan: "Analis Anggaran Ahli Pertama",
    nama_pendidikan: "S-1 AKUNTANSI | S-1 MANAJEMEN | S-1 EKONOMI PEMBANGUNAN | S-1 ILMU EKONOMI",
    lokasi_formasi: "Kementerian Keuangan | Kota Bandung",
    jumlah: 8,
    penghasilan_min: 10_000_000,
    penghasilan_max: 15_000_000,
    is_disabilitas: true,
    jenis_formasi: "PENYANDANG DISABILITAS",
  }),
  raw({
    id: "f-kes-1",
    instansi: "Kementerian Kesehatan",
    nama_jabatan: "PERAWAT AHLI PERTAMA",
    nama_pendidikan: "PROFESI NERS",
    lokasi_formasi: "Kementerian Kesehatan | Provinsi Jawa Tengah",
    jumlah: 30,
    is_butuh_str: true,
    penghasilan_min: 8_000_000,
    penghasilan_max: 12_000_000,
  }),
  raw({
    id: "f-kes-2",
    instansi: "Kementerian Kesehatan",
    nama_jabatan: "ADMINISTRATOR KESEHATAN AHLI PERTAMA",
    nama_pendidikan: "PROFESI NERS | S-1 KESEHATAN MASYARAKAT",
    lokasi_formasi: "Kementerian Kesehatan | DKI Jakarta",
    jumlah: 10,
    is_butuh_str: false,
    penghasilan_min: 8_000_000,
    penghasilan_max: 11_000_000,
  }),
  raw({
    id: "f-slta-1",
    instansi: "Kementerian Hukum",
    nama_jabatan: "PENJAGA TAHANAN",
    nama_pendidikan: "SLTA/SMA SEDERAJAT",
    lokasi_formasi: "Kementerian Hukum | Provinsi Jawa Timur",
    jumlah: 100,
    usia_max: 28,
    penghasilan_min: 5_500_000,
    penghasilan_max: 7_500_000,
    persyaratan: [
      { nama: "Surat keterangan tinggi badan minimal 165 cm", mandatory: 1, jenis_formasi_nama: null, jabatan_id: null, lokasi_formasi_id: null },
    ],
  }),
  raw({
    id: "f-slta-2",
    instansi: "Kementerian Kelautan dan Perikanan",
    nama_jabatan: "KELASI KAPAL PENGAWAS",
    nama_pendidikan: "SMK KOMPUTER | SMK NAUTIKA KAPAL PENANGKAP IKAN",
    lokasi_formasi: "Kementerian Kelautan dan Perikanan | Provinsi Bali",
    jumlah: 14,
    penghasilan_min: 5_500_000,
    penghasilan_max: 8_000_000,
    persyaratan: [
      { nama: "Sertifikat Basic Safety Training (BST)", mandatory: 1, jenis_formasi_nama: null, jabatan_id: "j-slta-2", lokasi_formasi_id: null },
    ],
  }),
  raw({
    id: "f-toefl-1",
    instansi: "Kementerian Luar Negeri",
    nama_jabatan: "DIPLOMAT AHLI PERTAMA",
    nama_pendidikan: "S-1 HUBUNGAN INTERNASIONAL | S-1 HUKUM",
    lokasi_formasi: "Kementerian Luar Negeri",
    jumlah: 35,
    penghasilan_min: 10_000_000,
    penghasilan_max: 15_500_000,
    persyaratan: [
      { nama: "Sertifikat TOEFL ITP dengan skor minimal 550 atau Sertifikat IELTS minimal 6", mandatory: 1, jenis_formasi_nama: null, jabatan_id: null, lokasi_formasi_id: null },
    ],
  }),
];

let cached: SearchIndexFile | null = null;

export function createFixtureSearchIndex(): SearchIndexFile {
  if (cached) return cached;
  const list = FIXTURE_RAW.map((r) => normalizeFormasi(r, { now: NOW }));
  cached = buildSearchIndex(list, "fixture-hash-2026", NOW);
  return cached;
}

export function localSearchFile() {
  const dir = path.join(process.cwd(), ".data");
  const manifest = path.join(dir, "manifest.json");
  const release = existsSync(manifest) ? JSON.parse(readFileSync(manifest, "utf8")).meta.release : undefined;
  return path.join(dir, fileKey(release, "index/search.json"));
}
