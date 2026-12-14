import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  Clock,
  FileCheck2,
  HeartHandshake,
  Landmark,
  Lock,
  Play,
  Target,
} from "lucide-react";
import { PageBanner } from "@/components/PageBanner";
import { PageFaq, type FaqItem } from "@/components/PageFaq";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth/session";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { readBankStore } from "@/lib/tryout/bank";
import { publicPackages } from "@/lib/tryout/taxonomy";
import { getPackageAccess } from "@/lib/tryout/access";
import { listAttemptsForUser } from "@/lib/tryout/attempts";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tryout CAT CPNS 2026 Gratis (SKD & SKB)",
  description:
    "Simulasi Tryout CAT CPNS 2026 gratis (SKD 110 soal 100 menit & SKB) lengkap timer resmi, pembahasan 5→1, dan analisis kelemahan.",
  keywords: [
    "tryout CPNS 2026",
    "simulasi CAT CPNS 2026",
    "tryout SKD gratis 2026",
    "tryout SKB CPNS 2026",
    "passing grade SKD 2026",
  ],
  alternates: { canonical: "/tryout" },
};

const SKD_RULES = [
  {
    code: "TWK",
    full: "Tes Wawasan Kebangsaan",
    focus: "Nasionalisme, Integritas, Bela Negara, Pilar Negara, dan Bahasa Negara.",
    soal: 30,
    sharePct: 27,
    pg: 65,
    maxScore: 150,
    bobot: "Benar +5 · Salah 0",
    icon: Landmark,
    barClass: "bg-[#0F172A]",
  },
  {
    code: "TIU",
    full: "Tes Intelegensia Umum",
    focus: "Verbal (silogisme & analitis), numerik (berhitung & deret), serta figural.",
    soal: 35,
    sharePct: 32,
    pg: 80,
    maxScore: 175,
    bobot: "Benar +5 · Salah 0",
    icon: Brain,
    barClass: "bg-[#475569]",
  },
  {
    code: "TKP",
    full: "Tes Karakteristik Pribadi",
    focus: "Pelayanan publik, jejaring kerja, sosial budaya, TIK, profesionalisme, dan anti-radikalisme.",
    soal: 45,
    sharePct: 41,
    pg: 166,
    maxScore: 225,
    bobot: "Skala 1–5 · Kosong 0",
    icon: HeartHandshake,
    barClass: "bg-[#DC2626]",
  },
];

const TRYOUT_FAQ: FaqItem[] = [
  {
    q: "Apakah format soal dan waktu tryout sudah sesuai standar CAT BKN 2026?",
    a: "Ya. Seluruh paket SKD menggunakan format 110 soal (30 TWK, 35 TIU, 45 TKP) dengan durasi 100 menit, skor maksimal 550, skala TKP 1–5, dan ambang batas (passing grade) jalur umum 65 / 80 / 166 mengacu pada PermenPANRB 18/2026 dan KepmenPANRB 674/2026.",
  },
  {
    q: "Apa bedanya Tryout Gratis, SKD HOTS, Tryout Nasional, dan SKB?",
    a: "Tryout Gratis (Starter) bisa langsung dikerjakan tanpa syarat share untuk mengukur skor awal. SKD HOTS melatih kecepatan dan penalaran tingkat tinggi. Tryout Nasional adalah simulasi serentak dengan pemeringkatan Tie-Breaker BKN. Sementara SKB melatih kompetensi bidang yang berbobot 60% pada nilai akhir CPNS.",
  },
  {
    q: "Bagaimana urutan sistem peringkat Tie-Breaker BKN bekerja?",
    a: "Jika dua peserta memiliki total skor sama, pemeringkatan otomatis mengikuti urutan resmi BKN: status Lolos Passing Grade terlebih dahulu, lalu total skor, skor TKP tertinggi, skor TIU tertinggi, skor TWK tertinggi, dan terakhir durasi pengerjaan yang lebih cepat.",
  },
  {
    q: "Apakah saya bisa mengulang paket tryout yang sama?",
    a: "Bisa. Anda dapat mengerjakan ulang paket untuk mengevaluasi perkembangan skor dan melatih manajemen waktu. Skor terbaik serta riwayat setiap percobaan tetap tersimpan rapi di Dashboard Anda.",
  },
  {
    q: "Apakah pembahasan dan Buku Salah langsung tersedia setelah selesai ujian?",
    a: "Langsung aktif begitu Anda menekan tombol selesai. Anda langsung mendapatkan rapor skor per subtes, pembahasan lengkap (termasuk bobot opsi 5→1 untuk TKP), serta penyimpanan otomatis soal yang salah ke fitur Buku Salah.",
  },
  {
    q: "Bagaimana jika koneksi internet putus saat sedang mengerjakan tryout?",
    a: "Jawaban Anda tersimpan otomatis secara berkala selama pengerjaan berlangsung. Jika koneksi terputus atau browser tertutup, Anda bisa membuka ulang halaman tryout untuk melanjutkan tanpa kehilangan progres sebelumnya.",
  },
];

