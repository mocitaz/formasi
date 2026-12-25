/** Dipakai server dan komponen klien, jadi tanpa impor server. */
export const ACTIVITY = {
  register: "Daftar",
  login: "Masuk",
  exam_start: "Mulai tryout",
  exam_submit: "Selesai tryout",
  formasi: "Buka formasi",
  order: "Pesanan",
  paid: "Pembayaran lunas",
  page: "Buka halaman",
} as const;
export type ActivityKind = keyof typeof ACTIVITY;

export type ActivityEntry = {
  id: string; at: string; kind: ActivityKind; userId: string | null; email: string | null; name: string | null;
  /** Kode acak per browser; bukan IP. */
  guest: string | null;
  detail: string; path: string | null;
};
