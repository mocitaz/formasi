"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { BarChart3, TrendingUp, Users } from "lucide-react";
import { useSlidingIndicator } from "./SlidingPill";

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
  const indicator = useSlidingIndicator(active);

  const switchTab = (next: TabKey) => {
    const params = new URLSearchParams(sp.toString());
    if (next === "pelamar") params.delete("tab");
    else params.set("tab", next);
    const qs = params.toString();
    router.replace(qs ? `/statistik?${qs}` : "/statistik", { scroll: false });
  };

  return (
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label="Kategori statistik"
        ref={indicator.containerRef}
        className="relative flex w-full max-w-full gap-1 overflow-x-auto rounded-2xl bg-[#F5F5F7] p-1 [scrollbar-width:none] sm:inline-flex sm:w-auto [&::-webkit-scrollbar]:hidden"
      >
        {indicator.style.ready && (
          <span
            aria-hidden
            className="sliding-pill pointer-events-none absolute left-0 top-0 rounded-xl bg-white shadow-2xs"
            style={{
              width: indicator.style.width,
              height: indicator.style.height,
              transform: `translate3d(${indicator.style.x}px, ${indicator.style.top}px, 0)`,
            }}
          />
        )}
        <button
          type="button"
          role="tab"
          ref={indicator.registerItem("pelamar")}
          aria-selected={active === "pelamar"}
          onClick={() => switchTab("pelamar")}
          className={`relative z-10 inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 text-[12.5px] font-semibold transition-colors sm:px-4 sm:text-[13px] ${
            active === "pelamar" ? "text-ink" : "text-muted hover:text-ink"
          }`}
        >
          <Users aria-hidden className={`size-3.5 ${active === "pelamar" ? "text-[#DC2626]" : "text-muted"}`} />
          <span>Pelamar &amp; Persaingan</span>
          <span className="rounded-md bg-[#F5F5F7] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-muted tabular-nums">
            {pelamarCount}
          </span>
        </button>
        <button
          type="button"
          role="tab"
          ref={indicator.registerItem("tren")}
          aria-selected={active === "tren"}
          onClick={() => switchTab("tren")}
          className={`relative z-10 inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 text-[12.5px] font-semibold transition-colors sm:px-4 sm:text-[13px] ${
            active === "tren" ? "text-ink" : "text-muted hover:text-ink"
          }`}
        >
          <TrendingUp aria-hidden className={`size-3.5 ${active === "tren" ? "text-[#DC2626]" : "text-muted"}`} />
          <span>Tren &amp; Peringkat</span>
          <span className="rounded-md bg-[#F5F5F7] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-muted tabular-nums">
            {trenCount} rilis
          </span>
        </button>
        <button
          type="button"
          role="tab"
          ref={indicator.registerItem("nasional")}
          aria-selected={active === "nasional"}
          onClick={() => switchTab("nasional")}
          className={`relative z-10 inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 text-[12.5px] font-semibold transition-colors sm:px-4 sm:text-[13px] ${
            active === "nasional" ? "text-ink" : "text-muted hover:text-ink"
          }`}
        >
          <BarChart3 aria-hidden className={`size-3.5 ${active === "nasional" ? "text-[#DC2626]" : "text-muted"}`} />
          <span>Gaji &amp; Kuota Nasional</span>
        </button>
      </div>

      <div key={active} className="animate-panel-enter">
        {active === "pelamar" ? pelamarPanel : active === "tren" ? trenPanel : nasionalPanel}
      </div>
    </div>
  );
}
