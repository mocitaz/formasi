export const STEPS = [
  ["landing_view", "Kunjungan"],
  ["formasi_search", "Cari formasi"],
  ["formasi_detail_view", "Buka pratinjau formasi"],
  ["registration_completed", "Daftar"],
  ["free_tryout_started", "Mulai tryout gratis"],
  ["free_tryout_completed", "Selesai tryout"],
  ["score_report_viewed", "Lihat hasil"],
  ["pricing_viewed", "Lihat harga"],
  ["checkout_created", "Buat pesanan"],
  ["payment_success", "Lunas"],
] as const;

export type Ratio = { converted: number; eligible: number };
export type ConversionSummary = {
  steps: number[];
  registration: Ratio;
  tryout: Ratio;
  completion: Ratio;
  paid: Ratio;
  abandonment: Ratio;
  retention: (Ratio & { day: number })[];
  channels: { channel: string; orders: number; revenue: number }[];
};