export default async function TryoutPage() {
  const [store, user] = await Promise.all([readBankStore(), getCurrentUser()]);
  const [canAccess, userAttempts] = await Promise.all([
    getPackageAccess(user),
    user ? listAttemptsForUser(user.email) : Promise.resolve([]),
  ]);
  const activePackages = [...publicPackages(store)].sort(
    (a, b) => (a.isFree ? 0 : 1) - (b.isFree ? 0 : 1),
  );
  const starterPkg = activePackages.find((p) => p.isFree) ?? activePackages[0];

  // Rekap progres pribadi user per paket tryout
  const userPkgStats = new Map<
    string,
    { bestScore: number; count: number; passedAny: boolean; latestAttemptId: string }
  >();
  if (user) {
    for (const a of userAttempts) {
      const cur = userPkgStats.get(a.packageSlug);
      if (!cur) {
        userPkgStats.set(a.packageSlug, {
          bestScore: a.scoreTotal,
          count: 1,
          passedAny: a.passedPg,
          latestAttemptId: a.id,
        });
      } else {
        cur.count += 1;
        if (a.scoreTotal > cur.bestScore) cur.bestScore = a.scoreTotal;
        if (a.passedPg) cur.passedAny = true;
      }
    }
  }

  const tryoutJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Daftar Paket Simulasi Tryout CAT CPNS 2026",
    itemListElement: activePackages.map((p, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      item: {
        "@type": "Quiz",
        name: p.title,
        description: p.description,
        url: `${SITE_URL}/tryout/${p.slug}`,
        provider: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
      },
    })),
  };

  return (
    <div className="bg-white">
      <JsonLd data={tryoutJsonLd} />

      {/* 1. BANNER TERANG BERSIH + ASET ORANG PRESISI */}
      <PageBanner
        fullBleed
        eyebrow={<Breadcrumbs items={[{ label: "Tryout CAT" }]} />}
        title="Simulasi CAT CPNS 2026."
        desc="Simulasi SKD & SKB standar BKN 2026 lengkap dengan pembahasan."
      >
        <div className="mt-5 flex flex-wrap gap-2">
          {starterPkg && (
            <Link
              href={`/tryout/${starterPkg.slug}`}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#DC2626] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
            >
              <Play aria-hidden className="size-3.5 fill-current" />
              Mulai Tryout Gratis
            </Link>
          )}
          <Link
            href="/skb"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-medium text-ink shadow-2xs ring-1 ring-slate-200 transition-colors hover:bg-slate-50"
          >
            <Target aria-hidden className="size-3.5 text-[#DC2626]" />
            SKB 40/60
          </Link>
          <Link
            href="/latihan"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-medium text-ink shadow-2xs ring-1 ring-slate-200 transition-colors hover:bg-slate-50"
          >
            <BookOpen aria-hidden className="size-3.5 text-muted" />
            Mini-Drill
          </Link>
        </div>
      </PageBanner>

      <div className="container-page space-y-14 pb-20 pt-10 sm:space-y-16 sm:pt-12 lg:pb-24">
        {/* 2. PILIH PAKET TRYOUT CAT (Grid 3 Kolom — Custom 3D Icon, Text-Only Status, Clean Footer) */}
        <section>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[22px] font-semibold tracking-[-0.025em] text-ink sm:text-[26px]">
              Pilih Paket Tryout CAT
            </h2>
            <span className="font-mono text-[12px] font-medium text-muted tabular-nums">
              {activePackages.length} paket aktif
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {activePackages.map((pkg) => {
              const stat = userPkgStats.get(pkg.slug);
              const isSkb = pkg.examType === "SKB";
              const iconSrc = isSkb
                ? "/tryout/icon-skb.webp"
                : pkg.isScheduled
                  ? "/tryout/icon-nasional.webp"
                  : pkg.isFree
                    ? "/tryout/icon-starter.webp"
                    : "/tryout/icon-hots.webp";

              const statusTextClass =
                stat?.passedAny && !isSkb
                  ? "text-emerald-600"
                  : pkg.isFree
                    ? "text-emerald-600"
                    : pkg.isScheduled
                      ? "text-[#DC2626]"
                      : isSkb
                        ? "text-amber-700"
                        : "text-slate-500";

              const statusLabel =
                stat?.passedAny && !isSkb
                  ? "Lolos PG"
                  : pkg.isFree
                    ? "Gratis"
                    : pkg.isScheduled
                      ? "Nasional"
                      : isSkb
                        ? "SKB · 60%"
                        : "Premium";

              const categoryLabel = isSkb
                ? "SKB CAT 2026"
                : pkg.isScheduled
                  ? "Tryout Akbar"
                  : pkg.isFree
                    ? "SKD Starter"
                    : "SKD HOTS";

              const highlightTag = isSkb
                ? "Bobot 60%"
                : pkg.isScheduled
                  ? "Tie-Breaker BKN"
                  : pkg.isFree
                    ? "Tanpa Syarat Share"
                    : "Penalaran & Pace";

              return (
                <article
                  key={pkg.id}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-[24px] border border-slate-200/85 bg-white p-6 shadow-[0_2px_8px_-4px_rgba(15,23,42,0.05)] transition-all duration-200 hover:-translate-y-1 hover:border-slate-300 hover:shadow-[0_24px_48px_-28px_rgba(15,23,42,0.18)]"
                >
                  <div>
                    {/* Baris Atas: Custom 3D Icon Image + Text-Only Colored Status */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-100 bg-[#F8FAFC] p-1.5 transition-transform duration-200 group-hover:scale-105">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={iconSrc}
                          alt=""
                          width={48}
                          height={48}
                          className="size-full object-contain"
                        />
                      </div>

                      <span
                        className={`pt-1 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] ${statusTextClass}`}
                      >
                        {statusLabel}
                      </span>
                    </div>

                    {/* Kategori, Judul & Deskripsi */}
                    <div className="mt-5">
                      <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">
                        {categoryLabel}
                      </p>
                      <h3 className="mt-1 text-[17px] font-semibold leading-snug tracking-[-0.02em] text-ink transition-colors group-hover:text-[#DC2626]">
                        {pkg.title}
                      </h3>
                      <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-muted">
                        {pkg.description}
                      </p>
                    </div>

                    {/* Baris Metadata Ringkas (Bersih tanpa tumpukan kotak abu) */}
                    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted tabular-nums">
                      <span className="inline-flex items-center gap-1.5 font-medium text-ink/80">
                        <FileCheck2 aria-hidden className="size-3.5 text-muted" />
                        {pkg.questionIds.length} soal
                      </span>
                      <span aria-hidden className="text-slate-300">·</span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock aria-hidden className="size-3.5 text-muted" />
                        {pkg.durationMinutes} menit
                      </span>
                      <span aria-hidden className="text-slate-300">·</span>
                      <span>{highlightTag}</span>
                    </div>
                  </div>

                  {/* Footer Hairline: Metrik Kiri + Tombol Aksi Pill Kanan */}
                  <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <div className="min-w-0">
                      {user && stat ? (
                        <>
                          <p className="font-mono text-[14.5px] font-bold leading-tight text-ink tabular-nums">
                            Skor {stat.bestScore}
                          </p>
                          <p className="mt-0.5 text-[11px] text-muted tabular-nums">
                            {stat.count}× percobaan
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="text-[13.5px] font-semibold leading-tight text-ink tabular-nums">
                            {isSkb ? "Format SKB" : "Skor maks 550"}
                          </p>
                          <p className="mt-0.5 text-[11px] text-muted tabular-nums">
                            {isSkb ? "Simulasi bidang" : "PG 65 / 80 / 166"}
                          </p>
                        </>
                      )}
                    </div>

                    {pkg.questionIds.length > 0 ? (
                      stat ? (
                        <Link
                          href={`/dashboard/riwayat/${stat.latestAttemptId}`}
                          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-4 text-[12.5px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
                        >
                          <CheckCircle2 aria-hidden className="size-3.5" /> Rapor
                        </Link>
                      ) : !canAccess(pkg) && user ? (
                        <Link
                          href={`/tryout/${pkg.slug}`}
                          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-red-50 px-4 text-[12.5px] font-semibold text-[#DC2626] transition-colors hover:bg-red-100"
                        >
                          <Lock aria-hidden className="size-3.5" /> Buka
                        </Link>
                      ) : (
                        <Link
                          href={`/tryout/${pkg.slug}`}
                          className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-[12.5px] font-semibold text-white transition-colors ${
                            pkg.isFree
                              ? "bg-[#DC2626] hover:bg-[#B91C1C]"
                              : "bg-[#0F172A] hover:bg-[#1E293B]"
                          }`}
                        >
                          <Play aria-hidden className="size-3 fill-current" /> Mulai
                        </Link>
                      )
                    ) : (
                      <span className="text-[12px] font-medium text-muted">Segera</span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* 3. STRUKTUR UJIAN SKD CAT 2026 */}
        <section>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div className="flex items-center gap-3.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/bkn-logo.svg"
                alt="Logo BKN"
                className="size-12 shrink-0 object-contain sm:size-13"
              />
              <div>
                <h2 className="text-[20px] font-semibold tracking-[-0.025em] text-ink sm:text-[22px]">
                  Struktur Ujian SKD CAT 2026
                </h2>
                <p className="text-[12.5px] text-muted">
                  PermenPANRB 18/2026 &amp; KepmenPANRB 674/2026 · 110 Soal · 100 Menit · Skor Maks 550
                </p>
              </div>
            </div>
            <Link
              href="/latihan"
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#DC2626] hover:underline"
            >
              Latihan per subtes <ArrowRight aria-hidden className="size-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {SKD_RULES.map((r) => {
              const Icon = r.icon;
              const pgPct = Math.round((r.pg / r.maxScore) * 100);
              return (
                <div
                  key={r.code}
                  className="relative flex flex-col justify-between overflow-hidden rounded-[22px] border border-slate-200/80 bg-white p-6"
                  style={{
                    background:
                      "radial-gradient(95% 75% at 100% 100%, rgba(241, 245, 249, 0.9) 0%, rgba(248, 250, 252, 0.45) 45%, #ffffff 78%)",
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex size-10 items-center justify-center rounded-full border border-slate-200/80 bg-white text-ink shadow-2xs">
                        <Icon aria-hidden className="size-4" />
                      </span>
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-muted tabular-nums">
                        {r.soal} soal · {r.sharePct}%
                      </span>
                    </div>

                    <p
                      className={`mt-5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] ${
                        r.code === "TKP" ? "text-[#DC2626]" : "text-ink/70"
                      }`}
                    >
                      {r.code}
                    </p>
                    <h3 className="mt-1 text-[18px] font-semibold leading-snug tracking-[-0.02em] text-ink">
                      {r.full}
                    </h3>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{r.focus}</p>
                  </div>

                  <div className="mt-6 border-t border-slate-200/70 pt-4">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-muted">Passing grade umum</span>
                      <span className="font-mono font-semibold text-ink tabular-nums">
                        {r.pg} <span className="font-normal text-muted">/ {r.maxScore}</span>
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70">
                      <div className={`h-full rounded-full ${r.barClass}`} style={{ width: `${pgPct}%` }} />
                    </div>
                    <p className="mt-2 text-[11.5px] text-muted">{r.bobot}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. FAQ KHUSUS HALAMAN TRYOUT CAT */}
        <PageFaq
          title="Pertanyaan seputar Tryout CAT"
          subtitle="Hal yang paling sering ditanyakan sebelum mulai simulasi SKD & SKB."
          items={TRYOUT_FAQ}
        />
      </div>
    </div>
  );
}
