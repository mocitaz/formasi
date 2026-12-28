import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { CatExamRoom } from "@/components/CatExamRoom";
import { TryoutLanding } from "@/components/TryoutLanding";
import { Logo } from "@/components/Logo";
import { ResultSummary } from "@/components/exam/ResultSummary";
import { Composition, PackageHero, briefingHeading, briefingPanel } from "@/components/exam/briefing";
import { getCurrentUser } from "@/lib/auth/session";
import { getDataset } from "@/lib/data";
import { nf } from "@/lib/format";
import { firstBuyDiscount } from "@/lib/tryout/orders";
import { loadProOffer } from "@/lib/tryout/offer-server";
import { quotaForPackage } from "@/lib/tryout/quota";
import { getPackageAccessWithQuota } from "@/lib/tryout/access";
import { findExamSession, findUserAttemptForPackage } from "@/lib/tryout/attempts";
import { sessionQuestions } from "@/lib/tryout/question-versions";
import { readBankStore } from "@/lib/tryout/bank";
import { publicPackages, type BankQuestion, type TryoutPackage } from "@/lib/tryout/taxonomy";

const TIER_LABEL = { FREE: "Gratis", ECERAN: "CASN Basic", SKD_INTENSIF: "CASN Pro", ALL_ACCESS: "All-Access CASN" } as const;

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const { pkg } = await loadPackage(slug);
  if (!pkg) return { title: "Tryout tidak ditemukan", robots: { index: false } };
  const title = `${pkg.title}: ${pkg.questionIds.length} Soal CAT CPNS 2026`;
  return {
    title,
    description: pkg.description,
    alternates: { canonical: `/tryout/${pkg.slug}` },
    openGraph: { title, description: pkg.description, url: `/tryout/${pkg.slug}` },
  };
}

async function loadPackage(slug: string) {
  const store = await readBankStore();
  const packages = publicPackages(store);
  return { store, packages, pkg: packages.find((p) => p.slug === slug) };
}

function relatedPackages(all: TryoutPackage[], pkg: TryoutPackage): TryoutPackage[] {
  return all
    .filter((p) => p.id !== pkg.id)
    .sort((a, b) => Number(b.isFree) - Number(a.isFree) || Number(b.examType === pkg.examType) - Number(a.examType === pkg.examType))
    .slice(0, 6);
}

