import type { Metadata } from "next";
import Link from "next/link";
import {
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
import { publicPackages, SKD_COMPOSITION } from "@/lib/tryout/taxonomy";
import { QuotaStrip } from "@/components/QuotaStrip";
import { getPackageAccessWithQuota } from "@/lib/tryout/access";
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
    a: "Setiap paket tryout dikerjakan 1 kali agar skor dan peringkat nasional tetap adil dan valid. Setelah selesai, rapor, analisis kelemahan, dan pembahasan lengkap seluruh soal dapat dibuka kembali kapan saja di dashboard kamu.",
  },
  {
    q: "Apakah pembahasan dan Buku Salah langsung tersedia setelah selesai ujian?",
    a: "Langsung aktif begitu kamu menekan tombol selesai. Kamu langsung mendapatkan rapor skor per subtes, pembahasan lengkap (termasuk bobot opsi 5→1 untuk TKP), serta penyimpanan otomatis soal yang salah ke fitur Buku Salah.",
  },
  {
    q: "Bagaimana jika koneksi internet putus saat sedang mengerjakan tryout?",
    a: "Jawabanmu tersimpan otomatis secara berkala selama pengerjaan berlangsung. Jika koneksi terputus atau browser tertutup, kamu bisa membuka ulang halaman tryout untuk melanjutkan tanpa kehilangan progres sebelumnya.",
  },
];

