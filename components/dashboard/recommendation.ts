import type { DashboardPackageItem, PackageStats } from "./types";

export function nextTryout(packages: DashboardPackageItem[], stats: PackageStats) {
  return packages.find(p => p.unlocked && p.questionCount > 0 && !p.isScheduled &&
    p.sessionExpiry === undefined && !stats.has(p.slug)) ?? null;
}

export function isStandardSkd(attempt: { examType?: string; packageSlug: string; answers: object }) {
  const skd = attempt.examType ? attempt.examType === "SKD" : !/skb|diagnostik/i.test(attempt.packageSlug);
  return skd && Object.keys(attempt.answers).length === 110;
}

/** Paket yang cocok untuk menambal subtes terlemah, dikenali dari slug dan judulnya. */
const FOCUS: Record<string, RegExp> = { TIU: /figural|hots|tiu|penalaran/i, TKP: /tkp/i, TWK: /twk|kebangsaan/i };

/**
 * Isi rak "Tryout untukmu": paket yang bisa dikerjakan dulu, lalu paket terkunci (yang cocok dengan
 * subtes terlemah di depan). Paket terjadwal, yang sudah dikerjakan, dan yang sesinya berjalan tidak ikut.
 */
export function shelfPackages(packages: DashboardPackageItem[], stats: PackageStats, weakest?: string) {
  const fresh = packages.filter(p => p.questionCount > 0 && !p.isScheduled && p.sessionExpiry === undefined && !stats.has(p.slug));
  const match = weakest ? FOCUS[weakest] : undefined;
  const fits = (p: DashboardPackageItem) => Number(!!match?.test(`${p.slug} ${p.title}`));
  return {
    open: fresh.filter(p => p.unlocked),
    locked: fresh.filter(p => !p.unlocked).sort((a, b) => fits(b) - fits(a)),
  };
}
