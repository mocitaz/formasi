import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, LockKeyhole, Play, Trophy } from "lucide-react";
import { PackageCard } from "@/components/dashboard/PackageCard";
import { PageBanner } from "@/components/PageBanner";
import { PageFaq, type FaqItem } from "@/components/PageFaq";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth/session";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { readBankStore } from "@/lib/tryout/bank";
import { publicPackages, rankedPackages } from "@/lib/tryout/taxonomy";
import { getSkdRanking } from "@/lib/tryout/skd-ranking";
import { rankingMin } from "@/lib/settings";
import { SkdRankingSection } from "@/components/SkdRankingSection";
import { QuotaStrip } from "@/components/QuotaStrip";
import { TryoutKatalog } from "@/components/TryoutKatalog";
import { getPackageAccessWithQuota } from "@/lib/tryout/access";
import { listAttemptsForUser } from "@/lib/tryout/attempts";
import { quotaForPackage } from "@/lib/tryout/quota";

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
  { code: "TWK", full: "Tes Wawasan Kebangsaan", soal: 30, pg: 65, max: 150, nilai: "Benar 5, salah 0" },
  { code: "TIU", full: "Tes Intelegensia Umum", soal: 35, pg: 80, max: 175, nilai: "Benar 5, salah 0" },
  { code: "TKP", full: "Tes Karakteristik Pribadi", soal: 45, pg: 166, max: 225, nilai: "Skala 1 sampai 5" },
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
  const paketGratis = activePackages.find((p) => p.isFree && !userAttempts.some((a) => a.packageSlug === p.slug));

  const fullSkd = rankedPackages(activePackages);
  const ranking = await getSkdRanking(fullSkd.map((p) => p.id), user?.email, undefined, await rankingMin());
  const freeSkd = fullSkd.find((p) => p.isFree && !userAttempts.some((a) => a.packageSlug === p.slug));
  const rankingHref = !user ? "/daftar?next=/tryout" : freeSkd ? `/tryout/${freeSkd.slug}` : "#paket";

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

      <PageBanner
        compact
        fullBleed
        photo="peserta"
        eyebrow={<Breadcrumbs items={[{ label: "Tryout" }]} />}
        title="Tryout CAT CPNS 2026"
        desc="Simulasi SKD dan SKB dengan waktu, skor, dan pembahasan lengkap."
      >
        {paketGratis && (
          <Link href={`/tryout/${paketGratis.slug}`}
            className="mt-4 inline-flex h-10 items-center rounded-full bg-maroon-600 px-5 text-[13px] font-semibold text-white transition-colors hover:bg-maroon-700">
            Mulai tryout gratis
          </Link>
        )}
      </PageBanner>

      <div className="container-page space-y-14 pt-5 pb-16">
        <TryoutKatalog
          atas={<div className="mt-5 empty:hidden"><QuotaStrip quota={quota} /></div>}
          items={activePackages.map((pkg) => {
              const stat = userPkgStats.get(pkg.slug);
              const locked = !!user && !stat && !canAccess(pkg);
              const slot = !user || stat || pkg.isFree ? null : quotaForPackage(quota, pkg);
              const action = stat ? "Buka rapor" : locked ? "Buka akses"
                : pkg.isScheduled || !pkg.questionIds.length ? "Lihat detail" : "Mulai";
              const badge = stat ? <><Trophy aria-hidden size={11} />{stat.bestScore} poin</>
                : locked ? <><LockKeyhole aria-hidden size={11} />{slot?.left === 0 ? "Jatah habis" : "Terkunci"}</>
                : pkg.isScheduled ? "Terjadwal" : pkg.isFree ? "Gratis" : "Premium";
              return {
                id: pkg.id,
                jenis: pkg.examType === "SKB" ? "skb" : "skd",
                gratis: pkg.isFree,
                kartu: <PackageCard
                  pkg={{ slug: pkg.slug, title: pkg.title, examType: pkg.examType, durationMinutes: pkg.durationMinutes, questionCount: pkg.questionIds.length }}
                  label={action}
                  badge={badge}
                  compact
                  done={!!stat}
                  note={slot && !locked ? `Pakai 1 jatah ${slot.type}` : undefined}
                  href={stat ? `/dashboard/riwayat/${stat.latestAttemptId}` : `/tryout/${pkg.slug}`}
                  action={action === "Mulai"
                    ? <><Play aria-hidden size={12} className="fill-current" />{action}</>
                    : <>{action}<ArrowRight aria-hidden size={13} /></>}
                />,
              };
            })}
        />

        <div className="grid gap-x-16 gap-y-12 border-t border-slate-200 pt-10 lg:grid-cols-2">
          <section>
            <h2 className="text-[16px] font-semibold tracking-tight text-ink">Struktur ujian SKD</h2>
            <p className="mt-1 text-[13px] text-slate-500">110 soal, 100 menit, skor maksimal 550. Ambang batas jalur umum.</p>
            <table className="mt-4 w-full border-t border-slate-100 text-left text-[13px]">
              <thead className="text-[12px] text-slate-500">
                <tr>
                  <th className="py-2.5 font-normal">Subtes</th>
                  <th className="py-2.5 text-right font-normal">Soal</th>
                  <th className="py-2.5 text-right font-normal">Ambang batas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 border-t border-slate-100">
                {SKD_RULES.map((r) => (
                  <tr key={r.code}>
                    <td className="py-3">
                      <p className="font-medium text-ink">{r.full} ({r.code})</p>
                      <p className="mt-0.5 text-[12px] text-slate-500">{r.nilai}</p>
                    </td>
                    <td className="py-3 text-right align-top text-ink tabular-nums">{r.soal}</td>
                    <td className="py-3 text-right align-top whitespace-nowrap tabular-nums">
                      <span className="font-semibold text-ink">{r.pg}</span> <span className="text-slate-400">/ {r.max}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-[12px] leading-relaxed text-slate-500">
              PermenPANRB 18/2026 dan KepmenPANRB 674/2026.{" "}
              <Link href="/skb" className="font-medium text-maroon-700 hover:underline">Hitung nilai akhir SKD dan SKB</Link>
            </p>
          </section>
          <SkdRankingSection ranking={ranking} avatarUrl={user?.avatarUrl ?? null} signedIn={!!user} startHref={rankingHref} />
        </div>

        <PageFaq plain title="Pertanyaan umum" items={TRYOUT_FAQ} />
      </div>
    </div>
  );
}
