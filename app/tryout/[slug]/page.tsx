import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, FileCheck2, Lock } from "lucide-react";
import { CatExamRoom } from "@/components/CatExamRoom";
import { TryoutLanding } from "@/components/TryoutLanding";
import { getCurrentUser } from "@/lib/auth/session";
import { getDataset } from "@/lib/data";
import { nf } from "@/lib/format";
import { getPackageAccess } from "@/lib/tryout/access";
import { findExamSession, findUserAttemptForPackage } from "@/lib/tryout/attempts";
import { readBankStore } from "@/lib/tryout/bank";
import type { BankQuestion, TryoutPackage } from "@/lib/tryout/taxonomy";

const TIER_LABEL = { FREE: "Gratis", ECERAN: "Tiket Tryout Nasional", SKD_INTENSIF: "SKD Intensif", ALL_ACCESS: "All-Access" } as const;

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
  const pkg = store.packages.find((p) => p.slug === slug && p.status === "PUBLISHED" && p.questionIds.length > 0);
  return { store, pkg };
}

function relatedPackages(all: TryoutPackage[], pkg: TryoutPackage): TryoutPackage[] {
  return all
    .filter((p) => p.id !== pkg.id && p.status === "PUBLISHED" && p.questionIds.length > 0)
    .sort((a, b) => Number(b.isFree) - Number(a.isFree) || Number(b.examType === pkg.examType) - Number(a.examType === pkg.examType))
    .slice(0, 6);
}

