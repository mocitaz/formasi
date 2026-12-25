export type TabId =
  | "overview"
  | "questions"
  | "review"
  | "packages"
  | "quality"
  | "analysis"
  | "sessions"
  | "orders"
  | "pricing"
  | "promo"
  | "users"
  | "analytics"
  | "seo"
  | "formasiRadar"
  | "chatInsights"
  | "emailCenter"
  | "audit"
  | "health"
  | "ranking"
  | "notices"
  | "activity";

/** Nama di alamat (`/admin?tab=…`), supaya halaman bisa dimuat ulang, ditandai, dan dikirim ke rekan. */
export const TAB_SLUG: Record<TabId, string> = {
  overview: "ringkasan",
  questions: "soal",
  review: "tinjauan",
  packages: "paket",
  quality: "laporan",
  analysis: "analisis",
  sessions: "sesi-tryout",
  orders: "pesanan",
  pricing: "harga",
  promo: "promo",
  users: "pengguna",
  analytics: "pengunjung",
  seo: "seo",
  formasiRadar: "formasi-sync",
  chatInsights: "chat-insights",
  emailCenter: "email",
  audit: "riwayat",
  health: "kesehatan",
  ranking: "peringkat",
  notices: "notifikasi",
  activity: "aktivitas",
};

export const ADMIN_ONLY: TabId[] = ["sessions", "orders", "pricing", "promo", "users", "analytics", "seo", "formasiRadar", "chatInsights", "emailCenter", "audit", "health", "ranking", "notices", "activity"];

export function resolveTab(slug: string | null, isAdmin: boolean): TabId {
  const found = (Object.keys(TAB_SLUG) as TabId[]).find((t) => TAB_SLUG[t] === slug);
  return found && (isAdmin || !ADMIN_ONLY.includes(found)) ? found : "overview";
}
