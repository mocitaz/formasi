import type { SessionUser } from "@/lib/auth/session";

export const TIER_META: Record<SessionUser["activeTier"], { label: string; short: string; desc: string; perks: string[] }> = {
  FREE: {
    label: "Starter (Gratis)",
    short: "Starter",
    desc: "Akses semua paket tryout SKD & SKB gratis, Buku Salah, dan pencarian Formasi CPNS.",
    perks: ["Semua Tryout SKD & SKB gratis", "Buku Salah & evaluasi subtopik", "Pencarian Formasi & Statistik"],
  },
  ECERAN: {
    label: "CASN Basic",
    short: "CASN Basic",
    desc: "Buka 2 paket SKD Premium dan 2 paket SKB Premium pilihanmu, lengkap dengan ranking dan rapor.",
    perks: ["2 Paket SKD Premium pilihanmu", "2 Paket SKB Premium pilihanmu", "Ranking, Rapor Permanen & Kartu Skor PNG"],
  },
  SKD_INTENSIF: {
    label: "CASN Pro 2026",
    short: "CASN Pro",
    desc: "Akses penuh seluruh paket Tryout SKD, 4 paket SKB Premium pilihanmu, dan Prediktor Zona Aman 3×.",
    perks: ["Semua Paket SKD Full CAT", "4 Paket SKB Premium pilihanmu", "Buku Salah & Prediktor Top 3× Kuota"],
  },
  ALL_ACCESS: {
    label: "All-Access CASN 2026",
    short: "All-Access",
    desc: "Akses penuh seluruh simulasi SKD Full CAT, SKB CAT lintas rumpun, Tryout Nasional, dan Kalkulator 40/60.",
    perks: ["Semua Paket SKD & SKB CAT", "Checklist SKB Non-CAT & 40/60", "Semua Tryout Nasional SKD"],
  },
};

export function fmtDateShort(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
  } catch {
    return iso.slice(0, 10);
  }
}

export function fmtDateCompact(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });
  } catch {
    return iso.slice(5, 10);
  }
}
