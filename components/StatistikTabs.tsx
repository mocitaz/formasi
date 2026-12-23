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
        className="relative grid grid-cols-3 w-full max-w-full gap-1 overflow-x-auto rounded-2xl bg-[#F5F5F7] p-1 [scrollbar-width:none] sm:inline-flex sm:w-auto [&::-webkit-scrollbar]:hidden"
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
          className={`relative z-10 inline-flex h-11 flex-col justify-center items-center gap-1 sm:h-9 sm:flex-row sm:gap-2 whitespace-nowrap rounded-xl text-xs font-semibold transition-colors sm:px-4 sm:text-[13px] ${
            active === "pelamar" ? "text-maroon-700" : "text-muted hover:text-ink"
          }`}
        >
          <Users aria-hidden className={`size-3.5 ${active === "pelamar" ? "text-maroon-600" : "text-muted"}`} />
          <span className="sm:hidden">Pelamar</span>
          <span className="hidden sm:inline">Pelamar &amp; Persaingan</span>
          <span className="hidden sm:inline rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums">
            {pelamarCount}
          </span>
        </button>
        <button
          type="button"
          role="tab"
          ref={indicator.registerItem("tren")}
          aria-selected={active === "tren"}
          onClick={() => switchTab("tren")}
          className={`relative z-10 inline-flex h-11 flex-col justify-center items-center gap-1 sm:h-9 sm:flex-row sm:gap-2 whitespace-nowrap rounded-xl text-xs font-semibold transition-colors sm:px-4 sm:text-[13px] ${
            active === "tren" ? "text-maroon-700" : "text-muted hover:text-ink"
          }`}
        >
          <TrendingUp aria-hidden className={`size-3.5 ${active === "tren" ? "text-maroon-600" : "text-muted"}`} />
          <span className="sm:hidden">Tren</span>
          <span className="hidden sm:inline">Tren &amp; Peringkat</span>
          <span className="hidden sm:inline rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums">
            {trenCount} rilis
          </span>
        </button>
        <button
          type="button"
          role="tab"
          ref={indicator.registerItem("nasional")}
          aria-selected={active === "nasional"}
          onClick={() => switchTab("nasional")}
          className={`relative z-10 inline-flex h-11 flex-col justify-center items-center gap-1 sm:h-9 sm:flex-row sm:gap-2 whitespace-nowrap rounded-xl text-xs font-semibold transition-colors sm:px-4 sm:text-[13px] ${
            active === "nasional" ? "text-maroon-700" : "text-muted hover:text-ink"
          }`}
        >
          <BarChart3 aria-hidden className={`size-3.5 ${active === "nasional" ? "text-maroon-600" : "text-muted"}`} />
          <span className="sm:hidden">Nasional</span>
          <span className="hidden sm:inline">Gaji &amp; Kuota Nasional</span>
        </button>
      </div>

      <div key={active} className="animate-panel-enter">
        {active === "pelamar" ? pelamarPanel : active === "tren" ? trenPanel : nasionalPanel}
      </div>
    </div>
  );
}
