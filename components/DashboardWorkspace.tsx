"use client";

import Link from "next/link";
import type { NoticeFeed } from "@/lib/tryout/notifications";
import type {
  TabId,
  DashboardInstansiOption,
  DashboardProdiOption,
  DashboardPackageItem,
  DashboardProductItem,
  DashboardSeatInfo,
  PackageFilter,
  HistoryFilter,
  OrderFilter,
} from "@/components/dashboard/types";
import type { SessionUser } from "@/lib/auth/session";
import type { SandboxOrder, AttemptRecord } from "@/lib/tryout/runtime";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import { sendInteraction } from "@/lib/analytics/browser";
import { LogoutDialog } from "./dashboard/LogoutDialog";
import { useShortlist } from "@/lib/shortlist";
import type { DailyStreakData } from "@/components/InteractiveDrill";
import { computeDailyStreak } from "@/lib/tryout/streak";
import { TIER_META } from "@/components/dashboard/format";
import { useDashboardProgress } from "@/components/dashboard/useDashboardProgress";
import { DashboardHome } from "./dashboard/DashboardHome";
import { DashboardTarget } from "./dashboard/DashboardTarget";
import { DashboardFrame } from "./dashboard/DashboardFrame";
import type { PackageQuota } from "@/lib/tryout/quota";
import { TryoutCatalog } from "@/components/dashboard/TryoutCatalog";
import { AttemptHistory } from "@/components/dashboard/AttemptHistory";
import { TersimpanPage } from "@/components/TersimpanPage";
import { BandingkanPage } from "@/components/BandingkanPage";
import { BillingPanel } from "@/components/dashboard/BillingPanel";
import { DashboardProfileHub } from "@/components/DashboardProfileHub";

export type {
  DashboardInstansiOption,
  DashboardPackageItem,
  DashboardProductItem,
  DashboardSeatInfo,
  DashboardProdiOption,
} from "@/components/dashboard/types";

const VALID_TABS: TabId[] = [
  "ringkasan",
  "tryout",
  "riwayat",
  "buku-salah",
  "tersimpan",
  "bandingkan",
  "transaksi",
  "profil",
  "target",
];
const STREAK_KEY_PREFIX = "formasi_daily_streak_v1";

