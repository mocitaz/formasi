import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { LockKeyhole, LockKeyholeOpen, X, Play, LayoutDashboard, History, Bookmark, UserCog } from "lucide-react";
import { DashboardSidebar } from "./DashboardSidebar";
import { DashboardTopbar } from "./DashboardTopbar";
import type { TabId } from "./types";

const SIDEBAR_LOCK = "formasi:sidebar:locked";

type Props = Pick<ComponentProps<typeof DashboardTopbar>, "name" | "avatarUrl" | "tier" | "notices" | "search"> & {
  sidebar: ComponentProps<typeof DashboardSidebar>;
  switchTab: (tab: TabId) => void;
  children: ReactNode;
};

export function DashboardFrame({ sidebar, name, avatarUrl, tier, notices, search, switchTab, children }: Props) {
  const { activeTab, savedCount } = sidebar;
  const drawer = useRef<HTMLDialogElement>(null);
  const [animate, setAnimate] = useState(false);
  const [locked, setLocked] = useState(true);
  const toggleLabel = locked ? "Buka kunci dan ringkas sidebar" : "Perluas dan kunci sidebar";
  const LockIcon = locked ? LockKeyhole : LockKeyholeOpen;

  function toggleLock() {
    setAnimate(true);
    setLocked(!locked);
    try { localStorage.setItem(SIDEBAR_LOCK, String(!locked)); } catch { /* Keep the in-memory choice. */ }
  }

  useLayoutEffect(() => {
    try { setLocked(localStorage.getItem(SIDEBAR_LOCK) !== "false"); } catch { /* Locked by default. */ }
  }, []);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const close = () => drawer.current?.close();
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, []);
  return (
    <div className="dashboard-theme flex min-h-dvh bg-surface text-slate-900">
      <aside className={`sticky top-0 z-[31] hidden h-dvh shrink-0 bg-white shadow-[1px_0_0_var(--color-slate-100)] lg:block ${animate ? "motion-safe:transition-[width] motion-safe:duration-300 motion-safe:ease-[cubic-bezier(.4,0,.2,1)]" : ""} ${locked ? "w-[216px]" : "w-[76px]"}`}>
        <div id="dashboard-sidebar" className="h-full">
          <DashboardSidebar {...sidebar} compact={!locked} />
        </div>
        <button type="button" onClick={toggleLock}
          aria-label={toggleLabel} title={toggleLabel} aria-expanded={locked} aria-controls="dashboard-sidebar"
          className="group absolute top-[30px] right-0 grid size-10 translate-x-1/2 -translate-y-1/2 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-maroon-600">
          <span className="grid size-7 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-xs transition-colors group-hover:border-maroon-200 group-hover:bg-maroon-50 group-hover:text-maroon-600">
            <LockIcon aria-hidden size={14} strokeWidth={2} className={locked ? "text-maroon-600" : ""} />
          </span>
        </button>
      </aside>
      <dialog ref={drawer} aria-label="Menu peserta" onClick={e => { if (e.target === e.currentTarget) drawer.current?.close(); }}
        className="mobile-drawer">
        <div className="relative h-full w-[280px] max-w-[88vw]">
          <button type="button" aria-label="Tutup menu" onClick={() => drawer.current?.close()} className="absolute right-3 top-[calc(.625rem+env(safe-area-inset-top))] grid size-11 place-items-center">
            <X size={20} />
          </button>
          <DashboardSidebar {...sidebar} close={() => drawer.current?.close()} />
        </div>
      </dialog>
      <div className="min-w-0 flex-1">
        <DashboardTopbar name={name} avatarUrl={avatarUrl} tier={tier}
          openMenu={() => drawer.current?.showModal()}
          notices={notices} search={search} />
        <div className="mx-auto w-full max-w-[1208px] space-y-5 px-4 pt-4 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-5 lg:px-6 lg:pt-6 lg:pb-12">
          {children}
        </div>
      </div>

      {/* Fixed Mobile Bottom Navigation Bar (5 Tujuan Inti) */}
      <nav
        aria-label="Navigasi bawah mobile"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-100 bg-white shadow-[0_-6px_24px_#401a2008] pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1.5 lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 px-1">
          {[
            {
              id: "ringkasan" as TabId,
              label: "Beranda",
              icon: LayoutDashboard,
              active: activeTab === "ringkasan",
            },
            {
              id: "tryout" as TabId,
              label: "Tryout",
              icon: Play,
              active: activeTab === "tryout",
            },
            {
              id: "riwayat" as TabId,
              label: "Riwayat",
              icon: History,
              active: activeTab === "riwayat",
            },
            {
              id: "tersimpan" as TabId,
              label: "Formasi",
              icon: Bookmark,
              active: activeTab === "tersimpan" || activeTab === "bandingkan" || activeTab === "target",
              badge: savedCount,
            },
            {
              id: "profil" as TabId,
              label: "Akun",
              icon: UserCog,
              active: activeTab === "profil" || activeTab === "transaksi",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id)}
                aria-current={item.active ? "page" : undefined}
                className={`relative flex flex-col items-center justify-center gap-1 py-1 min-h-12 text-[11px] font-medium transition-colors ${
                  item.active ? "text-maroon-600 font-semibold before:absolute before:-top-1.5 before:h-[3px] before:w-7 before:rounded-b before:bg-maroon-600" : "text-slate-500 hover:text-ink"
                }`}
              >
                <span className="relative inline-flex">
                  <Icon aria-hidden className="size-5" strokeWidth={item.active ? 2.4 : 1.7} />
                  {item.badge ? (
                    <span className="absolute -right-2 -top-1 inline-flex min-w-[14px] items-center justify-center rounded-full bg-maroon-600 px-1 text-[9px] font-bold leading-tight text-white tabular-nums">
                      {item.badge > 9 ? "9+" : item.badge}
                    </span>
                  ) : null}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

    </div>
  );
}
