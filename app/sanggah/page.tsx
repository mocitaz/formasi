import type { Metadata } from "next";
import Link from "next/link";
import { SanggahAssistant } from "@/components/SanggahAssistant";
import { Panel } from "@/components/Panel";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { TIMELINE_STAGES } from "@/data/timeline-cpns-2026";
import { SSCASN_URL } from "@/lib/site";

const tahap = (no: number) => TIMELINE_STAGES.find((s) => s.no === no)?.jadwalText ?? "";
const PENGUMUMAN = tahap(4);
const SANGGAH = tahap(5);
const JAWAB = tahap(6);
const PASCA = tahap(7);

export const metadata: Metadata = {
  title: "Masa Sanggah CPNS 2026: Jadwal, Cara, dan Contoh Alasan Sanggah",
  description: `Masa sanggah administrasi CPNS 2026 berlangsung ${SANGGAH}. Cek apakah sanggahmu punya dasar, lalu susun drafnya dari berkas yang sudah diunggah.`,
  alternates: { canonical: "/sanggah" },
};

const FAQ = [
  { q: "Kapan masa sanggah administrasi CPNS 2026?", a: `${SANGGAH}, setelah pengumuman hasil administrasi pada ${PENGUMUMAN}. Jawaban panitia keluar ${JAWAB}.` },
  {
    q: "Bisakah mengunggah ulang dokumen saat masa sanggah?",
    a: "Pada CPNS 2024, BKN menyatakan dokumen tidak boleh diperbaiki, ditambah, atau diunggah ulang di masa sanggah. Periksa pengumuman instansimu untuk aturan tahun ini, dan anggap berkas yang sudah terkirim tidak bisa diganti.",
  },
  {
    q: "Kapan sanggah layak diajukan?",
    a: "Saat berkas yang kamu unggah sebenarnya sudah benar dan memenuhi syarat, tetapi dinilai sebaliknya. Alasan harus sesuai dengan berkas itu.",
  },
];

export default function SanggahPage() {
  return (
    <div className="container-page max-w-4xl space-y-6 pb-24 pt-6">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }} />
      <Breadcrumbs items={[{ label: "Bantuan Sanggah" }]} />
      <header>
        <h1 className="text-[28px] font-semibold tracking-[-0.035em] text-ink sm:text-[38px]">Bantuan Sanggah CPNS 2026</h1>
        <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-muted">
          Dinyatakan tidak memenuhi syarat? Cek dulu apakah sanggahmu punya dasar, lalu susun alasannya dari berkas yang sudah kamu unggah.
        </p>
      </header>

      <Panel title="Jadwal">
        <dl className="divide-y divide-[#F5F5F7]">
          {[
            ["Pengumuman administrasi", PENGUMUMAN],
            ["Masa sanggah", SANGGAH],
            ["Jawaban panitia", JAWAB],
            ["Pengumuman setelah sanggah", PASCA],
          ].map(([k, v]) => (
            <div key={k} className="flex flex-wrap justify-between gap-x-4 px-4 py-3 text-[13.5px] sm:px-5">
              <dt className="text-muted">{k}</dt>
              <dd className="font-medium text-ink">{v}</dd>
            </div>
          ))}
        </dl>
      </Panel>

      <SanggahAssistant />

      <Panel title="Pertanyaan umum">
        {FAQ.map((f) => (
          <div key={f.q} className="border-b border-[#F5F5F7] px-4 py-4 last:border-b-0 sm:px-5">
            <h3 className="text-[14px] font-semibold text-ink">{f.q}</h3>
            <p className="mt-1 text-[13.5px] leading-relaxed text-ink/75">{f.a}</p>
          </div>
        ))}
      </Panel>
      <p className="text-[12.5px] leading-relaxed text-muted">
        Sanggah diajukan lewat akunmu di{" "}
        <a href={SSCASN_URL} rel="noopener" className="font-medium text-ink underline underline-offset-2">
          SSCASN
        </a>
        . Portal CPNS bukan situs resmi BKN. Aturan instansi ada di{" "}
        <Link href="/informasi" className="font-medium text-ink underline underline-offset-2">
          halaman Informasi
        </Link>
        .
      </p>
    </div>
  );
}
