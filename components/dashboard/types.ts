import type { PrediksiPersaingan } from "@/lib/prediksi/types";

export type DashboardInstansiOption = {
  slug: string;
  nama: string;
  singkatan: string;
  logo: string | null;
  totalKuota: number;
  jumlahFormasi: number;
};

export type DashboardPackageItem = {
  id: string;
  slug: string;
  title: string;
  description: string;
  examType: "SKD" | "SKB" | "DRILL";
  durationMinutes: number;
  questionCount: number;
  isFree: boolean;
  isScheduled: boolean;
  unlocked: boolean;
  sessionExpiry?: number;
};

export type DashboardProductItem = {
  pricing: import("@/lib/tryout/upgrade").UpgradePricing;
  id: string;
  slug: string;
  name: string;
  description: string;
  priceIdr: number;
  strikePriceIdr?: number;
  durationDays: number;
  tier: "ECERAN" | "SKD_INTENSIF" | "ALL_ACCESS";
};

export type DashboardSeatInfo = {
  formasiId: string;
  jabatan: string;
  instansiSlug: string;
  instansiNama: string;
  lokasi: string;
  kuota: number;
  gajiMin: number | null;
  gajiMax: number | null;
  competition?: Pick<PrediksiPersaingan, "updatedLabel" | "estimasi" | "alternatif"> & {
    instansi: Pick<PrediksiPersaingan["instansi"], "totalKuota" | "pelamar" | "submit" | "rasio">;
  };
};

export type DashboardProdiOption = {
  jenjang: string;
  label: string;
  nama: string;
  totalKuota: number;
};

export type TabId = "ringkasan" | "tryout" | "riwayat" | "buku-salah" | "tersimpan" | "bandingkan" | "transaksi" | "profil" | "target";

export type PackageFilter = "ALL" | "SKD" | "SKB" | "UNLOCKED" | "DONE";
export type HistoryFilter = "ALL" | "SKD" | "SKB" | "LOLOS";
export type OrderFilter = "ALL" | "PAID" | "PENDING";
export type TrendSummary = { avg: number; max: number; delta: number | null };
export type PackageStats = Map<string, { count: number; best: number; passed: boolean; latestId: string }>;
