"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { BarChart3, TrendingUp, Users } from "lucide-react";

type TabKey = "pelamar" | "tren" | "nasional";

export function StatistikTabs({
  pelamarPanel,
  trenPanel,
  nasionalPanel,
  pelamarCount,
  trenCount,
}: {
  pelamarPanel: React.ReactNode;
  trenPanel: React.ReactNode;
  nasionalPanel: React.ReactNode;
  pelamarCount: number;
  trenCount: number;
}) {
  const router = useRouter();
  const sp = useSearchParams();
  const tabParam = sp.get("tab");
  const active: TabKey =
    tabParam === "nasional" ? "nasional" : tabParam === "tren" ? "tren" : "pelamar";

  const switchTab = (next: TabKey) => {
    const params = new URLSearchParams(sp.toString());
    if (next === "pelamar") params.delete("tab");
    else params.set("tab", next);
    const qs = params.toString();
    router.replace(qs ? `/statistik?${qs}` : "/statistik", { scroll: false });
  };

  return (
    <div className="space-y-6">
      <div role="tablist" aria-label="Kategori statistik" className="inline-flex flex-wrap gap-1 rounded-2xl bg-[#F5F5F7] p-1">
        <button
          type="button"
          role="tab"
          aria-selected={active === "pelamar"}
          onClick={() => switchTab("pelamar")}
          className={`inline-flex h-9 items-center gap-2 rounded-xl px-4 text-[13px] font-semibold transition-all ${
            active === "pelamar"
              ? "bg-white text-ink shadow-2xs"
              : "text-muted hover:text-ink"
          }`}
        >
          <Users aria-hidden className={`size-3.5 ${active === "pelamar" ? "text-[#DC2626]" : "text-muted"}`} />
          <span>Pelamar &amp; Persaingan</span>
          <span className="rounded-md bg-[#F5F5F7] px-1.5 py-0.5 text-[11px] font-semibold text-muted tabular-nums">
            {pelamarCount}
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={active === "tren"}
          onClick={() => switchTab("tren")}
          className={`inline-flex h-9 items-center gap-2 rounded-xl px-4 text-[13px] font-semibold transition-all ${
            active === "tren"
              ? "bg-white text-ink shadow-2xs"
              : "text-muted hover:text-ink"
          }`}
        >
          <TrendingUp aria-hidden className={`size-3.5 ${active === "tren" ? "text-[#DC2626]" : "text-muted"}`} />
          <span>Tren &amp; Peringkat</span>
          <span className="rounded-md bg-[#F5F5F7] px-1.5 py-0.5 text-[11px] font-semibold text-muted tabular-nums">
            {trenCount} rilis
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={active === "nasional"}
          onClick={() => switchTab("nasional")}
          className={`inline-flex h-9 items-center gap-2 rounded-xl px-4 text-[13px] font-semibold transition-all ${
            active === "nasional"
              ? "bg-white text-ink shadow-2xs"
              : "text-muted hover:text-ink"
          }`}
        >
          <BarChart3 aria-hidden className={`size-3.5 ${active === "nasional" ? "text-[#DC2626]" : "text-muted"}`} />
          <span>Gaji &amp; Kuota Nasional</span>
        </button>
      </div>

      <div key={active}>
        {active === "pelamar" ? pelamarPanel : active === "tren" ? trenPanel : nasionalPanel}
      </div>
    </div>
  );
}
