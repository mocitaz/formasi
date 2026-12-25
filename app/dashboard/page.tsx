import { buildNoticeFeed } from "@/lib/tryout/notifications";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, ArrowRight, Lock } from "lucide-react";
import {
  DashboardWorkspace,
  type DashboardInstansiOption,
  type DashboardPackageItem,
  type DashboardProdiOption,
  type DashboardProductItem,
  type DashboardSeatInfo,
} from "@/components/DashboardWorkspace";
import { Logo } from "@/components/Logo";
import { getCurrentUser } from "@/lib/auth/session";
import { getPrediksiFormasi } from "@/lib/prediksi-formasi";
import { getDataset } from "@/lib/data";
import { prettyJabatan } from "@/lib/normalize";
import { readBankStore } from "@/lib/tryout/bank";
import { publicPackages } from "@/lib/tryout/taxonomy";
import { getPackageAccessWithQuota } from "@/lib/tryout/access";
import { listAttemptsForUser, unfinishedPackages } from "@/lib/tryout/attempts";
import { findVoucherByCode, getAnnouncement } from "@/lib/tryout/growth";
import { broadcastsFor, listBroadcasts } from "@/lib/tryout/broadcasts";
import { summarizeAttempt } from "@/lib/tryout/attempt-summary";
import { listOrdersForUser, WELCOME_VOUCHER_CODE, welcomeVoucherLive } from "@/lib/tryout/orders";
import { computeUpgradePricing } from "@/lib/tryout/upgrade";
import { rankTopics } from "@/lib/tryout/plan";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard Belajar",
  robots: { index: false, follow: false },
};

