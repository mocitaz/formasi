"use client";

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
import type { AttemptSummary } from "@/lib/tryout/attempt-summary";
import type { SandboxOrder } from "@/lib/tryout/runtime";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import { sendInteraction } from "@/lib/analytics/browser";
import { LogoutDialog } from "./dashboard/LogoutDialog";
import { premiumCounts } from "@/lib/tryout/offer";
import { useShortlist } from "@/lib/shortlist";
import type { PlanTopic } from "@/lib/tryout/plan";
import { TIER_META } from "@/components/dashboard/format";
import { useDashboardProgress } from "@/components/dashboard/useDashboardProgress";
import { DashboardHome } from "./dashboard/DashboardHome";
import { DashboardTarget } from "./dashboard/DashboardTarget";
import { DashboardFrame } from "./dashboard/DashboardFrame";
import { FormasiBanner, FormasiTabs } from "./dashboard/FormasiHeader";
import type { PackageQuota } from "@/lib/tryout/quota";
import { TryoutCatalog } from "@/components/dashboard/TryoutCatalog";
import { AttemptHistory } from "@/components/dashboard/AttemptHistory";
import { TersimpanPage } from "@/components/TersimpanPage";
import { BandingkanPage } from "@/components/BandingkanPage";
import { BillingPanel } from "@/components/dashboard/BillingPanel";
import { DashboardProfileHub } from "@/components/DashboardProfileHub";
import { WelcomeVoucherPopup } from "@/components/WelcomeVoucherPopup";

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

export function DashboardWorkspace({
  user,
  instansiOptions,
  prodiOptions,
  packages,
  quota,
  products,
  userOrders,
  welcomePromo,
  userAttempts,
  packageTitles,
  notices,
  seatInfo = null,
  topics = [],
}: {
  user: SessionUser;
  instansiOptions: DashboardInstansiOption[];
  prodiOptions: DashboardProdiOption[];
  packages: DashboardPackageItem[];
  quota: PackageQuota;
  products: DashboardProductItem[];
  userOrders: SandboxOrder[];
  welcomePromo: boolean;
  userAttempts: AttemptSummary[];
  packageTitles: Record<string, string>;
  notices: NoticeFeed;
  seatInfo?: DashboardSeatInfo | null;
  topics?: PlanTopic[];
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

  const formasiTabs = <FormasiTabs active={activeTab === "bandingkan" ? "bandingkan" : "tersimpan"} counts={{ tersimpan: savedIds.length, bandingkan: compareIds.length }} />;
  const [confirmLogout, setConfirmLogout] = useState(false);
  const sidebar = {
    activeTab,
    savedCount: savedIds.length,
    staff: user.role === "ADMIN" || user.role === "EDITOR",
    logout: () => setConfirmLogout(true),
  };

  return (
    <>
      <DashboardFrame sidebar={sidebar} name={name} avatarUrl={avatarUrl} tier={tierMeta.label}
        switchTab={switchTab} notices={notices}
        search={q => { setPkgQuery(q); setPkgFilter("ALL"); switchTab("tryout"); }}>
          {activeTab === "ringkasan" && (
            <DashboardHome firstName={name.trim().split(/\s+/)[0] || "Peserta"} progress={progress}
              attempts={userAttempts} packages={packages} titles={packageTitles} topics={topics}
              seat={seatInfo} agency={selectedInstansi} selectTrend={setSelectedTrendIdx} quota={quota} products={products} />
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
            <div className="space-y-4 sm:space-y-6">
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
            <div className="space-y-4 sm:space-y-6">
              <FormasiBanner />
              {activeTab === "tersimpan"
                ? <TersimpanPage userEmail={emailLower} tabs={formasiTabs} />
                : <BandingkanPage userEmail={emailLower} tabs={formasiTabs} />}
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
                premium={premiumCounts(packages)}
                firstBuyPromo={welcomePromo}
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
            <div className="space-y-4 sm:space-y-6">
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
      <WelcomeVoucherPopup eligible={welcomePromo} />
    </>
  );
}