export default async function TryoutRoomPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [{ store, packages, pkg }, user] = await Promise.all([loadPackage(slug), getCurrentUser()]);
  if (!pkg) notFound();

  const qById = new Map(store.questions.map((q) => [q.id, q]));
  const pkgQuestions = pkg.questionIds.map((id) => qById.get(id)).filter((q): q is BankQuestion => Boolean(q));
  if (!user) return <TryoutLanding pkg={pkg} questions={pkgQuestions} related={relatedPackages(packages, pkg)} />;

  const [existingAttempt, session, { canAccess, quota }] = await Promise.all([
    findUserAttemptForPackage(user.email, pkg.id),
    findExamSession(user.email, pkg.id),
    getPackageAccessWithQuota(user),
  ]);

  // Paywall enforcement untuk paket berbayar
  if (!existingAttempt && !session && !canAccess(pkg)) {
    const unlocksPackage = (tier: string) => {
      if (pkg.examType === "SKB") return tier === "ECERAN" || tier === "SKD_INTENSIF" || tier === "ALL_ACCESS";
      return tier === "ECERAN" || tier === "SKD_INTENSIF" || tier === "ALL_ACCESS";
    };
    const activeProducts = [...store.products]
      .filter((p) => p.isActive && unlocksPackage(p.tier))
      .sort((a, b) => a.priceIdr - b.priceIdr);
    const discount = activeProducts.length > 0 ? await firstBuyDiscount(user, activeProducts[0].priceIdr) : null;
    const totalSoal = pkg.questionIds.length || (pkg.examType === "SKD" ? 110 : 100);

    return (
      <div className="flex min-h-dvh flex-col bg-white">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-[1040px] items-center justify-between px-4 sm:px-6">
            <Link
              href="/tryout"
              className="-ml-2.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12.5px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-ink"
            >
              <ArrowLeft aria-hidden className="size-3.5" />
              <span>Daftar Tryout</span>
            </Link>
          </div>
        </header>

        <div className="mx-auto w-full max-w-[1040px] flex-1 px-4 pt-7 pb-14 sm:px-6 sm:pt-12">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-16">
            <div className="min-w-0 space-y-8">
              <PackageHero slug={pkg.slug} title={pkg.title} description={pkg.description} isSkb={pkg.examType === "SKB"}
                access={pkg.isScheduled ? "Nasional · Terkunci" : "Premium · Terkunci"} questionCount={totalSoal} minutes={pkg.durationMinutes} />
              <Composition questions={pkgQuestions} isSkb={pkg.examType === "SKB"} />
            </div>
            <aside className={`min-w-0 lg:sticky lg:top-20 ${briefingPanel}`}>
              <h2 className={briefingHeading}>Buka akses paket ini</h2>
              <p className="mt-1 text-[12px] text-slate-500">Paketmu sekarang: {TIER_LABEL[user.activeTier]}</p>
              {activeProducts.length > 0 && (
                <ul className="mt-3 divide-y divide-slate-100 border-y border-slate-100">
                  {activeProducts.map((prod) => (
                    <li key={prod.id}>
                      <Link href={`/checkout/${prod.slug}`} className="group flex min-h-14 items-center gap-3 py-2">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13.5px] font-medium group-hover:text-maroon-700">{prod.name}</span>
                          <span className="block text-[12px] text-slate-500">Aktif {prod.durationDays} hari</span>
                        </span>
                        <span className="shrink-0 text-[13.5px] font-semibold tabular-nums">Rp{nf.format(prod.priceIdr)}</span>
                        <ArrowRight aria-hidden className="size-3.5 shrink-0 text-slate-400 group-hover:text-maroon-700" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              {discount && <p className="mt-3 text-[13px] font-semibold text-maroon-700">{discount.label} terpasang otomatis di checkout.</p>}
              <ul className="mt-4 space-y-2 text-[13px] leading-relaxed text-slate-600">
                {["Pembahasan di setiap soal", "Analisis per subtes dan Buku Salah", "Sertifikat dan kartu skor"].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <Check aria-hidden className="size-4 shrink-0 text-maroon-600" /> {item}
                  </li>
                ))}
              </ul>
              <Link href="/paket" className="mt-5 flex h-11 items-center justify-center rounded-full bg-maroon-600 text-[14px] font-semibold text-white hover:bg-maroon-700">
                Bandingkan paket
              </Link>
              <p className="mt-2.5 text-center text-[12px] text-slate-500">Akses aktif otomatis setelah pembayaran terverifikasi.</p>
            </aside>
          </div>
        </div>
      </div>
    );
  }

  // Aturan ketat: setiap paket tryout hanya dapat dikerjakan 1 kali untuk semua tipe akun
  if (existingAttempt) {
    return (
      <div className="flex min-h-dvh flex-col bg-white">
        <header className="border-b border-slate-200/80">
          <div className="mx-auto flex h-14 max-w-[1040px] items-center justify-between gap-3 px-4 sm:px-6">
            <Link href="/tryout" className="-ml-2.5 inline-flex min-h-10 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-ink">
              <ArrowLeft aria-hidden className="size-3.5" /> Daftar tryout
            </Link>
            <Logo size="sm" />
          </div>
        </header>
        <div className="mx-auto w-full max-w-[1040px] flex-1 px-4 pt-7 pb-14 sm:px-6 sm:pt-12">
          <ResultSummary attempt={existingAttempt} title={pkg.title}>
            <Link href={`/dashboard/riwayat/${existingAttempt.id}`} className="flex h-11 items-center justify-center rounded-full bg-maroon-600 text-[14px] font-semibold text-white hover:bg-maroon-700">
              Rapor dan pembahasan
            </Link>
            <Link href="/tryout" className="mt-2 flex min-h-10 items-center justify-center text-[13px] font-medium text-slate-600 hover:text-maroon-700">Pilih tryout lain</Link>
          </ResultSummary>
          <p className="mt-6 text-[12.5px] text-slate-500">Paket ini sudah kamu kerjakan. Setiap paket hanya bisa dikerjakan 1 kali supaya skornya valid.</p>
        </div>
      </div>
    );
  }

  // ZERO-LEAK: halaman ini hanya mengirim komposisi soal. Isi soal dikirim /api/tryout/start setelah peserta menekan Mulai.
  const [ds, outlineQuestions, proOffer] = await Promise.all([
    getDataset(),
    session?.questionSetId && !session.submittedAt ? sessionQuestions(session) : pkgQuestions,
    loadProOffer(user, store),
  ]);
  const { questionIds: _questionIds, ...pkgInfo } = pkg;
  void _questionIds;
  const instansiOptions = ds.instansi.map((i) => ({
    slug: i.slug,
    nama: i.nama,
    singkatan: i.singkatan,
    logo: i.logo,
  }));

  return (
    <CatExamRoom
      proOffer={proOffer}
      pkg={pkgInfo}
      quota={quotaForPackage(quota, pkg)}
      outline={outlineQuestions.map((q) => ({ category: q.category, subTopic: q.subTopic }))}
      activeSession={
        session && !session.submittedAt
          ? {
              answeredCount: Object.values(session.draft?.answers ?? {}).filter(a => a.selected).length,
              mode: session.mode,
              remainingSec: Math.max(
                0,
                session.durationSec - Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000),
              ),
            }
          : null
      }
      instansiOptions={instansiOptions}
      defaultUser={{
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
        jalur: user.jalurKebutuhan,
        instansiSlug: user.targetInstansiSlug ?? "",
      }}
    />
  );
}
