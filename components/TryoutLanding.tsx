import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import type { BankQuestion, TryoutPackage } from "@/lib/tryout/taxonomy";

const CATEGORY_LABEL = {
  TWK: "Tes Wawasan Kebangsaan (TWK)",
  TIU: "Tes Intelegensia Umum (TIU)",
  TKP: "Tes Karakteristik Pribadi (TKP)",
  SKB: "Seleksi Kompetensi Bidang (SKB)",
} as const;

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
  const composition = (["TWK", "TIU", "TKP", "SKB"] as const)
    .map((cat) => {
      const items = questions.filter((q) => q.category === cat);
      const topics = new Map<string, number>();
      for (const q of items) topics.set(q.subTopic, (topics.get(q.subTopic) ?? 0) + 1);
      return { cat, count: items.length, topics: [...topics.entries()].sort((a, b) => b[1] - a[1]) };
    })
    .filter((c) => c.count > 0);
  const isFullSkd = pkg.examType === "SKD" && questions.length >= 100;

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
      a:
        pkg.examType === "SKB"
          ? "Jawaban benar bernilai 5 dan jawaban salah atau kosong bernilai 0."
          : `TWK dan TIU bernilai 5 untuk jawaban benar dan 0 untuk salah. TKP bernilai 1 sampai 5.${
              isFullSkd ? " Ambang batas jalur umum: TWK 65, TIU 80, dan TKP 166." : ""
            }`,
    },
  ];

  const url = `${SITE_URL}/tryout/${pkg.slug}`;
  const next = encodeURIComponent(`/tryout/${pkg.slug}`);
  const provider = { "@type": "Organization", name: SITE_NAME, url: SITE_URL };

  // SiteChrome tidak memasang Header/Footer di /tryout/* (ruang ujian), jadi landing memasangnya sendiri
  return (
    <div className="bg-white">
      <Header />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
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
      <header className="border-b border-line bg-[#FAFAFB]">
        <div className="container-page py-8 sm:py-10">
          <Breadcrumbs items={[{ href: "/tryout", label: "Tryout CAT" }, { label: pkg.title }]} />
          <h1 className="mt-4 max-w-3xl text-[26px] font-bold leading-tight tracking-[-0.03em] text-ink sm:text-[32px]">
            {pkg.title}
          </h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-slate-600">{pkg.description}</p>
          <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-4">
            {[
              ["Jumlah soal", `${questions.length} soal`],
              ["Waktu", `${pkg.durationMinutes} menit`],
              ["Skor maksimal", String(questions.length * 5)],
              ["Akses", pkg.isFree ? "Gratis" : "Paket berbayar"],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-[12.5px] text-muted">{label}</dt>
                <dd className="text-[18px] font-semibold tabular-nums text-ink">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-7 flex flex-wrap gap-2.5">
            <Link
              href={`/daftar?next=${next}`}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-maroon-600 px-5 text-[14px] font-semibold text-white transition-colors hover:bg-maroon-700"
            >
              {pkg.isFree ? "Daftar dan kerjakan gratis" : "Daftar untuk mulai"} <ArrowRight aria-hidden className="size-4" />
            </Link>
            <Link
              href={`/masuk?next=${next}`}
              className="inline-flex h-11 items-center rounded-xl border border-line bg-white px-5 text-[14px] font-semibold text-ink transition-colors hover:bg-[#F5F5F7]"
            >
              Sudah punya akun
            </Link>
          </div>
        </div>
      </header>

      <div className="container-page grid gap-12 py-10 pb-24 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-10">
          <section>
            <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-ink">Materi yang diujikan</h2>
            <div className="mt-4 divide-y divide-line border-y border-line">
              {composition.map((c) => (
                <div key={c.cat} className="py-4">
                  <h3 className="flex items-baseline justify-between gap-4 text-[15px] font-semibold text-ink">
                    {CATEGORY_LABEL[c.cat]} <span className="shrink-0 tabular-nums">{c.count} soal</span>
                  </h3>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-slate-600">
                    {c.topics.map(([topic, n]) => `${topic} (${n})`).join(", ")}
                  </p>
                </div>
              ))}
            </div>
          </section>
          <section>
            <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-ink">Yang didapat setelah selesai</h2>
            <ul className="mt-4 space-y-2.5 text-[14.5px] text-slate-700">
              {[
                "Pembahasan setiap nomor, termasuk alasan bobot 1 sampai 5 pada soal TKP",
                "Peringkat dengan urutan tie-breaker BKN",
                "Analisis subtopik terlemah dan waktu pengerjaan per soal",
                "Rapor yang bisa dibuka kembali dari dashboard",
              ].map((t) => (
                <li key={t} className="flex gap-2.5">
                  <Check aria-hidden className="mt-1 size-4 shrink-0 text-emerald-600" /> {t}
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-ink">Pertanyaan umum</h2>
            <dl className="mt-4 space-y-5">
              {faq.map((f) => (
                <div key={f.q}>
                  <dt className="text-[15px] font-semibold text-ink">{f.q}</dt>
                  <dd className="mt-1 text-[14.5px] leading-relaxed text-slate-600">{f.a}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
        <aside>
          <h2 className="text-[15px] font-semibold text-ink">Tryout lainnya</h2>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {related.map((p) => (
              <li key={p.id}>
                <Link href={`/tryout/${p.slug}`} className="block py-3 text-[14px] font-medium text-ink hover:text-maroon-700">
                  {p.title}
                  <span className="mt-0.5 block text-[12.5px] font-normal text-muted">
                    {p.questionIds.length} soal, {p.durationMinutes} menit{p.isFree ? ", gratis" : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>
      <Footer />
    </div>
  );
}
