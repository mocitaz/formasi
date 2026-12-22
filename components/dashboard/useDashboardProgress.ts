import { nextTryout } from "./recommendation";
import type { AttemptRecord } from "@/lib/tryout/runtime";
import type { DashboardPackageItem, PackageStats } from "@/components/dashboard/types";
import type { SessionUser } from "@/lib/auth/session";
import { useMemo } from "react";

export function useDashboardProgress(
  userAttempts: AttemptRecord[],
  packages: DashboardPackageItem[],
  jalur: SessionUser["jalurKebutuhan"],
  selectedTrendIdx: number | null,
) {
  // Analitik performa (pisahkan SKD Full CAT 110 soal dari Diagnostik 30 soal & SKB)
  const skdAttempts = useMemo(
    () => userAttempts.filter((a) => !a.packageSlug.toLowerCase().includes("skb")),
    [userAttempts],
  );
  const fullSkdAttempts = useMemo(
    () => skdAttempts.filter((a) => !a.packageSlug.toLowerCase().includes("diagnostik")),
    [skdAttempts],
  );
  const scoredPool = fullSkdAttempts.length > 0 ? fullSkdAttempts : skdAttempts.length > 0 ? skdAttempts : userAttempts;
  const bestScore = useMemo(
    () => (scoredPool.length ? Math.max(...scoredPool.map((a) => a.scoreTotal)) : 0),
    [scoredPool],
  );
  const bestPassed = useMemo(() => userAttempts.some((a) => a.passedPg), [userAttempts]);
  const trendPoints = useMemo(() => [...scoredPool].slice(0, 8).reverse(), [scoredPool]);

  const latestSkd = fullSkdAttempts[0] ?? skdAttempts[0] ?? null;
  const subtestChecks = useMemo(() => {
    const twk = latestSkd?.scoreTwk ?? 0;
    const tiu = latestSkd?.scoreTiu ?? 0;
    const tkp = latestSkd?.scoreTkp ?? 0;
    const total = latestSkd?.scoreTotal ?? twk + tiu + tkp;
    if (jalur === "CUMLAUDE" || jalur === "DIASPORA") {
      return [
        { code: "TOTAL", label: "Kumulatif SKD", score: total, pg: 311, max: 550, ok: total >= 311 },
        { code: "TIU", label: "Intelegensia Umum", score: tiu, pg: 85, max: 175, ok: tiu >= 85 },
        { code: "TKP", label: "Karakteristik Pribadi", score: tkp, pg: 0, max: 225, ok: true },
      ];
    }
    if (jalur === "DISABILITAS" || jalur === "PAPUA") {
      return [
        { code: "TOTAL", label: "Kumulatif SKD", score: total, pg: 286, max: 550, ok: total >= 286 },
        { code: "TIU", label: "Intelegensia Umum", score: tiu, pg: 60, max: 175, ok: tiu >= 60 },
        { code: "TKP", label: "Karakteristik Pribadi", score: tkp, pg: 0, max: 225, ok: true },
      ];
    }
    return [
      { code: "TWK", label: "Wawasan Kebangsaan", score: twk, pg: 65, max: 150, ok: twk >= 65 },
      { code: "TIU", label: "Intelegensia Umum", score: tiu, pg: 80, max: 175, ok: tiu >= 80 },
      { code: "TKP", label: "Karakteristik Pribadi", score: tkp, pg: 166, max: 225, ok: tkp >= 166 },
    ];
  }, [latestSkd, jalur]);
  const subtestPassedCount = latestSkd ? subtestChecks.filter((s) => s.ok).length : 0;

  // Per-package stats
  const pkgStats = useMemo(() => {
    const map: PackageStats = new Map();
    for (const a of userAttempts) {
      const cur = map.get(a.packageSlug);
      if (!cur) {
        map.set(a.packageSlug, { count: 1, best: a.scoreTotal, passed: a.passedPg, latestId: a.id });
      } else {
        cur.count += 1;
        if (a.scoreTotal > cur.best) cur.best = a.scoreTotal;
        if (a.passedPg) cur.passed = true;
      }
    }
    return map;
  }, [userAttempts]);

  // Ringkasan tren untuk grafik kolom interaktif Perkembangan Skor
  const trendSummary = useMemo(() => {
    const scores = trendPoints.map((a) => a.scoreTotal);
    const avg = scores.length ? Math.round(scores.reduce((s, v) => s + v, 0) / scores.length) : 0;
    const max = scores.length ? Math.max(...scores) : 0;
    const delta =
      scores.length >= 2 ? scores[scores.length - 1] - scores[scores.length - 2] : null;
    return { avg, max, delta };
  }, [trendPoints]);

  const activeTrendAttempt =
    selectedTrendIdx !== null && trendPoints[selectedTrendIdx]
      ? trendPoints[selectedTrendIdx]
      : trendPoints[trendPoints.length - 1] ?? null;

  const nextTryoutPkg = useMemo(() => nextTryout(packages, pkgStats), [packages, pkgStats]);

  return {
    bestScore, bestPassed, trendPoints, latestSkd, subtestChecks, subtestPassedCount,
    pkgStats, trendSummary, activeTrendAttempt, nextTryoutPkg,
  };
}
