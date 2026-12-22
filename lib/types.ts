export type Jenjang =
  | "SLTA"
  | "D-I"
  | "D-II"
  | "D-III"
  | "D-IV"
  | "S-1"
  | "S-2"
  | "S-3"
  | "PROFESI"
  | "DOKTER"
  | "SPESIALIS"
  | "SUBSPESIALIS"
  | "LAINNYA";

export const JENJANG_ORDER: Jenjang[] = [
  "SLTA",
  "D-I",
  "D-II",
  "D-III",
  "D-IV",
  "S-1",
  "S-2",
  "S-3",
  "PROFESI",
  "DOKTER",
  "SPESIALIS",
  "SUBSPESIALIS",
  "LAINNYA",
];

export type ProdiRef = {
  slug: string; // kanonik, mis. s1-akuntansi
  jenjang: Jenjang;
  nama: string; // nama kanonik tanpa jenjang, mis. AKUNTANSI
  label: string; // nama kanonik lengkap, mis. S-1 AKUNTANSI
  raw: string; // teks persis dari BKN
  rawLain: string[]; // ejaan BKN lain di formasi yang sama yang dipetakan ke prodi ini
};

export type LokasiTipe = "kabkota" | "provinsi" | "regional" | "unit";

export type Lokasi = {
  nama: string;
  raw: string;
  slug: string;
  tipe: LokasiTipe;
  provinsi: string | null; // satu provinsi bila jelas
  provinsiList: string[]; // semua provinsi tercakup (regional bisa banyak)
  regional: string | null;
};

export type PersyaratanScope = "jabatan" | "lokasi";

export type Persyaratan = { nama: string; wajib: boolean; khusus: string | null; scope?: PersyaratanScope | null };

export type RiwayatKuota = { at: string; from: number; to: number };

export type Formasi = {
  id: string;
  event: { id: string; nama: string; slug: string };
  rekrutmenId: string;
  instansi: { nama: string; slug: string; logo: string | null; singkatan: string };
  jenisPengadaan: string;
  jenisFormasi: string;
  periode: number | null;
  jabatan: { kode: string; nama: string; slug: string };
  lokasi: Lokasi;
  jumlah: number;
  usia: { min: number | null; max: number | null };
  gaji: { min: number | null; max: number | null };
  jobdesc: string | null;
  butuhStr: boolean;
  disabilitas: boolean | null;
  groupPendidikan: string[];
  pendidikanRaw: string | null;
  prodi: ProdiRef[];
  terbukaSemuaJurusan: Jenjang[];
  mapel: string | null;
  persyaratan: Persyaratan[];
  firstSeen: string;
  lastChanged: string;
  riwayatKuota: RiwayatKuota[];
};

export type ChangeType = "baru" | "dihapus" | "kuota";

export type Change = {
  at: string;
  type: ChangeType;
  formasiId: string;
  jabatan: string;
  instansi: string;
  lokasi: string;
  before: number | null;
  after: number | null;
};

export type SyncStatus = "ok" | "stale" | "empty";

export type Meta = {
  release?: string; // Kosong pada format lama sebelum manifest.
  version: 1;
  source: string;
  hash: string | null;
  status: SyncStatus;
  syncedAt: string | null; // terakhir data berubah
  checkedAt: string | null; // terakhir sync berhasil (berubah/tidak)
  lastAttemptAt: string | null;
  lastError: string | null;
  failStreak: number;
  durationMs: number | null;
  rows: number;
  totalKuota: number;
  counts: { instansi: number; jabatan: number; lokasi: number; prodi: number; prodiRaw: number; event: number };
  /** Event seleksi yang disertakan (allowlist). Data event lain tidak pernah disimpan. */
  eventFilter?: string[];
  /** Nama event yang benar-benar ada di data tersimpan. */
  events?: string[];
};

export type SyncLogEntry = {
  at: string;
  ok: boolean;
  changed: boolean;
  rows: number | null;
  totalKuota: number | null;
  durationMs: number;
  error: string | null;
  diff: { baru: number; dihapus: number; kuota: number } | null;
};

export type QaReport = {
  generatedAt: string;
  rows: number;
  totalKuota: number;
  prodiRawUnique: number;
  prodiCanonicalUnique: number;
  prodiPerJenjang: Record<string, number>;
  lainnya: string[];
  lainnyaPct: number;
  lokasiTakTerpetakan: string[];
  instansiTanpaLogo: string[];
  formasiTanpaPendidikan: number;
  mapelTurunan: number;
};

/** Format penyimpanan latest.json (persyaratan di-dedupe agar file kecil). */
export type PackedPersyaratan = [number, 0 | 1, string | null] | [number, 0 | 1, string | null, PersyaratanScope];

export type SnapshotFile = {
  version: 1;
  generatedAt: string;
  hash: string;
  docs: string[];
  formasi: (Omit<Formasi, "persyaratan"> & { persyaratan: PackedPersyaratan[] })[];
};
