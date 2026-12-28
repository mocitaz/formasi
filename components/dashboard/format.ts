import type { SessionUser } from "@/lib/auth/session";

export const TIER_META: Record<SessionUser["activeTier"], { label: string; short: string }> = {
  FREE: {
    label: "Starter (Gratis)",
    short: "Starter",
  },
  ECERAN: {
    label: "CASN Basic",
    short: "CASN Basic",
  },
  SKD_INTENSIF: {
    label: "CASN Pro 2026",
    short: "CASN Pro",
  },
  ALL_ACCESS: {
    label: "All-Access CASN 2026",
    short: "All-Access",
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