export default async function TryoutRoomPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [{ store, pkg }, user] = await Promise.all([loadPackage(slug), getCurrentUser()]);
  if (!pkg) notFound();

  const qById = new Map(store.questions.map((q) => [q.id, q]));
  const pkgQuestions = pkg.questionIds.map((id) => qById.get(id)).filter((q): q is BankQuestion => Boolean(q));
  if (!user) return <TryoutLanding pkg={pkg} questions={pkgQuestions} related={relatedPackages(store.packages, pkg)} />;

  const [existingAttempt, session, canAccess] = await Promise.all([
    findUserAttemptForPackage(user.email, pkg.id),
    findExamSession(user.email, pkg.id),
    getPackageAccess(user),
  ]);

  // Paywall enforcement untuk paket berbayar
  if (!existingAttempt && !session && !canAccess(pkg)) {
    const unlocksPackage = (tier: string) => {
      if (pkg.examType === "SKB") return tier === "ALL_ACCESS";
      if (pkg.isScheduled) return tier === "ECERAN" || tier === "SKD_INTENSIF" || tier === "ALL_ACCESS";
      return tier === "SKD_INTENSIF" || tier === "ALL_ACCESS";
    };
    const activeProducts = [...store.products]
      .filter((p) => p.isActive && unlocksPackage(p.tier))
      .sort((a, b) => a.priceIdr - b.priceIdr);
    const totalSoal = pkg.questionIds.length || (pkg.examType === "SKD" ? 110 : 100);
    const tipeLabel =
      pkg.examType === "SKB" ? "SKB CAT" : pkg.examType === "DRILL" ? "Drill Subtopik" : "SKD (TWK · TIU · TKP)";

    const benefits = [
      "Simulasi CAT berwaktu dengan sistem pemeringkatan Tie-Breaker",
      "Kunci jawaban & pembahasan lengkap seluruh nomor soal",
      "Peringkat nasional dan komparasi skor per instansi target",
      "Sertifikat hasil simulasi & Kartu Skor PNG siap unduh",
    ];

    return (
      <div className="flex min-h-dvh flex-col bg-[#F5F6F8]">
        <header className="sticky top-0 z-30 border-b border-[#E8E9EE] bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-[1040px] items-center justify-between px-4 sm:px-6">
            <Link
              href="/tryout"
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-ink"
            >
              <ArrowLeft aria-hidden className="size-3.5" />
              <span>Daftar Tryout</span>
            </Link>
            <span className="text-[12px] font-medium text-slate-400">Simulasi CAT Portal CPNS</span>
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
          <div className="w-full max-w-[920px] overflow-hidden rounded-[22px] border border-[#E5E7EB] bg-white shadow-[0_14px_40px_-28px_rgba(15,23,42,0.16)]">
            <div className="grid lg:grid-cols-12">
              {/* Kolom Kiri: Informasi Paket & Benefit */}
              <div className="p-6 sm:p-8 lg:col-span-7">
                <div className="flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[#DC2626]">
                  <Lock aria-hidden className="size-3.5" />
                  <span>Akses Paket Premium</span>
                  <span aria-hidden className="text-slate-300">·</span>
                  <span className="text-slate-500">
                    {pkg.isScheduled ? "Tryout Nasional" : pkg.examType}
                  </span>
                </div>

                <h1 className="mt-3 text-[22px] font-bold leading-snug tracking-[-0.03em] text-ink sm:text-[26px]">
                  {pkg.title}
                </h1>

                {pkg.description ? (
                  <p className="mt-2 text-[13.5px] leading-relaxed text-[#475569]">
                    {pkg.description}
                  </p>
                ) : null}

                {/* Spesifikasi Ringkas */}
                <div className="mt-6 grid grid-cols-2 gap-y-3 rounded-xl border border-[#EDEDF0] bg-[#FAFAFB] py-3 sm:grid-cols-3 sm:gap-y-0 sm:divide-x sm:divide-[#E8E9EE]">
                  <div className="border-r border-[#E8E9EE] px-3.5 sm:border-r-0">
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted">Jumlah Soal</p>
                    <p className="mt-0.5 text-[14.5px] font-bold tabular-nums text-ink">{totalSoal} Soal</p>
                  </div>
                  <div className="px-3.5">
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted">Durasi</p>
                    <p className="mt-0.5 text-[14.5px] font-bold tabular-nums text-ink">{pkg.durationMinutes} Menit</p>
                  </div>
                  <div className="col-span-2 border-t border-[#E8E9EE] px-3.5 pt-2.5 sm:col-span-1 sm:border-t-0 sm:pt-0">
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted">Format</p>
                    <p className="mt-0.5 truncate text-[13.5px] font-semibold text-ink">{tipeLabel}</p>
                  </div>
                </div>

                {/* Fasilitas yang Terbuka */}
                <div className="mt-6">
                  <p className="text-[11.5px] font-semibold uppercase tracking-[0.07em] text-muted">
                    Termasuk dalam paket ini
                  </p>
                  <ul className="mt-3 space-y-2.5">
                    {benefits.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-[13px] leading-relaxed text-[#334155]">
                        <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-[#DC2626]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Kolom Kanan: Status Akun & Pilihan Buka Akses */}
              <div className="flex flex-col justify-between border-t border-[#EDEDF0] bg-[#FAFAFB] p-6 sm:p-8 lg:col-span-5 lg:border-l lg:border-t-0">
                <div>
                  <div className="rounded-xl border border-[#E8E9EE] bg-white px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                        Status Akun
                      </span>
                      <span className="rounded-md bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-semibold text-[#475569]">
                        {TIER_LABEL[user.activeTier]}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-[13px] font-medium text-ink" title={user.email}>
                      {user.email}
                    </p>
                  </div>

                  {activeProducts.length > 0 ? (
                    <div className="mt-5">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.07em] text-muted">
                        Pilih Paket untuk Membuka Akses
                      </p>
                      <div className="mt-2.5 space-y-2">
                        {activeProducts.map((prod) => (
                          <Link
                            key={prod.id}
                            href={`/checkout/${prod.slug}`}
                            className="group flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 transition-colors hover:border-[#DC2626]/40 hover:bg-red-50/20"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-semibold text-ink group-hover:text-[#DC2626]">
                                {prod.name}
                              </p>
                              <p className="text-[11.5px] text-muted">Aktif {prod.durationDays} hari</p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <span className="text-[13.5px] font-bold tabular-nums text-ink">
                                Rp{nf.format(prod.priceIdr)}
                              </span>
                              <ArrowRight
                                aria-hidden
                                className="size-3.5 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#DC2626]"
                              />
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="mt-6 space-y-2.5 pt-2">
                  <Link
                    href="/paket"
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
                  >
                    Bandingkan &amp; Buka Akses
                    <ArrowRight aria-hidden className="size-4" />
                  </Link>
                  <Link
                    href="/tryout"
                    className="inline-flex h-10 w-full items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-5 text-[13px] font-semibold text-[#334155] transition-colors hover:bg-[#F8FAFC]"
                  >
                    Kembali ke Daftar Tryout
                  </Link>
                  <p className="pt-1 text-center text-[11.5px] text-muted">
                    Akses otomatis aktif setelah pembayaran terverifikasi.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Aturan ketat: setiap paket tryout hanya dapat dikerjakan 1 kali untuk semua tipe akun
  if (existingAttempt) {
    const isSkbPkg = pkg.examType === "SKB" || (existingAttempt.scoreSkb ?? 0) > 0;
    const completedDate = new Date(existingAttempt.submittedAt).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Jakarta",
    });
    return (
      <div className="flex min-h-dvh flex-col bg-[#F3F5F9]">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-[1160px] items-center justify-between px-4 sm:px-6">
            <Link
              href="/tryout"
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12.5px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-ink"
            >
              <ArrowLeft aria-hidden className="size-3.5" />
              <span>Kembali ke Tryout</span>
            </Link>
            <span className="text-[12px] font-semibold text-slate-400">Simulasi CAT Portal CPNS</span>
          </div>
        </header>
        <div className="flex flex-1 items-center justify-center px-4 py-12">
          <div className="w-full max-w-lg rounded-[28px] border border-slate-200/80 bg-white p-8 text-center shadow-[0_20px_50px_-30px_rgba(15,23,42,0.18)]">
            <span className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 aria-hidden className="size-7" />
            </span>
            <p className="mt-4 text-[11.5px] font-bold uppercase tracking-wider text-emerald-700">
              Tryout Sudah Diselesaikan
            </p>
            <h1 className="mt-1.5 text-[21px] font-semibold tracking-[-0.03em] text-ink">{pkg.title}</h1>
            <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
              Anda sudah menyelesaikan paket tryout ini pada <strong className="text-ink">{completedDate}</strong>. Setiap paket tryout hanya dapat dikerjakan <strong>1 kali</strong> untuk menjaga validitas skor dan peringkat.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2.5 rounded-2xl bg-[#F8FAFC] p-4 text-left ring-1 ring-slate-200/80 sm:grid-cols-4">
              {isSkbPkg ? (
                <>
                  <div className="col-span-2">
                    <p className="text-[11px] font-semibold text-slate-400">SKOR SKB CAT</p>
                    <p className="mt-0.5 text-[22px] font-bold text-ink tabular-nums">
                      {existingAttempt.scoreSkb ?? existingAttempt.scoreTotal}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-[11px] font-semibold text-slate-400">STATUS</p>
                    <p className="mt-1 text-[13px] font-bold text-emerald-700">Selesai SKB</p>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <p className="text-[11px] font-semibold text-slate-400">TWK</p>
                    <p className="mt-0.5 text-[20px] font-bold text-ink tabular-nums">{existingAttempt.scoreTwk}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-slate-400">TIU</p>
                    <p className="mt-0.5 text-[20px] font-bold text-ink tabular-nums">{existingAttempt.scoreTiu}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-slate-400">TKP</p>
                    <p className="mt-0.5 text-[20px] font-bold text-ink tabular-nums">{existingAttempt.scoreTkp}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-slate-400">TOTAL</p>
                    <p className="mt-0.5 text-[20px] font-bold text-[#DC2626] tabular-nums">{existingAttempt.scoreTotal}</p>
                  </div>
                </>
              )}
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <Link
                href={`/dashboard/riwayat/${existingAttempt.id}`}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#0F172A] px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#1E293B]"
              >
                <FileCheck2 aria-hidden className="size-4" /> Lihat Rapor &amp; Pembahasan
              </Link>
              <Link
                href="/tryout"
                className="inline-flex h-11 items-center rounded-xl bg-[#F5F5F7] px-5 text-[13.5px] font-semibold text-ink transition-colors hover:bg-[#EDEDF0]"
              >
                Pilih Tryout Lain
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ZERO-LEAK: halaman ini hanya mengirim komposisi soal. Isi soal dikirim /api/tryout/start setelah peserta menekan Mulai.
  const ds = await getDataset();
  const { questionIds: _questionIds, ...pkgInfo } = pkg;
  void _questionIds;
  const instansiOptions = ds.instansi.map((i) => ({
    slug: i.slug,
    nama: i.nama,
    singkatan: i.singkatan,
  }));

  return (
    <CatExamRoom
      pkg={pkgInfo}
      outline={pkgQuestions.map((q) => ({ category: q.category, subTopic: q.subTopic }))}
      activeSession={
        session && !session.submittedAt
          ? {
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