export default async function TryoutPage() {
  const [store, user] = await Promise.all([readBankStore(), getCurrentUser()]);
  const [{ canAccess, quota }, userAttempts] = await Promise.all([
    getPackageAccessWithQuota(user),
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
        <div className="mt-4 grid w-full grid-cols-2 gap-2 sm:mt-5 sm:flex sm:w-auto sm:flex-wrap">
          {starterPkg && (
            <Link
              href={`/tryout/${starterPkg.slug}`}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#DC2626] px-3.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#B91C1C] sm:gap-2 sm:px-5 sm:text-[13px]"
            >
              <Play aria-hidden className="size-3.5 shrink-0 fill-current" />
              <span className="truncate">Tryout Gratis</span>
            </Link>
          )}
          <Link
            href="/skb"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-white px-3.5 text-[12.5px] font-medium text-ink shadow-2xs ring-1 ring-slate-200 transition-colors hover:bg-slate-50 sm:px-4 sm:text-[13px]"
          >
            <Target aria-hidden className="size-3.5 shrink-0 text-[#DC2626]" />
            <span className="truncate">SKB 40/60</span>
          </Link>
        </div>
      </PageBanner>

      <div className="container-page space-y-10 pb-16 pt-6 sm:space-y-16 sm:pb-20 sm:pt-12 lg:pb-24">
        {/* 2. PILIH PAKET TRYOUT CAT (Grid 3 Kolom — Selaras dengan /cari & /instansi) */}
        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 sm:mb-5 sm:gap-3">
            <h2 className="text-[19px] font-bold tracking-[-0.025em] text-ink sm:text-[24px]">
              Pilih Paket Tryout CAT
            </h2>
            <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11.5px] font-semibold text-slate-600 tabular-nums">
              {activePackages.length} paket aktif
            </span>
          </div>

          <div className="mb-4 empty:hidden">
            <QuotaStrip quota={quota} />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
            {activePackages.map((pkg) => {
              const stat = userPkgStats.get(pkg.slug);
              const isSkb = pkg.examType === "SKB";
              // Ambang 65/80/166 hanya berlaku untuk komposisi SKD penuh; paket pendek dihitung dari jumlah soalnya
              const isFullSkd = !isSkb && pkg.questionIds.length === SKD_COMPOSITION.totalQuestions;
              const iconSrc = isSkb
                ? "/tryout/icon-skb.webp"
                : pkg.isScheduled
                  ? "/tryout/icon-nasional.webp"
                  : pkg.isFree
                    ? "/tryout/icon-starter.webp"
                    : "/tryout/icon-hots.webp";

              const statusPillClass =
                stat?.passedAny && !isSkb
                  ? "bg-[#0D9488] text-white"
                  : pkg.isFree
                    ? "bg-[#0D9488] text-white"
                    : pkg.isScheduled
                      ? "bg-[#DC2626] text-white"
                      : isSkb
                        ? "bg-[#D97706] text-white"
                        : "bg-[#2563EB] text-white";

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
                  className="group relative flex flex-col justify-between overflow-hidden rounded-[20px] border border-slate-200/85 bg-white p-4 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.05)] transition-colors duration-150 hover:border-slate-300 hover:bg-[#FAFAFB] sm:p-5"
                >
                  <div>
                    {/* Baris Atas: Custom 3D Icon Image + Solid Status Badge */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200/80 bg-white p-1.5 sm:size-12">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={iconSrc}
                          alt=""
                          width={44}
                          height={44}
                          className="size-full object-contain"
                        />
                      </div>

                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${statusPillClass}`}
                      >
                        {statusLabel}
                      </span>
                    </div>

                    {/* Kategori, Judul & Deskripsi */}
                    <div className="mt-3.5">
                      <p className="text-[11px] font-semibold text-slate-400">
                        {categoryLabel}
                      </p>
                      <h3 className="mt-0.5 text-[16px] font-bold leading-snug tracking-[-0.02em] text-ink">
                        {pkg.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-slate-500">
                        {pkg.description}
                      </p>
                    </div>

                    {/* Baris Metadata Ringkas */}
                    <div className="mt-3.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] text-slate-500 tabular-nums">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                        <FileCheck2 aria-hidden className="size-3.5 text-slate-400" />
                        {pkg.questionIds.length} soal
                      </span>
                      <span aria-hidden className="text-slate-300">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock aria-hidden className="size-3.5 text-slate-400" />
                        {pkg.durationMinutes} menit
                      </span>
                      <span aria-hidden className="text-slate-300">·</span>
                      <span>{highlightTag}</span>
                    </div>
                  </div>

                  {/* Footer Hairline: Metrik Kiri + Tombol Aksi Kanan */}
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
                    <div className="min-w-0">
                      {user && stat ? (
                        <>
                          <p className="text-[14px] font-extrabold leading-tight text-ink tabular-nums">
                            Skor {stat.bestScore}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                            {stat.count}× percobaan
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="text-[13px] font-bold leading-tight text-ink tabular-nums">
                            {isSkb ? "Format SKB" : `Skor maks ${isFullSkd ? SKD_COMPOSITION.totalMaxScore : pkg.questionIds.length * 5}`}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                            {isSkb ? "Simulasi bidang" : isFullSkd ? "PG 65 / 80 / 166" : "Diagnostik singkat"}
                          </p>
                        </>
                      )}
                    </div>

                    {pkg.questionIds.length > 0 ? (
                      stat ? (
                        <Link
                          href={`/dashboard/riwayat/${stat.latestAttemptId}`}
                          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-teal-50 px-3.5 text-[12.5px] font-semibold text-[#0F766E] transition-colors hover:bg-teal-100"
                        >
                          <CheckCircle2 aria-hidden className="size-3.5" /> Rapor
                        </Link>
                      ) : !canAccess(pkg) && user ? (
                        <Link
                          href={`/tryout/${pkg.slug}`}
                          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-[12.5px] font-semibold text-ink transition-colors hover:border-slate-300 hover:bg-slate-50"
                        >
                          <Lock aria-hidden className="size-3.5 text-slate-500" /> Buka
                        </Link>
                      ) : (
                        <Link
                          href={`/tryout/${pkg.slug}`}
                          className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-[12.5px] font-semibold text-white transition-colors ${
                            pkg.isFree
                              ? "bg-[#DC2626] hover:bg-[#B91C1C]"
                              : "bg-[#0F172A] hover:bg-[#1E293B]"
                          }`}
                        >
                          <Play aria-hidden className="size-3 fill-current" /> Mulai
                        </Link>
                      )
                    ) : (
                      <span className="text-[12px] font-medium text-slate-400">Segera</span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* 3. STRUKTUR UJIAN SKD CAT 2026 */}
        <section>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/bkn-logo.svg"
                alt="Logo BKN"
                className="size-10 shrink-0 object-contain sm:size-11"
              />
              <div>
                <h2 className="text-[18px] font-bold tracking-[-0.025em] text-ink sm:text-[21px]">
                  Struktur Ujian SKD CAT 2026
                </h2>
                <p className="text-[12px] text-slate-500">
                  PermenPANRB 18/2026 &amp; KepmenPANRB 674/2026 · 110 Soal · 100 Menit · Skor Maks 550
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
            {SKD_RULES.map((r) => {
              const Icon = r.icon;
              const pgPct = Math.round((r.pg / r.maxScore) * 100);
              return (
                <div
                  key={r.code}
                  className="flex flex-col justify-between rounded-[20px] border border-slate-200/85 bg-white p-5 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.05)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex size-9 items-center justify-center rounded-xl bg-[#F1F5F9] text-ink">
                        <Icon aria-hidden className="size-4" />
                      </span>
                      <span className="rounded-full bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200/80 tabular-nums">
                        {r.soal} soal · {r.sharePct}%
                      </span>
                    </div>

                    <p
                      className={`mt-4 text-[11px] font-bold uppercase tracking-[0.08em] ${
                        r.code === "TKP" ? "text-[#DC2626]" : "text-slate-500"
                      }`}
                    >
                      {r.code}
                    </p>
                    <h3 className="mt-0.5 text-[16.5px] font-bold leading-snug tracking-[-0.02em] text-ink">
                      {r.full}
                    </h3>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-500">{r.focus}</p>
                  </div>

                  <div className="mt-5 border-t border-slate-100 pt-3.5">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-slate-500">Passing grade umum</span>
                      <span className="font-bold text-ink tabular-nums">
                        {r.pg} <span className="font-normal text-slate-400">/ {r.maxScore}</span>
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div className={`h-full rounded-full ${r.barClass}`} style={{ width: `${pgPct}%` }} />
                    </div>
                    <p className="mt-2 text-[11.5px] text-slate-500">{r.bobot}</p>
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