export function DashboardWorkspace({
  user,
  instansiOptions,
  prodiOptions,
  packages,
  quota,
  products,
  userOrders,
  userAttempts,
  packageTitles,
  notices,
  seatInfo = null,
}: {
  user: SessionUser;
  instansiOptions: DashboardInstansiOption[];
  prodiOptions: DashboardProdiOption[];
  packages: DashboardPackageItem[];
  quota: PackageQuota;
  products: DashboardProductItem[];
  userOrders: SandboxOrder[];
  userAttempts: AttemptRecord[];
  packageTitles: Record<string, string>;
  notices: NoticeFeed;
  seatInfo?: DashboardSeatInfo | null;
}) {
  const router = useRouter();
  const sp = useSearchParams();
  const tabParam = sp.get("tab") as TabId | null;
  const activeTab: TabId = tabParam === "buku-salah" ? "tryout"
    : tabParam && VALID_TABS.includes(tabParam) ? tabParam : "ringkasan";
  const notebookOpen = tabParam === "buku-salah" || sp.get("section") === "buku-salah";
  useEffect(() => {
    if (activeTab === "transaksi") sendInteraction("pricing_viewed");
  }, [activeTab]);
  const sectionParam = sp.get("section");
  const profileSection: "biodata" | "preferensi" | "keamanan" =
    sectionParam === "preferensi" || sectionParam === "keamanan"
      ? sectionParam
      : "biodata";

  const emailLower = user.email.toLowerCase();
  const { saved: savedIds, compare: compareIds } = useShortlist(emailLower);
  const [selectedTrendIdx, setSelectedTrendIdx] = useState<number | null>(null);

  // Streak state (dihitung dari riwayat Tryout CAT nyata + fallback localStorage per akun)
  const [streak, setStreak] = useState<DailyStreakData>(() => computeDailyStreak(userAttempts));

  useEffect(() => {
    try {
      const raw = localStorage.getItem(`${STREAK_KEY_PREFIX}:${emailLower}`);
      const parsed = raw ? (JSON.parse(raw) as DailyStreakData) : null;
      setStreak(computeDailyStreak(userAttempts, parsed));
    } catch {
      setStreak(computeDailyStreak(userAttempts));
    }
  }, [emailLower, userAttempts]);

  // Filter Tryout, Riwayat & Transaksi
  const [pkgFilter, setPkgFilter] = useState<PackageFilter>("ALL");
  const [pkgQuery, setPkgQuery] = useState(sp.get("q") ?? "");
  const [histFilter, setHistFilter] = useState<HistoryFilter>("ALL");
  const [histQuery, setHistQuery] = useState("");
  const [orderFilter, setOrderFilter] = useState<OrderFilter>("ALL");

  // State profil sinkron untuk sidebar & ringkasan
  const [name, setName] = useState(user.name);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user.avatarUrl ?? null);
  const [jalur, setJalur] = useState<SessionUser["jalurKebutuhan"]>(user.jalurKebutuhan);

  const switchTab = (next: TabId) => {
    const url = next === "ringkasan" ? "/dashboard" : `/dashboard?tab=${next}`;
    router.push(url);
  };

  const selectedInstansi = instansiOptions.find((i) => i.slug === user.targetInstansiSlug);
  const tierMeta = TIER_META[user.activeTier];
  const progress = useDashboardProgress(userAttempts, packages, jalur, selectedTrendIdx);
  const { bestScore, pkgStats, trendSummary, nextTryoutPkg } = progress;
  const unlockedCount = useMemo(() => packages.filter((p) => p.unlocked).length, [packages]);
  const getOrderCheckoutHref = (o: SandboxOrder) => {
    const prod = o.snapshot?.product ?? products.find((p) => p.id === o.productId) ?? products.find((p) => p.tier === o.tier);
    const slug = prod?.slug ?? "eceran-tryout-akbar";
    return `/checkout/${encodeURIComponent(slug)}?order=${encodeURIComponent(o.orderCode)}`;
  };

  const [confirmLogout, setConfirmLogout] = useState(false);
  const sidebar = {
    activeTab,
    savedCount: savedIds.length,
    compareCount: compareIds.length,
    staff: user.role === "ADMIN" || user.role === "EDITOR",
    logout: () => setConfirmLogout(true),
  };

  return (
    <>
      <DashboardFrame sidebar={sidebar} name={name} avatarUrl={avatarUrl} tier={tierMeta.label}
        switchTab={switchTab} notices={notices}
        search={q => { setPkgQuery(q); setPkgFilter("ALL"); switchTab("tryout"); }}>
          {activeTab === "ringkasan" && (
            <DashboardHome firstName={name.trim().split(/\s+/)[0] || "Peserta"} email={emailLower} progress={progress}
              attempts={userAttempts} packages={packages} titles={packageTitles} streak={streak}
              seat={seatInfo} agency={selectedInstansi} selectTrend={setSelectedTrendIdx} />
          )}

          {/* ================= TAB 2: KATALOG TRYOUT ================= */}
          {activeTab === "tryout" && (
            <TryoutCatalog
              quota={quota}
              packages={packages}
              pkgFilter={pkgFilter}
              setPkgFilter={setPkgFilter}
              pkgQuery={pkgQuery}
              setPkgQuery={setPkgQuery}
              pkgStats={pkgStats}
              storageScope={emailLower}
              notebookOpen={notebookOpen}
              toggleNotebook={() => router.push(notebookOpen ? "/dashboard?tab=tryout" : "/dashboard?tab=tryout&section=buku-salah", { scroll: false })}
            />
          )}

          {/* ================= TAB 3: RIWAYAT & RAPOR ================= */}
          {activeTab === "riwayat" ? (
            <div className="space-y-4 sm:space-y-5">
              <AttemptHistory
                userAttempts={userAttempts}
                bestScore={bestScore}
                trendSummary={trendSummary}
                histFilter={histFilter}
                setHistFilter={setHistFilter}
                histQuery={histQuery}
                setHistQuery={setHistQuery}
                nextTryoutPkg={nextTryoutPkg}
                packageTitles={packageTitles}
              />
            </div>
          ) : null}

          {(activeTab === "tersimpan" || activeTab === "bandingkan") && (
            <div className="space-y-4 sm:space-y-5">
              <header className="flex flex-col justify-between gap-4 rounded-[18px] bg-maroon-600 bg-[url('/dashboard/civic-skyline.svg')] bg-size-[auto_100%] bg-right-bottom bg-no-repeat p-4 text-white sm:p-5 xl:flex-row xl:items-center">
                <div>
                  <h1 className="text-xl font-semibold tracking-tight sm:text-[24px]">
                    {activeTab === "tersimpan" ? "Formasi tersimpan" : "Bandingkan formasi"}
                  </h1>
                  <p className="mt-1 text-[13px] leading-5 text-maroon-50">
                    {activeTab === "tersimpan" ? "Tandai prioritas dan catat syarat penting." : "Cek kuota, gaji, dan syarat hingga 4 formasi."}
                  </p>
                </div>
                <nav aria-label="Pilihan formasi" className="grid grid-cols-2 gap-1 rounded-2xl bg-maroon-700/80 p-1 sm:w-fit">
                  {(["tersimpan", "bandingkan"] as const).map(id => (
                    <Link key={id} href={`/dashboard?tab=${id}`} aria-current={activeTab === id ? "page" : undefined}
                      className={`flex min-h-11 items-center justify-center gap-1 rounded-xl text-xs font-semibold sm:gap-2 sm:px-4 sm:text-sm ${activeTab === id ? "bg-white text-maroon-700" : "hover:bg-white/10"}`}>
                      {id === "tersimpan" ? "Tersimpan" : "Bandingkan"}
                      <span className="tabular-nums opacity-80">{id === "tersimpan" ? savedIds.length : compareIds.length}</span>
                    </Link>
                  ))}
                </nav>
              </header>
              {activeTab === "tersimpan" ? <TersimpanPage embedded userEmail={emailLower} /> : <BandingkanPage embedded userEmail={emailLower} />}
            </div>
          )}

          {/* ================= TAB 5: PAKET & TAGIHAN ================= */}
          {activeTab === "transaksi" ? (
            <div className="space-y-5">
              <BillingPanel
                unlockedCount={unlockedCount}
                totalPackages={packages.length}
                quota={quota}
                tierMeta={tierMeta}
                userOrders={userOrders}
                products={products}
                orderFilter={orderFilter}
                setOrderFilter={setOrderFilter}
                getOrderCheckoutHref={getOrderCheckoutHref}
              />
            </div>
          ) : null}

          {activeTab === "target" && (
            <DashboardTarget user={user} instansiOptions={instansiOptions} seatInfo={seatInfo} />
          )}

          {/* Profil peserta */}
          {activeTab === "profil" ? (
            <div className="space-y-4 sm:space-y-5">
              <DashboardProfileHub
                user={user}
                tierShort={tierMeta.short}
                tierLabel={tierMeta.label}
                prodiOptions={prodiOptions}
                initialSection={profileSection}
                onProfileUpdated={(patch) => {
                  if (patch.name !== undefined) setName(patch.name);
                  if (patch.avatarUrl !== undefined) setAvatarUrl(patch.avatarUrl);
                  if (patch.jalurKebutuhan !== undefined) setJalur(patch.jalurKebutuhan);
                }}
                onRequestLogout={() => setConfirmLogout(true)}
              />
            </div>
          ) : null}
      </DashboardFrame>
      {confirmLogout && (
        <LogoutDialog name={name} email={user.email} avatarUrl={avatarUrl}
          onDismiss={() => setConfirmLogout(false)} />
      )}
    </>
  );
}
