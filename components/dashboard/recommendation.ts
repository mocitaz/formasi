import type { DashboardPackageItem, PackageStats } from "./types";

export function nextTryout(packages: DashboardPackageItem[], stats: PackageStats) {
  let firstOpen: DashboardPackageItem | undefined;
  for (const pkg of packages) {
    if (!pkg.unlocked || !(pkg.questionCount > 0)) continue;
    firstOpen ??= pkg;
    if (!stats.has(pkg.slug)) return pkg;
  }
  return firstOpen ?? packages[0] ?? null;
}