export default async function DashboardPage({ searchParams }: {
  searchParams: Promise<{ tab?: string; section?: string }>;
}) {
  const { tab, section } = await searchParams;
  if (tab === "profil" && section === "target") redirect("/dashboard?tab=target");
  const next = tab === "target" ? "/dashboard?tab=target" : "/dashboard";
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="dashboard-theme flex min-h-dvh flex-col items-center justify-center bg-slate-50 px-4 py-12">
        <Link href="/" className="mb-6">
          <Logo />
        </Link>
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <span className="mx-auto inline-flex size-11 items-center justify-center rounded-xl bg-[#F4F4F6] text-slate-900">
            <Lock aria-hidden className="size-5" />
          </span>
          <h1 className="mt-4 text-[19px] font-semibold tracking-[-0.025em] text-slate-900">
            Masuk ke Dashboard Belajar
          </h1>
          <p className="mt-1.5 text-[13px] leading-relaxed text-slate-500">
            Pantau grafik perkembangan skor, kesiapan TWK/TIU/TKP, katalog tryout, rapor permanen, dan Target Formasi
            2026 dalam satu ruang kerja.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link
              href={{ pathname: "/masuk", query: { next } }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-maroon-600 px-4 text-[13px] font-semibold text-white transition-colors hover:bg-maroon-700"
            >
              Masuk <ArrowRight aria-hidden className="size-3.5" />
            </Link>
            <Link
              href={{ pathname: "/daftar", query: { next } }}
              className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-4 text-[13px] font-semibold text-slate-900 transition-colors hover:bg-slate-100"
            >
              Daftar Gratis
            </Link>
          </div>
        </div>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft aria-hidden className="size-3.5" /> Kembali ke Beranda
        </Link>
      </div>
    );
  }

  const [ds, bank, { canAccess, quota }, userAttempts, userOrders, announcement, sessions] = await Promise.all([
    getDataset(),
    readBankStore(),
    getPackageAccessWithQuota(user),
    listAttemptsForUser(user.email),
    listOrdersForUser(user.email, user.id),
    getAnnouncement(user.activeTier !== "FREE"),
    unfinishedPackages(user.email),
  ]);

  const instansiOptions: DashboardInstansiOption[] = ds.instansi.map((i) => ({
    slug: i.slug,
    nama: i.nama,
    singkatan: i.singkatan,
    logo: i.logo,
    totalKuota: i.totalKuota,
    jumlahFormasi: i.totalFormasi,
  }));

  const expiry = new Map(sessions.map(s => [s.packageId, s.expiresAt]));
  const packages: DashboardPackageItem[] = publicPackages(bank)
    .map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      description: p.description,
      examType: p.examType,
      durationMinutes: p.durationMinutes,
      questionCount: p.questionIds.length,
      isFree: p.isFree,
      isScheduled: p.isScheduled,
      unlocked: canAccess(p),
      sessionExpiry: expiry.get(p.id),
    }));

  const firstPurchase = user.activeTier === "FREE" && !userOrders.some((o) => o.status === "PAID");
  const welcomePromo = firstPurchase &&
    welcomeVoucherLive(await findVoucherByCode(WELCOME_VOUCHER_CODE), bank.products.filter((p) => p.isActive).map((p) => p.priceIdr));

  const products: DashboardProductItem[] = bank.products
    .filter((p) => p.isActive)
    .map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      description: p.description,
      pricing: computeUpgradePricing(user.activeTier, p, bank.products),
      priceIdr: p.priceIdr,
      strikePriceIdr: p.strikePriceIdr,
      durationDays: p.durationDays,
      tier: p.tier,
    }));

  const prodiOptions: DashboardProdiOption[] = [...ds.prodi]
    .filter((p) => p.jenjang !== "SLTA" && p.jenjang !== "LAINNYA")
    .sort((a, b) => b.totalKuota - a.totalKuota)
    .map((p) => ({
      jenjang: p.jenjang,
      label: p.label,
      nama: p.nama,
      totalKuota: p.totalKuota,
    }));

  const packageTitles: Record<string, string> = Object.fromEntries(bank.packages.filter((p) => p.status !== "DRAFT").map((p) => [p.slug, p.title]));

  const targetFormasi = user.targetFormasiId ? ds.byId.get(user.targetFormasiId) : undefined;
  let seatInfo: DashboardSeatInfo | null = null;
  if (targetFormasi) {
    seatInfo = {
      formasiId: targetFormasi.id,
      jabatan: prettyJabatan(targetFormasi.jabatan.nama),
      instansiSlug: targetFormasi.instansi.slug,
      instansiNama: targetFormasi.instansi.nama,
      lokasi: targetFormasi.lokasi.nama,
      kuota: targetFormasi.jumlah,
      gajiMin: targetFormasi.gaji.min,
      gajiMax: targetFormasi.gaji.max,
    };
    if (!tab || tab === "ringkasan" || tab === "target") {
      const { updatedLabel, estimasi, alternatif, instansi } = getPrediksiFormasi(ds, targetFormasi);
      const { totalKuota, pelamar, submit, rasio } = instansi;
      seatInfo.competition = { updatedLabel, estimasi, alternatif, instansi: { totalKuota, pelamar, submit, rasio } };
    }
  }

  return (
    <Suspense
      fallback={
        <div className="dashboard-theme flex min-h-dvh bg-slate-50">
          <div className="hidden w-[216px] bg-white lg:block" />
          <div className="flex-1 p-7">
            <div className="skeleton h-96 w-full rounded-xl" />
          </div>
        </div>
      }
    >
      <DashboardWorkspace
        user={user}
        instansiOptions={instansiOptions}
        prodiOptions={prodiOptions}
        packages={packages}
        quota={quota}
        products={products}
        userOrders={userOrders}
        welcomePromo={welcomePromo}
        userAttempts={userAttempts.map(summarizeAttempt)}
        packageTitles={packageTitles}
        notices={buildNoticeFeed({ user, announcement, broadcasts: broadcastsFor(await listBroadcasts(), { paid: user.activeTier !== "FREE", tried: userAttempts.length > 0 }), orders: userOrders, attempts: userAttempts, sessions, packages, products: bank.products })}
        seatInfo={seatInfo}
        topics={!tab || tab === "ringkasan"
          ? rankTopics(userAttempts, bank.questions).filter((t) => t.answered > 0)
          : []}
      />
    </Suspense>
  );
}
