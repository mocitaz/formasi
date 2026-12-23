import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, FileCheck2, Lock } from "lucide-react";
import { CatExamRoom } from "@/components/CatExamRoom";
import { TryoutLanding } from "@/components/TryoutLanding";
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

  const pkgIconSrc =
    pkg.examType === "SKB"
      ? "/tryout/icon-skb.webp"
      : pkg.isScheduled
        ? "/tryout/icon-nasional.webp"
        : pkg.isFree
          ? "/tryout/icon-starter.webp"
          : "/tryout/icon-hots.webp";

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
    const tipeLabel = pkg.examType === "SKB" ? "SKB CAT" : pkg.examType === "DRILL" ? "Mini-Drill" : "SKD CAT";
    const tipeSub = pkg.examType === "SKB" ? "Bobot 60%" : "TWK · TIU · TKP";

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

        <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
          <div className="w-full max-w-[940px] overflow-hidden rounded-[26px] border border-slate-200/85 bg-white shadow-[0_20px_50px_-32px_rgba(15,23,42,0.16)]">
            <div className="grid lg:grid-cols-12">
              {/* Kolom Kiri: Informasi Paket & Benefit */}
              <div className="p-6 sm:p-8 lg:col-span-7">
                <div className="flex items-start gap-4">
                  <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200/70 bg-slate-50 p-1.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={pkgIconSrc} alt="" width={48} height={48} className="size-full object-contain" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-maroon-600">
                      <Lock aria-hidden className="size-3" />
                      <span>Akses Premium</span>
                      <span aria-hidden className="text-slate-300">·</span>
                      <span className="text-slate-500">
                        {pkg.isScheduled ? "Tryout Nasional" : pkg.examType}
                      </span>
                    </div>
                    <h1 className="mt-1.5 text-[22px] font-semibold leading-snug tracking-[-0.03em] text-ink sm:text-[26px]">
                      {pkg.title}
                    </h1>
                  </div>
                </div>

                {pkg.description ? (
                  <p className="mt-4 text-[13.5px] leading-relaxed text-muted">
                    {pkg.description}
                  </p>
                ) : null}

                {/* Spesifikasi Ringkas — Tanpa Terpotong di Mobile & Desktop */}
                <dl className="mt-6 grid grid-cols-3 divide-x divide-slate-200/80 rounded-2xl border border-slate-200/80 bg-slate-50 py-3.5">
                  <div className="px-3 sm:px-4">
                    <dt className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.06em] text-muted sm:text-[10px] sm:tracking-[0.08em]">
                      Jumlah Soal
                    </dt>
                    <dd className="mt-1 font-mono text-[13.5px] font-bold tabular-nums text-ink sm:text-[15px]">
                      {totalSoal} Soal
                    </dd>
                  </div>
                  <div className="px-3 sm:px-4">
                    <dt className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.06em] text-muted sm:text-[10px] sm:tracking-[0.08em]">
                      Durasi
                    </dt>
                    <dd className="mt-1 font-mono text-[13.5px] font-bold tabular-nums text-ink sm:text-[15px]">
                      {pkg.durationMinutes} Menit
                    </dd>
                  </div>
                  <div className="px-3 sm:px-4">
                    <dt className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.06em] text-muted sm:text-[10px] sm:tracking-[0.08em]">
                      Format
                    </dt>
                    <dd className="mt-1 text-[13px] font-bold leading-tight text-ink sm:text-[14px]">
                      {tipeLabel}
                    </dd>
                    <dd className="mt-0.5 text-[10.5px] text-muted sm:text-[11px]">{tipeSub}</dd>
                  </div>
                </dl>

                {/* Fasilitas yang Terbuka */}
                <div className="mt-6">
                  <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
                    Termasuk dalam paket ini
                  </p>
                  <ul className="mt-3 space-y-2.5">
                    {benefits.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-[13px] leading-relaxed text-ink/80">
                        <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-maroon-600" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Kolom Kanan: Status Akun & Pilihan Buka Akses */}
              <div className="flex flex-col justify-between border-t border-slate-200/80 bg-slate-50 p-6 sm:p-8 lg:col-span-5 lg:border-l lg:border-t-0">
                <div>
                  <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted">
                        Status Akun
                      </span>
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                        {TIER_LABEL[user.activeTier]}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-[13px] font-semibold text-ink" title={user.email}>
                      {user.email}
                    </p>
                  </div>

                  {activeProducts.length > 0 ? (
                    <div className="mt-5">
                      <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted">
                        Pilih Paket Akses
                      </p>
                      <div className="mt-2.5 space-y-2">
                        {activeProducts.map((prod) => (
                          <Link
                            key={prod.id}
                            href={`/checkout/${prod.slug}`}
                            className="group flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 transition-all hover:border-maroon-600/45 hover:shadow-xs"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-[13.5px] font-semibold text-ink transition-colors group-hover:text-maroon-600">
                                {prod.name}
                              </p>
                              <p className="text-[11.5px] text-muted">Aktif {prod.durationDays} hari</p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <span className="font-mono text-[14px] font-bold tabular-nums text-ink">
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
                </div>

                <div className="mt-6 space-y-2.5 pt-2">
                  <Link
                    href="/paket"
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-maroon-600 px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-maroon-700"
                  >
                    Bandingkan &amp; Buka Akses
                    <ArrowRight aria-hidden className="size-4" />
                  </Link>
                  <Link
                    href="/tryout"
                    className="inline-flex h-10 w-full items-center justify-center rounded-full border border-slate-200 bg-white px-5 text-[13px] font-semibold text-ink transition-colors hover:bg-slate-50"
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

        <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
          <div className="w-full max-w-[740px] overflow-hidden rounded-[26px] border border-slate-200/85 bg-white shadow-[0_20px_50px_-32px_rgba(15,23,42,0.16)]">
            {/* Header Kartu Hasil */}
            <div
              className="border-b border-slate-200/75 px-6 py-6 sm:px-8"
              style={{
                background:
                  "radial-gradient(60% 100% at 95% 0%, rgba(248,229,229, 0.55) 0%, transparent 70%), linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 100%)",
              }}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="flex size-13 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200/70 bg-white p-1.5 shadow-2xs">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={pkgIconSrc} alt="" width={44} height={44} className="size-full object-contain" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em]">
                      <span className="inline-flex items-center gap-1 text-emerald-600">
                        <CheckCircle2 aria-hidden className="size-3.5" />
                        Selesai Dikerjakan
                      </span>
                      <span aria-hidden className="text-slate-300">·</span>
                      <span className="text-muted">{completedDate}</span>
                    </div>
                    <h1 className="mt-1 text-[21px] font-semibold tracking-[-0.03em] text-ink sm:text-[24px]">
                      {pkg.title}
                    </h1>
                  </div>
                </div>

                {!isSkbPkg && (
                  <span
                    className={`font-mono text-[11.5px] font-semibold uppercase tracking-[0.08em] ${
                      existingAttempt.passedPg ? "text-emerald-600" : "text-maroon-600"
                    }`}
                  >
                    {existingAttempt.passedPg ? "Lolos Passing Grade" : "Belum Memenuhi PG"}
                  </span>
                )}
              </div>
            </div>

            {/* Ringkasan Skor */}
            <div className="p-6 sm:p-8">
              {/* Total Skor Utama */}
              <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50 px-5 py-4">
                <div>
                  <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
                    {isSkbPkg ? "Skor Akhir SKB CAT" : "Total Skor SKD"}
                  </p>
                  <p className="mt-1 flex items-baseline gap-1.5 font-mono text-[32px] font-bold leading-none tracking-[-0.03em] text-ink tabular-nums">
                    <span>{displayTotal}</span>
                    <span className="text-[14px] font-medium text-muted">/ {maxTotal}</span>
                  </p>
                </div>
                <div className="w-full max-w-[240px]">
                  <div className="flex items-center justify-between text-[11.5px] text-muted">
                    <span>Capaian skor</span>
                    <span className="font-mono font-semibold text-ink tabular-nums">{totalPct}%</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                    <div
                      className={`h-full rounded-full ${existingAttempt.passedPg || isSkbPkg ? "bg-emerald-600" : "bg-maroon-600"}`}
                      style={{ width: `${Math.max(3, totalPct)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Rincian Subtes TWK / TIU / TKP */}
              {!isSkbPkg && (
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {subtestRows.map((st) => {
                    const passed = st.score >= st.pg;
                    const pct = Math.min(100, Math.round((st.score / st.max) * 100));
                    return (
                      <div key={st.code} className="rounded-2xl border border-slate-200/80 bg-white p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-ink">
                            {st.code}
                          </span>
                          <span
                            className={`text-[11px] font-semibold ${
                              passed ? "text-emerald-600" : "text-maroon-600"
                            }`}
                          >
                            {passed ? "Lolos PG" : `PG ${st.pg}`}
                          </span>
                        </div>
                        <p className="mt-2 font-mono text-[24px] font-bold leading-none text-ink tabular-nums">
                          {st.score}
                          <span className="ml-1 text-[12px] font-normal text-muted">/ {st.max}</span>
                        </p>
                        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${passed ? "bg-emerald-600" : "bg-slate-900"}`}
                            style={{ width: `${Math.max(3, pct)}%` }}
                          />
                        </div>
                        <p className="mt-2 text-[11px] text-muted">{st.label}</p>
                      </div>
                    );
                  })}
                </div>
              )}

              <p className="mt-5 text-[12.5px] leading-relaxed text-muted">
                Setiap paket hanya dapat dikerjakan <strong className="font-semibold text-ink">1 kali</strong> untuk menjaga validitas skor. Buka rapor untuk meninjau pembahasan lengkap seluruh nomor soal.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-5">
                <Link
                  href={`/dashboard/riwayat/${existingAttempt.id}`}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-maroon-600 px-6 text-[13.5px] font-semibold text-white transition-colors hover:bg-maroon-700"
                >
                  <FileCheck2 aria-hidden className="size-4" /> Lihat Rapor &amp; Pembahasan
                </Link>
                <Link
                  href="/tryout"
                  className="inline-flex h-11 items-center rounded-full border border-slate-200 bg-white px-5 text-[13.5px] font-semibold text-ink transition-colors hover:bg-slate-50"
                >
                  Pilih Tryout Lain
                </Link>
              </div>
            </div>
          </div>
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
