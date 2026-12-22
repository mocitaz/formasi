import type { Metadata } from "next";
import Link from "next/link";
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
import { getDataset } from "@/lib/data";
import { prettyJabatan } from "@/lib/normalize";
import { readBankStore } from "@/lib/tryout/bank";
import { publicPackages } from "@/lib/tryout/taxonomy";
import { getPackageAccessWithQuota } from "@/lib/tryout/access";
import { listAttemptsForUser } from "@/lib/tryout/attempts";
import { getAnnouncement } from "@/lib/tryout/growth";
import { listOrdersForUser } from "@/lib/tryout/orders";
import { getSeatStanding } from "@/lib/tryout/seat";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard Belajar",
  robots: { index: false, follow: false },
};

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#F8F9FA] px-4 py-12">
        <Link href="/" className="mb-6">
          <Logo />
        </Link>
        <div className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <span className="mx-auto inline-flex size-11 items-center justify-center rounded-xl bg-[#F4F4F6] text-[#0F172A]">
            <Lock aria-hidden className="size-5" />
          </span>
          <h1 className="mt-4 text-[19px] font-semibold tracking-[-0.025em] text-[#0F172A]">
            Masuk ke Dashboard Belajar
          </h1>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#64748B]">
            Pantau grafik perkembangan skor, kesiapan TWK/TIU/TKP, katalog tryout, rapor permanen, dan Target Formasi
            2026 dalam satu ruang kerja.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link
              href="/masuk?next=/dashboard"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#DC2626] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
            >
              Masuk <ArrowRight aria-hidden className="size-3.5" />
            </Link>
            <Link
              href="/daftar?next=/dashboard"
              className="inline-flex h-9 items-center rounded-lg border border-[#E5E7EB] bg-white px-4 text-[13px] font-semibold text-[#0F172A] transition-colors hover:bg-[#F3F4F6]"
            >
              Daftar Gratis
            </Link>
          </div>
        </div>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#64748B] hover:text-[#0F172A]"
        >
          <ArrowLeft aria-hidden className="size-3.5" /> Kembali ke Beranda
        </Link>
      </div>
    );
  }

  const [ds, bank, { canAccess, quota }, userAttempts, userOrders, announcement] = await Promise.all([
    getDataset(),
    readBankStore(),
    getPackageAccessWithQuota(user),
    listAttemptsForUser(user.email),
    listOrdersForUser(user.email, user.id),
    getAnnouncement(),
  ]);

  const instansiOptions: DashboardInstansiOption[] = ds.instansi.map((i) => ({
    slug: i.slug,
    nama: i.nama,
    singkatan: i.singkatan,
    logo: i.logo,
    totalKuota: i.totalKuota,
    jumlahFormasi: i.totalFormasi,
  }));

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
    }));

  const products: DashboardProductItem[] = bank.products
    .filter((p) => p.isActive)
    .map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      description: p.description,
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

  // Hitung info posisi kursi untuk targetFormasiId aktif (dipindahkan dari /dashboard/kursi-saya ke Profil & Target)
  const targetFormasi = user.targetFormasiId ? ds.byId.get(user.targetFormasiId) : undefined;
  const fullSkdIds = bank.packages
    .filter((p) => p.status === "PUBLISHED" && p.examType === "SKD" && p.questionIds.length >= 110)
    .map((p) => p.id);
  let seatInfo: DashboardSeatInfo | null = null;
  if (targetFormasi) {
    const standing = await getSeatStanding({
      email: user.email,
      formasiId: targetFormasi.id,
      quota: targetFormasi.jumlah,
      fullPackageIds: fullSkdIds,
    });
    seatInfo = {
      formasiId: targetFormasi.id,
      jabatan: prettyJabatan(targetFormasi.jabatan.nama),
      instansiSlug: targetFormasi.instansi.slug,
      instansiNama: targetFormasi.instansi.nama,
      lokasi: targetFormasi.lokasi.nama,
      kuota: targetFormasi.jumlah,
      gajiMin: targetFormasi.gaji.min,
      gajiMax: targetFormasi.gaji.max,
      standing,
    };
  }

  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh bg-[#F8F9FA]">
          <div className="hidden w-[252px] border-r border-[#E5E7EB] bg-white lg:block" />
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
        userAttempts={userAttempts}
        packageTitles={packageTitles}
        announcement={announcement}
        seatInfo={seatInfo}
      />
    </Suspense>
  );
}
