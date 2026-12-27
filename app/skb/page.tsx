import type { Metadata } from "next";
import { PageBanner } from "@/components/PageBanner";
import { PageFaq } from "@/components/PageFaq";
import { KalkulatorSkb, KomponenSkb, type SkbInstansi } from "@/components/SkbHubClient";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { INSTANSI_EDARAN_LIST } from "@/data/timeline-cpns-2026";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: `Kalkulator Nilai SKB CPNS 2026 & Komponen SKB per Instansi`,
  description: `Hitung nilai akhir CPNS 2026 (40% SKD + 60% SKB) dan lihat komponen SKB CAT serta Non-CAT tiap instansi menurut surat edaran.`,
  keywords: ["SKB CPNS 2026", "kalkulator nilai SKD SKB", "bobot SKD SKB 40 60", "SKB Non-CAT CPNS 2026"],
  alternates: { canonical: "/skb" },
};

/** Hanya baris tentang SKB; baris administrasi dan SKD sama di semua instansi. */
const KOMPONEN: SkbInstansi[] = INSTANSI_EDARAN_LIST.map((i) => ({
  slug: i.slug,
  nama: i.namaResmi,
  komponen: i.tahapanDanBobot.filter((t) => !/^(Seleksi Administrasi|SKD|Mengacu)/.test(t)),
}));

const FAQ = [
  {
    q: "Bagaimana nilai akhir CPNS dihitung?",
    a: "Nilai SKD dibagi 550 dan nilai SKB CAT dibagi 500, lalu keduanya dikalikan 100. Nilai akhir adalah 40% nilai SKD ditambah 60% nilai SKB.",
  },
  {
    q: "Apa itu SKB Non-CAT?",
    a: "Tes tambahan di luar komputer, seperti wawancara, psikotes, praktik kerja, atau kesamaptaan. Jenis dan bobotnya ditentukan instansi, dan sebagian bersifat menggugurkan.",
  },
  {
    q: "Bobot mana yang harus saya pilih?",
    a: "Lihat komponen SKB instansi tujuanmu di halaman ini. Bobot bisa berbeda antar jabatan di instansi yang sama, jadi cocokkan juga dengan surat edarannya.",
  },
];

export default function SkbPage() {
  const skbJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Kalkulator Integrasi Nilai Akhir CPNS 2026 (40% SKD + 60% SKB)",
    url: `${SITE_URL}/skb`,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web",
    inLanguage: "id-ID",
    offers: { "@type": "Offer", price: "0", priceCurrency: "IDR" },
  };

  return (
    <div className="bg-white">
      <JsonLd data={skbJsonLd} />
      <PageBanner
        compact
        fullBleed
        eyebrow={<Breadcrumbs items={[{ label: "Tryout", href: "/tryout" }, { label: "SKB" }]} />}
        title="Persiapan SKB"
        desc="Hitung nilai akhir dan lihat komponen SKB instansi tujuanmu."
      />
      <div className="container-page space-y-14 pt-8 pb-16">
        <KalkulatorSkb />
        <KomponenSkb list={KOMPONEN} />
        <div className="border-t border-slate-200 pt-8"><PageFaq plain title="Pertanyaan umum" items={FAQ} /></div>
      </div>
    </div>
  );
}
