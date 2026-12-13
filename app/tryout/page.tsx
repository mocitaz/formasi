import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Brain,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileCheck2,
  HeartHandshake,
  Landmark,
  Lock,
  Play,
  Target,
  Trophy,
} from "lucide-react";
import { PageBanner } from "@/components/PageBanner";
import { UserAvatar } from "@/components/UserAvatar";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth/session";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { readBankStore } from "@/lib/tryout/bank";
import { getPackageAccess } from "@/lib/tryout/access";
import { getPackageLeaderboard, listAttemptsForUser } from "@/lib/tryout/attempts";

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
    focus: "Nasionalisme, Integritas, Bela Negara, Pilar Negara & Bahasa Negara",
    soal: 30,
    sharePct: 27,
    pg: 65,
    maxScore: 150,
    bobot: "Benar +5 · Salah 0",
    icon: Landmark,
    badgeClass: "bg-[#F5F5F7] text-ink",
    barClass: "bg-[#0F172A]",
    dotClass: "bg-[#0F172A]",
  },
  {
    code: "TIU",
    full: "Tes Intelegensia Umum",
    focus: "Verbal (Silogisme/Analitis), Numerik (Berhitung/Deret) & Figural",
    soal: 35,
    sharePct: 32,
    pg: 80,
    maxScore: 175,
    bobot: "Benar +5 · Salah 0",
    icon: Brain,
    badgeClass: "bg-[#F5F5F7] text-ink",
    barClass: "bg-[#475569]",
    dotClass: "bg-[#475569]",
  },
  {
    code: "TKP",
    full: "Tes Karakteristik Pribadi",
    focus: "Pelayanan Publik, Jejaring Kerja, Sosial Budaya, TIK, Profesionalisme & Anti-Radikalisme",
    soal: 45,
    sharePct: 41,
    pg: 166,
    maxScore: 225,
    bobot: "Skala 1–5 · Kosong 0",
    icon: HeartHandshake,
    badgeClass: "bg-red-50 text-[#DC2626]",
    barClass: "bg-[#DC2626]",
    dotClass: "bg-[#DC2626]",
  },
];

function getNextWeekendAkbarWindow() {
  const now = new Date();
  const day = new Date(now.getTime() + 7 * 3600_000).getUTCDay(); // hari WIB: 0=Min, 6=Sab
  const isLiveNow = day === 6 || day === 0;
  const sat = new Date(now);
  if (day === 0) sat.setDate(now.getDate() - 1);
  else if (day !== 6) sat.setDate(now.getDate() + (6 - day));
  const sun = new Date(sat);
  sun.setDate(sat.getDate() + 1);
  const fmt = (d: Date) =>
    d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
  const dayNum = (d: Date) =>
    d.toLocaleDateString("id-ID", { day: "numeric", timeZone: "Asia/Jakarta" });
  const monthShort = sat.toLocaleDateString("id-ID", { month: "short", timeZone: "Asia/Jakarta" });
  return {
    isLiveNow,
    dateRange: `${fmt(sat)} – ${fmt(sun)}`,
    shortDays: `${dayNum(sat)}–${dayNum(sun)}`,
    monthShort,
    edition: Math.max(1, Math.ceil((sat.getTime() - new Date("2026-01-03").getTime()) / (7 * 86400000))),
  };
}

