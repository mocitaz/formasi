import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, ChevronDown } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { PackageCard } from "@/components/dashboard/PackageCard";
import { Composition, PackageHero, briefingHeading, briefingPanel, briefingSection } from "@/components/exam/briefing";
import { JsonLd } from "@/components/ui";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import type { BankQuestion, TryoutPackage } from "@/lib/tryout/taxonomy";

/** Halaman publik satu paket tryout untuk pengunjung yang belum masuk (dan mesin pencari). Tidak memuat isi soal. */
export function TryoutLanding({
  pkg,
  questions,
  related,
}: {
  pkg: TryoutPackage;
  questions: BankQuestion[];
  related: TryoutPackage[];
}) {
  const isSkb = pkg.examType === "SKB";
  const isFullSkd = pkg.examType === "SKD" && questions.length >= 100;
  const access = pkg.isFree ? "Gratis" : pkg.isScheduled ? "Nasional" : "Premium";

  const faq = [
    {
      q: `Berapa soal dan berapa lama waktu ${pkg.title}?`,
      a: `${questions.length} soal dikerjakan dalam ${pkg.durationMinutes} menit. Waktu berjalan sejak tombol mulai ditekan.`,
    },
    {
      q: "Apakah tryout ini gratis?",
      a: pkg.isFree
        ? "Ya. Cukup daftar akun gratis, lalu tryout bisa langsung dikerjakan."
        : "Tryout ini termasuk paket berbayar. Pilihan paketnya ada di halaman Paket Belajar.",
    },
    {
      q: "Apakah tryout bisa diulang?",
      a: "Setiap paket dikerjakan satu kali supaya peringkatnya adil. Rapor dan pembahasannya bisa dibuka kembali kapan saja.",
    },
    {
      q: "Bagaimana penilaiannya?",
      a: isSkb
        ? "Jawaban benar bernilai 5 dan jawaban salah atau kosong bernilai 0."
        : `TWK dan TIU bernilai 5 untuk jawaban benar dan 0 untuk salah. TKP bernilai 1 sampai 5.${
            isFullSkd ? " Ambang batas jalur umum: TWK 65, TIU 80, dan TKP 166." : ""
          }`,
    },
  ];

  const url = `${SITE_URL}/tryout/${pkg.slug}`;
  const next = encodeURIComponent(`/tryout/${pkg.slug}`);
  const provider = { "@type": "Organization", name: SITE_NAME, url: SITE_URL };
  const register = pkg.isFree ? "Daftar dan kerjakan gratis" : "Daftar untuk mulai";

  // SiteChrome tidak memasang Header/Footer di /tryout/* (ruang ujian), jadi landing memasangnya sendiri
  return (
    <div className="bg-white">
      <Header />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Beranda", item: `${SITE_URL}/` },
                { "@type": "ListItem", position: 2, name: "Tryout CAT", item: `${SITE_URL}/tryout` },
                { "@type": "ListItem", position: 3, name: pkg.title },
              ],
            },
            {
              "@type": "Quiz",
              name: pkg.title,
              description: pkg.description,
              url,
              inLanguage: "id-ID",
              isAccessibleForFree: pkg.isFree,
              timeRequired: `PT${pkg.durationMinutes}M`,
              provider,
            },
            {
              "@type": "FAQPage",
              mainEntity: faq.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: { "@type": "Answer", text: f.a },
              })),
            },
          ],
        }}
      />

      <div className="mx-auto w-full max-w-[1040px] px-4 pt-4 pb-24 sm:px-6 sm:pt-6">
        <Link href="/tryout" className="-ml-1 inline-flex min-h-10 items-center gap-1.5 px-1 text-[13px] font-medium text-slate-500 hover:text-ink">
          <ArrowLeft aria-hidden className="size-3.5" /> Semua tryout
        </Link>
        <div className="mt-5 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[auto_1fr] lg:gap-x-16">
          <div className="min-w-0 space-y-8">
            <PackageHero slug={pkg.slug} title={pkg.title} description={pkg.description} isSkb={isSkb} access={access}
              questionCount={questions.length} minutes={pkg.durationMinutes} />
            <Composition questions={questions} isSkb={isSkb} withTopics
              passing={isFullSkd ? { TWK: "PG 65", TIU: "PG 80", TKP: "PG 166" } : undefined}
              note={isFullSkd ? "Ambang batas jalur umum. Jalur lain bisa dipilih setelah masuk." : undefined} />
          </div>

          <aside className={`min-w-0 lg:sticky lg:top-20 lg:row-span-2 ${briefingPanel}`}>
            <h2 className={briefingHeading}>{pkg.isFree ? "Kerjakan gratis" : "Masuk untuk mengerjakan"}</h2>
            <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-slate-600">
              {["Pembahasan di setiap soal", "Peringkat dengan aturan BKN", "Rapor dan subtopik terlemahmu"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <Check aria-hidden className="size-4 shrink-0 text-maroon-600" /> {t}
                </li>
              ))}
            </ul>
            {/* Di HP dan tablet kedua tombol menempel di bawah layar */}
            <div className="mt-5 max-lg:hidden">
              <Link href={`/daftar?next=${next}`} className="flex h-11 items-center justify-center rounded-full bg-maroon-600 text-[14px] font-semibold text-white hover:bg-maroon-700">
                {register}
              </Link>
              <p className="mt-3 text-center text-[13px] text-slate-500">
                Sudah punya akun? <Link href={`/masuk?next=${next}`} className="font-semibold text-maroon-700 hover:underline">Masuk</Link>
              </p>
            </div>
          </aside>

          <section className={briefingSection}>
            <h2 className={briefingHeading}>Pertanyaan umum</h2>
            <div className="mt-1.5 divide-y divide-slate-100">
              {faq.map((f) => (
                <details key={f.q} className="group">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-2 text-[13.5px] font-medium [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <ChevronDown aria-hidden className="size-4 shrink-0 text-slate-400 group-open:rotate-180" />
                  </summary>
                  <p className="pb-3 text-[13px] leading-relaxed text-slate-500">{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        </div>

        <section className="mt-14">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold tracking-tight">Tryout lainnya</h2>
            <Link href="/tryout" className="inline-flex min-h-10 items-center gap-1 text-[13px] font-semibold text-maroon-700">Semua <ArrowRight aria-hidden className="size-4" /></Link>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {related.slice(0, 4).map((p) => (
              <PackageCard key={p.id} compact label="Lihat detail" href={`/tryout/${p.slug}`}
                pkg={{ slug: p.slug, title: p.title, examType: p.examType, durationMinutes: p.durationMinutes, questionCount: p.questionIds.length }}
                badge={p.isFree ? "Gratis" : p.isScheduled ? "Nasional" : "Premium"}
                action={<>Lihat detail <ArrowRight aria-hidden size={13} /></>} />
            ))}
          </div>
        </section>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/95 px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-[560px] gap-2">
          <Link href={`/daftar?next=${next}`} className="flex h-12 min-w-0 flex-1 items-center justify-center rounded-full bg-maroon-600 px-3 text-[13.5px] font-semibold text-white">{register}</Link>
          <Link href={`/masuk?next=${next}`} className="flex h-12 shrink-0 items-center rounded-full bg-maroon-50 px-5 text-[13.5px] font-semibold text-maroon-700">Masuk</Link>
        </div>
      </div>
      <Footer />
    </div>
  );
}
