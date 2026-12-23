import type { DashboardPackageItem, PackageStats } from "./types";

export function nextTryout(packages: DashboardPackageItem[], stats: PackageStats) {
  return packages.find(p => p.unlocked && p.questionCount > 0 && !p.isScheduled &&
    p.sessionExpiry === undefined && !stats.has(p.slug)) ?? null;
}

export function isStandardSkd(attempt: { examType?: string; packageSlug: string; answers: object }) {
  const skd = attempt.examType ? attempt.examType === "SKD" : !/skb|diagnostik/i.test(attempt.packageSlug);
  return skd && Object.keys(attempt.answers).length === 110;
}