export default async function TryoutPage() {
  const [store, user] = await Promise.all([readBankStore(), getCurrentUser()]);
  const [canAccess, userAttempts] = await Promise.all([
    getPackageAccess(user),
    user ? listAttemptsForUser(user.email) : Promise.resolve([]),
  ]);
  const activePackages = store.packages.filter((p) => p.questionIds.length > 0 && p.status === "PUBLISHED");
  const starterPkg = activePackages.find((p) => p.isFree) ?? activePackages[0];
  const akbarPkg = activePackages.find((p) => p.slug === "skd-2026-akbar-nasional-1") ?? activePackages.find((p) => p.isScheduled) ?? starterPkg;
  const akbarSchedule = getNextWeekendAkbarWindow();
  const leaderboardPkg = akbarPkg ?? starterPkg;
  const topAkbar = leaderboardPkg ? await getPackageLeaderboard(leaderboardPkg.id, 5) : [];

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
      {/* 1. BANNER FULL-BLEED RINGKAS SELARAS LANDING PAGE */}
      <PageBanner
        fullBleed
        hidePortrait
        eyebrow={<Breadcrumbs items={[{ label: "Tryout CAT" }]} />}
        title="Simulasi CAT CPNS 2026."
        desc="Latihan SKD 110 soal (100 menit) & SKB mengacu PermenPANRB 18/2026 dengan simulasi peringkat Tie-Breaker."
        card={{
          icon: <FileCheck2 aria-hidden className="size-5" />,
          iconClass: "bg-[#DC2626]",
          title: "110 Soal · 100 Menit",
          tag: "Format CAT CPNS 2026",
          tagClass: "text-[#DC2626]",
          foot: [
            <>Skor maks <strong className="text-ink">550</strong></>,
            <>PG <strong className="text-ink">65 / 80 / 166</strong></>,
          ],
        }}
        card2={{
          icon: <Target aria-hidden className="size-4" />,
          iconClass: "bg-emerald-500",
          title: "Target Formasi",
          tag: "Top 3× Kuota SKB",
          tagClass: "text-emerald-700",
        }}
      >
        <div className="mt-4 flex flex-wrap gap-2">
          {starterPkg && (
            <Link
              href={`/tryout/${starterPkg.slug}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
            >
              <Play aria-hidden className="size-3.5 fill-current" />
              Mulai Gratis
            </Link>
          )}
          <Link
            href="/skb"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3.5 text-[12.5px] font-medium text-ink shadow-xs ring-1 ring-ink/10 transition-colors hover:bg-[#F5F5F7]"
          >
            <Target aria-hidden className="size-3.5 text-emerald-600" />
            SKB 40/60
          </Link>
          <Link
            href="/latihan"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3.5 text-[12.5px] font-medium text-ink shadow-xs ring-1 ring-ink/10 transition-colors hover:bg-[#F5F5F7]"
          >
            <BookOpen aria-hidden className="size-3.5 text-muted" />
            Latihan
          </Link>
        </div>
      </PageBanner>

      <div className="container-page space-y-8 pb-24 pt-8">
      {/* 1.5 EVENT TRYOUT AKBAR MINGGUAN (Campaign Banner Terang — Tanpa Dot / Tanpa AI Slop) */}
      {akbarPkg && (
        <section
          className="relative overflow-hidden rounded-[28px] border border-slate-200/90 px-6 py-6 shadow-[0_18px_44px_-30px_rgba(15,23,42,0.16)] sm:px-8 sm:py-7"
          style={{
            background:
              "radial-gradient(52% 110% at 96% 8%, rgba(254, 202, 202, 0.42) 0%, transparent 65%), radial-gradient(46% 110% at 72% 100%, rgba(191, 219, 254, 0.48) 0%, transparent 68%), linear-gradient(115deg, #FFFFFF 0%, #FFFDFB 52%, #F8FAFF 100%)",
          }}
        >
          {/* Siluet arsitektur sangat halus di latar belakang kanan */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/dashboard/civic-skyline.svg"
            alt=""
            aria-hidden
            className="pointer-events-none absolute -bottom-2 right-0 hidden h-40 w-auto select-none opacity-[0.07] md:block"
          />

          <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            {/* Kiri: Editorial Headline + Copy + CTA */}
            <div className="min-w-0 max-w-xl">
              <p className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#DC2626]">
                {akbarSchedule.isLiveNow
                  ? `Tryout Nasional Berlangsung · Edisi #${akbarSchedule.edition}`
                  : `Jadwal Tryout Nasional Mingguan · Edisi #${akbarSchedule.edition}`}
              </p>
              <h2 className="mt-2 text-[22px] font-bold leading-[1.18] tracking-[-0.03em] text-ink sm:text-[27px]">
                Tryout Nasional SKD 2026
              </h2>
              <p className="mt-2 text-[13.5px] leading-relaxed text-slate-600 sm:text-[14px]">
                Ukur posisimu di papan peringkat nasional &amp; instansi target dengan simulasi CAT penuh, lengkap dengan Sertifikat klasik dan Kartu Skor PNG.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-4">
                <Link
                  href={`/tryout/${akbarPkg.slug}`}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#DC2626] px-5 text-[13.5px] font-semibold text-white shadow-[0_12px_24px_-12px_rgba(220,38,38,0.65)] transition-all hover:bg-[#B91C1C] active:scale-[0.99]"
                >
                  <Trophy aria-hidden className="size-4" />
                  Ikut Tryout Nasional
                </Link>
                <Link
                  href="/panduan/passing-grade-skd-cpns-2026"
                  className="inline-flex items-center gap-1 text-[13px] font-semibold text-ink transition-colors hover:text-[#DC2626]"
                >
                  <span>Cek Passing Grade 2026</span>
                  <ArrowRight aria-hidden className="size-3.5" />
                </Link>
              </div>
            </div>

            {/* Kanan: Event Schedule Pass (Visual Anchor Presisi) */}
            <div className="w-full shrink-0 lg:w-[320px]">
              <div className="overflow-hidden rounded-[20px] border border-slate-200/90 bg-white/95 shadow-[0_16px_32px_-22px_rgba(15,23,42,0.2)] backdrop-blur-xs">
                <div className="flex items-center justify-between border-b border-slate-100 bg-[#FAFAFC] px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.08em]">
                  <span className="inline-flex items-center gap-1.5 text-slate-500">
                    <CalendarDays aria-hidden className="size-3.5 text-[#DC2626]" />
                    Akhir Pekan Ini
                  </span>
                  <span className="text-[#DC2626]">08.00–21.00 WIB</span>
                </div>
                <div className="px-4 py-3.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-[28px] font-extrabold leading-none tracking-[-0.03em] text-ink tabular-nums">
                      {akbarSchedule.shortDays}{" "}
                      <span className="text-[18px] font-bold text-[#DC2626]">{akbarSchedule.monthShort}</span>
                    </p>
                    <span className="text-[12px] font-medium text-slate-400">2026</span>
                  </div>
                  <div className="mt-3.5 grid grid-cols-3 divide-x divide-slate-100 border-t border-slate-100 pt-3 text-center">
                    <div>
                      <p className="text-[16px] font-bold leading-none text-ink tabular-nums">110</p>
                      <p className="mt-1 text-[10.5px] font-medium text-slate-400">Soal SKD</p>
                    </div>
                    <div>
                      <p className="text-[16px] font-bold leading-none text-ink tabular-nums">100</p>
                      <p className="mt-1 text-[10.5px] font-medium text-slate-400">Menit</p>
                    </div>
                    <div>
                      <p className="text-[16px] font-bold leading-none text-ink tabular-nums">550</p>
                      <p className="mt-1 text-[10.5px] font-medium text-slate-400">Skor Maks</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 2. STRUKTUR UJIAN SKD CAT BKN 2026 (Tray lembut + Logo BKN + Visual Proporsi & PG Meter) */}
      <section className="rounded-[26px] bg-[#F5F5F7] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/bkn-logo.svg"
              alt="Logo BKN"
              className="size-10 shrink-0 rounded-xl bg-white p-1 shadow-2xs"
            />
            <div>
              <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-ink">
                Struktur Ujian SKD CAT CPNS 2026
              </h2>
              <p className="text-[12px] text-muted">
                PermenPANRB 18/2026 &amp; KepmenPANRB 674/2026 · 110 Soal · 100 Menit · Skor Maks 550
              </p>
            </div>
          </div>
          <Link
            href="/latihan"
            className="inline-flex h-8 items-center gap-1 rounded-xl bg-white px-3 text-[12px] font-semibold text-ink transition-colors hover:bg-[#EDEDF0]"
          >
            Latihan Soal <ArrowRight aria-hidden className="size-3.5" />
          </Link>
        </div>

        {/* Visual Proporsi Soal Bar (Palet tonal selaras) */}
        <div className="mb-4 rounded-2xl bg-white px-5 py-4">
          <div className="flex h-2 w-full gap-1 overflow-hidden rounded-full bg-[#F0F0F3]">
            <div className="h-full rounded-l-full bg-[#0F172A]" style={{ width: "27.3%" }} title="TWK 30 soal (27%)" />
            <div className="h-full bg-[#475569]" style={{ width: "31.8%" }} title="TIU 35 soal (32%)" />
            <div className="h-full rounded-r-full bg-[#DC2626]" style={{ width: "40.9%" }} title="TKP 45 soal (41%)" />
          </div>
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[12px] text-muted">
            <div className="flex flex-wrap items-center gap-4">
              {SKD_RULES.map((r) => (
                <span key={r.code} className="inline-flex items-center gap-1.5">
                  <span className={`size-2 rounded-full ${r.dotClass}`} />
                  <strong className="font-semibold text-ink">{r.code}</strong> {r.soal} soal ({r.sharePct}%)
                </span>
              ))}
            </div>
            <span className="font-medium text-ink tabular-nums">PG Jalur Umum: 65 / 80 / 166</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
          {SKD_RULES.map((r) => {
            const Icon = r.icon;
            const pgPct = Math.round((r.pg / r.maxScore) * 100);
            return (
              <div key={r.code} className="flex flex-col justify-between rounded-2xl bg-white p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className={`inline-flex size-8 items-center justify-center rounded-xl ${r.badgeClass}`}>
                        <Icon aria-hidden className="size-4" />
                      </span>
                      <span className="text-[14px] font-bold tracking-tight text-ink">{r.code}</span>
                    </div>
                    <span className="rounded-lg bg-[#F5F5F7] px-2.5 py-0.5 text-[11.5px] font-semibold text-muted tabular-nums">
                      {r.soal} soal · {r.sharePct}%
                    </span>
                  </div>
                  <p className="mt-3.5 text-[14.5px] font-semibold text-ink">{r.full}</p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{r.focus}</p>
                </div>

                <div className="mt-5 border-t border-[#F0F0F3] pt-3.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-muted">Passing grade</span>
                    <span className="font-semibold text-ink tabular-nums">
                      {r.pg} <span className="font-normal text-muted">/ {r.maxScore}</span>
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#F0F0F3]">
                    <div className={`h-full rounded-full ${r.barClass}`} style={{ width: `${pgPct}%` }} />
                  </div>
                  <p className="mt-2.5 text-[11.5px] text-muted">{r.bobot}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. DAFTAR PAKET TRYOUT CAT (Clean White, Aset Khusus per Jenis Paket, Simpel & Pembeda Jelas) */}
      <section>
        <div className="mb-4 flex items-baseline justify-between gap-2 px-0.5">
          <div>
            <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-ink">Daftar Paket Tryout CAT</h2>
            <p className="mt-0.5 text-[12.5px] text-muted">Pilih simulasi sesuai tahap persiapanmu: diagnostik gratis, penalaran HOTS, atau SKB.</p>
          </div>
          <span className="shrink-0 text-[12.5px] text-muted">{activePackages.length} paket tersedia</span>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {activePackages.map((pkg) => {
            const stat = userPkgStats.get(pkg.slug);
            const isSkb = pkg.examType === "SKB";
            const assetSrc = isSkb
              ? "/tryout/pkg-skb.svg"
              : pkg.isScheduled
                ? "/tryout/pkg-akbar.svg"
                : pkg.isFree
                  ? "/tryout/pkg-diagnostik.svg"
                  : "/tryout/pkg-hots.svg";
            const badgeClass = pkg.isFree
              ? "bg-emerald-50 text-emerald-700"
              : pkg.isScheduled
                ? "bg-red-50 text-[#DC2626]"
                : isSkb
                  ? "bg-amber-50 text-amber-800"
                  : "bg-[#F5F5F7] text-ink";
            const badgeLabel = isSkb
              ? pkg.isFree
                ? "Gratis · SKB CAT"
                : "SKB CAT · Premium"
              : pkg.isScheduled
                ? "Tryout Nasional"
                : pkg.isFree
                  ? "Gratis · Starter"
                  : "SKD HOTS · Premium";
            const highlightTag = isSkb
              ? "Bobot 60% Nilai Akhir"
              : pkg.isScheduled
                ? "Tie-Breaker BKN"
                : pkg.isFree
                  ? "Tanpa Syarat Share"
                  : "Penalaran & Pace";

            return (
              <article
                key={pkg.id}
                className="group flex flex-col justify-between rounded-[24px] border border-[#EDEDF0] bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D8D8DF] hover:shadow-[0_18px_40px_-26px_rgba(15,23,42,0.18)]"
              >
                <div>
                  {/* Header dengan Aset Vektor Khusus */}
                  <div className="flex items-start gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={assetSrc}
                      alt=""
                      className="size-14 shrink-0 rounded-2xl transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`inline-block rounded-lg px-2.5 py-0.5 text-[11px] font-semibold ${badgeClass}`}>
                          {badgeLabel}
                        </span>
                        <span className="rounded-lg bg-[#F5F5F7] px-2 py-0.5 text-[11px] font-medium text-muted">
                          {highlightTag}
                        </span>
                      </div>
                      <h3 className="mt-2 text-[16px] font-semibold leading-snug tracking-[-0.02em] text-ink transition-colors group-hover:text-[#DC2626]">
                        {pkg.title}
                      </h3>
                    </div>
                  </div>

                  <p className="mt-3.5 line-clamp-2 text-[13px] leading-relaxed text-muted">{pkg.description}</p>

                  {/* Progres Pribadi (tampil ringkas saat sudah pernah dikerjakan) */}
                  {user && stat && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FAFAFB] px-3.5 py-2 text-[12px]">
                      <span className="font-medium text-ink tabular-nums">
                        Skor terbaik <strong className="font-bold text-[#DC2626]">{stat.bestScore}</strong> · {stat.count}×
                        {stat.passedAny && !isSkb ? (
                          <span className="ml-1.5 rounded bg-emerald-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-emerald-700">
                            Lolos PG
                          </span>
                        ) : null}
                      </span>
                      <Link
                        href={`/dashboard/riwayat/${stat.latestAttemptId}`}
                        className="font-semibold text-ink hover:text-[#DC2626] hover:underline"
                      >
                        Lihat Rapor →
                      </Link>
                    </div>
                  )}
                </div>

                {/* Footer Spec & CTA */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#F0F0F3] pt-4">
                  <div className="flex items-center gap-3 text-[12px] text-muted tabular-nums">
                    <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                      <FileCheck2 aria-hidden className="size-3.5 text-muted" /> {pkg.questionIds.length} soal
                    </span>
                    <span className="text-[#D4D4D8]">·</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock aria-hidden className="size-3.5" /> {pkg.durationMinutes} menit
                    </span>
                  </div>

                  {pkg.questionIds.length > 0 ? (
                    stat ? (
                      <Link
                        href={`/dashboard/riwayat/${stat.latestAttemptId}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-50 px-3.5 text-[12.5px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
                      >
                        <CheckCircle2 aria-hidden className="size-3.5" /> Lihat Rapor
                      </Link>
                    ) : !canAccess(pkg) && user ? (
                      <Link
                        href={`/tryout/${pkg.slug}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-red-50 px-3.5 text-[12.5px] font-semibold text-[#DC2626] transition-colors hover:bg-red-100"
                      >
                        <Lock aria-hidden className="size-3.5" /> Buka Premium
                      </Link>
                    ) : (
                      <Link
                        href={`/tryout/${pkg.slug}`}
                        className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-[12.5px] font-semibold text-white transition-colors ${
                          pkg.isFree ? "bg-[#DC2626] hover:bg-[#B91C1C]" : "bg-ink hover:bg-ink/85"
                        }`}
                      >
                        <Play aria-hidden className="size-3.5 fill-current" /> Mulai
                      </Link>
                    )
                  ) : (
                    <span className="text-[12px] font-medium text-muted">Segera dibuka</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 4. TRYOUT AKBAR NASIONAL TERJADWAL + TOP LEADERBOARD AKBAR (Editorial clean, selaras dengan tray #F5F5F7) */}
      <section className="rounded-[26px] bg-[#F5F5F7] p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-ink">Tryout Nasional &amp; Leaderboard Simulasi</h2>
            <p className="text-[12px] text-muted">Event latihan serentak dengan pemeringkatan Tie-Breaker mengacu aturan BKN.</p>
          </div>
          <span className="text-[12px] font-medium text-muted">First Attempt</span>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.06fr_1fr]">
          {/* Kartu Kiri: Event Terjadwal */}
          <div className="flex flex-col justify-between rounded-2xl bg-white p-6">
            <div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#DC2626]">
                    {akbarSchedule.isLiveNow ? "Sedang Berlangsung" : "Jadwal Berikutnya"}
                  </span>
                  <h3 className="mt-1.5 text-[20px] font-semibold leading-snug tracking-[-0.025em] text-ink">
                    Tryout Nasional SKD 2026 · Edisi #{akbarSchedule.edition}
                  </h3>
                  <p className="mt-1 text-[12.5px] text-muted">
                    {akbarSchedule.shortDays} {akbarSchedule.monthShort} 2026 · 08.00–21.00 WIB
                  </p>
                </div>

                {/* Blok tanggal kalender editorial */}
                <div className="shrink-0 rounded-2xl bg-[#0F172A] px-3.5 py-2.5 text-center text-white">
                  <span className="block text-[10px] font-semibold uppercase tracking-widest text-white/70">
                    {akbarSchedule.monthShort}
                  </span>
                  <span className="block text-[20px] font-bold leading-none tabular-nums">
                    {akbarSchedule.shortDays}
                  </span>
                </div>
              </div>

              <p className="mt-4 text-[13.5px] leading-relaxed text-muted">
                Uji kemampuan serentak bersama pelamar seluruh Indonesia dengan urutan{" "}
                <strong className="font-semibold text-ink">simulasi Tie-Breaker</strong> (Lolos PG → Total → TKP → TIU → TWK → Waktu) serta estimasi Zona Aman Top 3× kuota.
              </p>

              <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-[#F0F0F3] pt-4">
                <div>
                  <dt className="text-[11px] text-muted">Peringkat</dt>
                  <dd className="mt-0.5 text-[13px] font-semibold text-ink">Nasional &amp; Instansi</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted">Aturan Skor</dt>
                  <dd className="mt-0.5 text-[13px] font-semibold text-ink">Tie-Breaker BKN</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted">Analisis</dt>
                  <dd className="mt-0.5 text-[13px] font-semibold text-ink">Zona Aman 3×</dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-[#F0F0F3] pt-4">
              {starterPkg && (
                <Link
                  href={`/tryout/${starterPkg.slug}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
                >
                  <Play aria-hidden className="size-3.5 fill-current" /> Pemanasan Diagnostik
                </Link>
              )}
              <Link
                href="/paket"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#F5F5F7] px-4 text-[13px] font-semibold text-ink transition-colors hover:bg-[#EDEDF0]"
              >
                Lihat Paket Akbar <ArrowRight aria-hidden className="size-3.5" />
              </Link>
            </div>
          </div>

          {/* Kartu Kanan: Top Leaderboard Akbar */}
          <div className="flex flex-col justify-between rounded-2xl bg-white p-6">
            <div>
              <div className="flex items-center justify-between gap-2 pb-3">
                <h3 className="flex items-center gap-2 text-[14.5px] font-semibold text-ink">
                  <Trophy aria-hidden className="size-4 text-ink" /> Top 5 Leaderboard
                </h3>
                <span className="text-[11.5px] text-muted">Tie-Breaker BKN</span>
              </div>

              <ol className="divide-y divide-[#F0F0F3] text-[13px]">
                {topAkbar.map((row) => (
                  <li key={row.id} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`w-6 shrink-0 font-mono text-[12px] font-bold tabular-nums ${
                          row.rank === 1
                            ? "text-[#DC2626]"
                            : row.rank <= 3
                              ? "text-ink"
                              : "text-muted"
                        }`}
                      >
                        {String(row.rank).padStart(2, "0")}
                      </span>
                      <UserAvatar name={row.userName} avatarUrl={null} size="sm" tone="soft" />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink">{row.userName}</p>
                        <p className="truncate text-[11.5px] text-muted tabular-nums">
                          {row.instansiNama ?? "Nasional"} · TWK {row.scoreTwk} / TIU {row.scoreTiu} / TKP {row.scoreTkp}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="block text-[15px] font-bold leading-tight text-ink tabular-nums">
                        {row.scoreTotal}
                      </span>
                      <span
                        className={`text-[10.5px] font-semibold ${
                          row.passedPg ? "text-emerald-700" : "text-muted"
                        }`}
                      >
                        {row.passedPg ? "Lolos PG" : "Belum PG"}
                      </span>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[#F0F0F3] pt-3.5 text-[12px] text-muted">
              <span>Diperbarui otomatis</span>
              <Link href="/statistik" className="font-semibold text-ink hover:text-[#DC2626] hover:underline">
                Statistik Pelamar →
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-[#EDEDF0] bg-[#FAFAFB] px-6 py-5 text-[13px] text-muted">
        <div className="flex items-center gap-2.5">
          <Award aria-hidden className="size-5 shrink-0 text-[#DC2626]" />
          <span>
            Simpan <strong className="text-ink">Target Formasi</strong> di Dashboard agar passing grade jalur khusus &amp; ranking instansi target langsung aktif.
          </span>
        </div>
        <Link href="/dashboard" className="inline-flex items-center gap-1.5 font-semibold text-[#DC2626] hover:underline">
          <CheckCircle2 aria-hidden className="size-4" /> Buka Dashboard
        </Link>
      </div>
      </div>
    </div>
  );
}
