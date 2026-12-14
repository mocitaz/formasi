export type TabId = "overview" | "questions" | "review" | "packages" | "quality" | "analysis" | "orders" | "pricing" | "promo" | "users" | "analytics" | "audit";

/** Nama di alamat (`/admin?tab=…`), supaya halaman bisa dimuat ulang, ditandai, dan dikirim ke rekan. */
export const TAB_SLUG: Record<TabId, string> = {
  overview: "ringkasan",
  questions: "soal",
  review: "tinjauan",
  packages: "paket",
  quality: "laporan",
  analysis: "analisis",
  orders: "pesanan",
  pricing: "harga",
  promo: "promo",
  users: "pengguna",
  analytics: "pengunjung",
  audit: "riwayat",
};

export const ADMIN_ONLY: TabId[] = ["orders", "pricing", "promo", "users", "analytics", "audit"];

export function resolveTab(slug: string | null, isAdmin: boolean): TabId {
  const found = (Object.keys(TAB_SLUG) as TabId[]).find((t) => TAB_SLUG[t] === slug);
  return found && (isAdmin || !ADMIN_ONLY.includes(found)) ? found : "overview";
}
