import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, FileCheck2 } from "lucide-react";
import { CatExamRoom } from "@/components/CatExamRoom";
import { TryoutLanding } from "@/components/TryoutLanding";
import { PACKAGE_COLOR } from "@/components/dashboard/PackageCard";
import { Composition, PackageHero, briefingPanel } from "@/components/exam/briefing";
import { getCurrentUser } from "@/lib/auth/session";
import { getDataset } from "@/lib/data";
import { nf } from "@/lib/format";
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
    const totalSoal = pkg.questionIds.length || (pkg.examType === "SKD" ? 110 : 100);
    const benefits = [
      "Simulasi CAT berwaktu sesuai standar BKN 2026",
      "Kunci jawaban & pembahasan lengkap seluruh soal",
      "Analisis kelemahan per subtes & Buku Salah otomatis",
      "Sertifikat hasil simulasi & Kartu Skor siap unduh",
    ];

    return (
      <div className="flex min-h-dvh flex-col bg-[#F7F9FC]">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-[1040px] items-center justify-between px-4 sm:px-6">
            <Link
              href="/tryout"
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12.5px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-ink"
            >
              <ArrowLeft aria-hidden className="size-3.5" />
              <span>Daftar Tryout</span>
            </Link>
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-slate-400">
              Simulasi CAT 2026
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1040px] flex-1 px-3 py-4 sm:px-6 sm:py-6">
          <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-4 sm:space-y-5">
              <PackageHero slug={pkg.slug} title={pkg.title} description={pkg.description} isSkb={pkg.examType === "SKB"}
                access={pkg.isScheduled ? "Nasional · Terkunci" : "Premium · Terkunci"} questionCount={totalSoal} minutes={pkg.durationMinutes} />
              <Composition questions={pkgQuestions} isSkb={pkg.examType === "SKB"} />
              <section className={briefingPanel}>
                <h2 className="text-base font-semibold tracking-tight">Termasuk dalam paket</h2>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {benefits.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 rounded-2xl bg-slate-50 p-3 text-[12.5px] leading-relaxed text-slate-600">
                      <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-maroon-600" /> {item}
                    </li>
                  ))}
                </ul>
              </section>
            </div>
            <aside className={`min-w-0 space-y-3 lg:sticky lg:top-20 ${briefingPanel}`}>
              <p className="text-xs text-slate-500">
                Masuk sebagai <strong className="font-semibold text-ink [overflow-wrap:anywhere]">{user.email}</strong> · {TIER_LABEL[user.activeTier]}
              </p>
                  {activeProducts.length > 0 ? (
                    <div>
                      <p className="text-base font-semibold tracking-tight">
                        Pilih paket akses
                      </p>
                      <div className="mt-2.5 space-y-2">
                        {activeProducts.map((prod) => (
                          <Link
                            key={prod.id}
                            href={`/checkout/${prod.slug}`}
                            className="group flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3 hover:bg-maroon-50"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-[13.5px] font-semibold text-ink transition-colors group-hover:text-maroon-600">
                                {prod.name}
                              </p>
                              <p className="text-[11.5px] text-muted">Aktif {prod.durationDays} hari</p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <span className="text-[14px] font-bold tabular-nums text-ink">
                                Rp{nf.format(prod.priceIdr)}
                              </span>
                              <ArrowRight
                                aria-hidden
                                className="size-3.5 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-maroon-600"
                              />
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : null}
              <Link href="/paket" className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-maroon-600 px-5 text-[13.5px] font-semibold text-white hover:bg-maroon-700">
                Bandingkan &amp; buka akses <ArrowRight aria-hidden className="size-4" />
              </Link>
              <p className="text-center text-[11.5px] text-muted">Akses otomatis aktif setelah pembayaran terverifikasi.</p>
            </aside>
          </div>
        </main>
      </div>
    );
  }

  // Aturan ketat: setiap paket tryout hanya dapat dikerjakan 1 kali untuk semua tipe akun
  if (existingAttempt) {
    const isSkbPkg = (existingAttempt.examType ?? pkg.examType) === "SKB" || (existingAttempt.scoreSkb ?? 0) > 0;
    const completedDate = new Date(existingAttempt.submittedAt).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Jakarta",
    });
    const maxTotal = Object.keys(existingAttempt.answers).length * 5 || (isSkbPkg ? 500 : 550);
    const displayTotal = isSkbPkg ? (existingAttempt.scoreSkb ?? existingAttempt.scoreTotal) : existingAttempt.scoreTotal;
    const totalPct = Math.min(100, Math.round((displayTotal / maxTotal) * 100));

    const subtestRows = [
      { code: "TWK", label: "Wawasan Kebangsaan", score: existingAttempt.scoreTwk, pg: 65, max: 150 },
      { code: "TIU", label: "Intelegensia Umum", score: existingAttempt.scoreTiu, pg: 80, max: 175 },
      { code: "TKP", label: "Karakteristik Pribadi", score: existingAttempt.scoreTkp, pg: 166, max: 225 },
    ];

    return (
      <div className="flex min-h-dvh flex-col bg-[#F7F9FC]">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-[1040px] items-center justify-between px-4 sm:px-6">
            <Link
              href="/tryout"
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12.5px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-ink"
            >
              <ArrowLeft aria-hidden className="size-3.5" />
              <span>Kembali ke Tryout</span>
            </Link>
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-slate-400">
              Hasil Simulasi CAT 2026
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[720px] flex-1 space-y-4 px-3 py-5 sm:px-6 sm:py-8">
          <section className={`rounded-[24px] bg-linear-to-br p-6 text-center text-white sm:p-8 ${PACKAGE_COLOR[isSkbPkg ? "SKB" : "SKD"]}`}>
            <span className="inline-block rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-900">
              {isSkbPkg ? "Sudah dikerjakan" : existingAttempt.passedPg ? "Lolos passing grade" : "Belum lolos passing grade"}
            </span>
            <h1 className="mt-3 text-lg leading-snug font-semibold tracking-tight sm:text-2xl">{pkg.title.replace(/\s*\(Gratis\)$/, "")}</h1>
            <p className="mt-1 text-xs text-white/70">Dikerjakan {completedDate}</p>
            <p className="mt-4 text-[64px] leading-none font-bold tracking-tight tabular-nums sm:text-[80px]">
              {displayTotal}<span className="ml-2 text-lg font-medium tracking-normal text-white/60">/ {maxTotal}</span>
            </p>
            <div aria-hidden className="mx-auto mt-4 h-2 max-w-xs overflow-hidden rounded-full bg-white/20">
              <div className="h-full rounded-full bg-white" style={{ width: `${totalPct}%` }} />
            </div>
          </section>

          {!isSkbPkg && (
            <dl className="grid grid-cols-3 gap-2 sm:gap-4">
              {subtestRows.map((st) => {
                const passed = st.score >= st.pg;
                return (
                  <div key={st.code} className="rounded-[20px] bg-white p-3 text-center shadow-[0_3px_18px_#401a2008] sm:p-4">
                    <dt className="text-xs font-semibold text-slate-500">{st.code}</dt>
                    <dd className="mt-1 text-2xl leading-tight font-bold tabular-nums sm:text-3xl">{st.score}</dd>
                    <dd className={`text-[11.5px] font-semibold ${passed ? "text-emerald-700" : "text-maroon-700"}`}>
                      {passed ? "Lolos PG" : `PG ${st.pg}`}
                    </dd>
                  </div>
                );
              })}
            </dl>
          )}

          <div className="space-y-2">
            <Link href={`/dashboard/riwayat/${existingAttempt.id}`} className="flex h-13 items-center justify-center gap-2 rounded-full bg-maroon-600 text-sm font-semibold text-white hover:bg-maroon-700">
              <FileCheck2 aria-hidden className="size-4" /> Lihat rapor &amp; pembahasan
            </Link>
            <Link href="/tryout" className="flex h-11 items-center justify-center rounded-full border border-slate-200 bg-white text-sm font-semibold text-ink hover:bg-slate-50">
              Pilih tryout lain
            </Link>
          </div>
          <p className="text-center text-xs text-muted">Setiap paket hanya dapat dikerjakan 1 kali supaya skornya valid.</p>
        </main>
      </div>
    );
  }

  // ZERO-LEAK: halaman ini hanya mengirim komposisi soal. Isi soal dikirim /api/tryout/start setelah peserta menekan Mulai.
  const [ds, outlineQuestions] = await Promise.all([
    getDataset(),
    session?.questionSetId && !session.submittedAt ? sessionQuestions(session) : pkgQuestions,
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
