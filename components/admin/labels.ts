import type { ContentStatus, Difficulty, JalurKebutuhan, QuestionCategory } from "@/lib/tryout/taxonomy";
import type { ManagedUser, SandboxOrder } from "@/lib/tryout/runtime";

export type Tone = "neutral" | "green" | "amber" | "red" | "maroon";

export const CATEGORIES: QuestionCategory[] = ["TWK", "TIU", "TKP", "SKB"];

export const STATUS_LABEL: Record<ContentStatus, string> = {
  DRAFT: "Draf",
  REVIEW: "Perlu ditinjau",
  PUBLISHED: "Tayang",
  ARCHIVED: "Arsip",
};
export const STATUS_TONE: Record<ContentStatus, Tone> = {
  DRAFT: "neutral",
  REVIEW: "amber",
  PUBLISHED: "green",
  ARCHIVED: "neutral",
};

export const DIFFICULTY_LABEL: Record<Difficulty, string> = { EASY: "Mudah", MEDIUM: "Sedang", HOTS: "HOTS" };

export const ORDER_LABEL: Record<SandboxOrder["status"], string> = {
  PENDING: "Menunggu",
  PAID: "Lunas",
  EXPIRED: "Kedaluwarsa",
  CANCELLED: "Dibatalkan",
};
export const ORDER_TONE: Record<SandboxOrder["status"], Tone> = {
  PENDING: "amber",
  PAID: "green",
  EXPIRED: "neutral",
  CANCELLED: "neutral",
};

export const ROLE_LABEL: Record<ManagedUser["role"], string> = { USER: "Peserta", EDITOR: "Editor", ADMIN: "Admin" };
export const TIER_LABEL: Record<ManagedUser["activeTier"], string> = {
  FREE: "Starter Gratis",
  ECERAN: "CASN Basic",
  SKD_INTENSIF: "CASN Pro",
  ALL_ACCESS: "All-Access CASN",
};
export const JALUR_LABEL: Record<JalurKebutuhan, string> = {
  UMUM: "Umum",
  CUMLAUDE: "Cumlaude",
  DISABILITAS: "Disabilitas",
  PAPUA: "Papua",
  DIASPORA: "Diaspora",
};

const ENUM_LABEL: Record<string, string> = { ...ORDER_LABEL, ...ROLE_LABEL, ...TIER_LABEL, ACTIVE: "Aktif", SUSPENDED: "Dinonaktifkan" };
/** Rincian audit menyimpan kode asli; di layar kodenya diganti nama yang dipakai menu. */
export const readableDetail = (detail: string) => detail.replace(/\b[A-Z][A-Z_]{3,}\b/g, (w) => ENUM_LABEL[w] ?? w);

export const AUDIT_LABEL: Record<string, string> = {
  CREATE_QUESTION: "Buat soal",
  UPDATE_QUESTION: "Ubah soal",
  DELETE_QUESTION: "Hapus soal",
  RESTORE_QUESTION: "Pulihkan soal",
  IMPORT_QUESTIONS: "Impor soal",
  PROPOSE_QUESTION: "Ajukan perubahan soal",
  APPROVE_QUESTION: "Setujui soal",
  RETURN_QUESTION: "Kembalikan soal",
  UPLOAD_IMAGE: "Unggah gambar",
  RESTORE_PACKAGE: "Pulihkan paket",
  UPDATE_PRODUCT: "Ubah harga produk",
  UPDATE_PAYMENT_METHOD: "Ubah metode bayar",
  PAYMENT_WEBHOOK: "Notifikasi pembayaran",
  SEED_INIT: "Isi data awal",
  CREATE_PACKAGE: "Buat paket",
  UPDATE_PACKAGE: "Ubah paket",
  DELETE_PACKAGE: "Hapus paket",
  UPDATE_ORDER: "Ubah pesanan",
  CREATE_VOUCHER: "Buat voucher",
  TOGGLE_VOUCHER: "Ubah voucher",
  DELETE_VOUCHER: "Hapus voucher",
  RESOLVE_REPORT: "Selesaikan laporan",
  UPDATE_ANNOUNCEMENT: "Ubah pengumuman",
  CREATE_USER: "Tambah pengguna",
  UPDATE_USER: "Ubah pengguna",
  DELETE_USER: "Hapus pengguna",
  RESET_PASSWORD: "Reset password",
  TIDY_PACKAGES: "Rapikan paket",
  SEND_TEST_EMAIL: "Kirim email uji",
  REVALIDATE_DATA: "Segarkan data publik",
  REOPEN_ATTEMPT: "Buka ulang percobaan",
  RANK_EXCLUDE: "Keluarkan dari peringkat",
  RANK_RESTORE: "Kembalikan ke peringkat",
  EXPORT_USERS: "Unduh data pengguna",
  EXPORT_ORDERS: "Unduh data pesanan",
  BULK_QUESTIONS: "Ubah banyak soal",
  REPLY_REPORT: "Balas laporan soal",
  REFUND_NOTE: "Catat pengembalian dana",
  SYNC_DATA: "Jalankan sinkron formasi",
  SEND_CAMPAIGN: "Kirim email ajakan",
  RANKING_MIN: "Ubah batas peringkat",
  SEND_NOTICE: "Kirim pemberitahuan",
  DELETE_NOTICE: "Tarik pemberitahuan",
};
