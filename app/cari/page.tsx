import type { Metadata } from "next";
import { SEO_LABEL } from "@/lib/site";
import { Suspense } from "react";
import { SearchPage } from "@/components/SearchPage";
import { PageFaq, type FaqItem } from "@/components/PageFaq";
import { FormasiCard } from "@/components/FormasiCard";
import { FormasiHubTabs } from "@/components/FormasiHubTabs";
import { toCard } from "@/lib/card";
import { getDataset, getMeta, dataVersion } from "@/lib/data";
import { num } from "@/lib/format";

export const revalidate = 3600;

const CARI_TITLE = `Cari Formasi ${SEO_LABEL} per Jurusan & Instansi`;
const CARI_DESC = `Cari 28.000+ formasi ${SEO_LABEL} dari jurusan, jabatan, instansi, unit biro, atau provinsi. Filter jenjang, bebas TOEFL/tinggi badan, dan cek analisis persaingan.`;

export const metadata: Metadata = {
  title: CARI_TITLE,
  description: CARI_DESC,
  alternates: { canonical: "/cari" },
  openGraph: {
    title: CARI_TITLE,
    description: CARI_DESC,
    url: "/cari",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: CARI_TITLE }],
  },
  twitter: {
    card: "summary_large_image",
    title: CARI_TITLE,
    description: CARI_DESC,
  },
};

const CARI_FAQ: FaqItem[] = [
  {
    q: "Bagaimana cara mencari formasi yang paling aman dari TMS administrasi?",
    a: "Ketik nama program studi persis sesuai ijazah Anda di kolom pencarian, lalu pilih hasil prodi yang cocok 1-to-1. Portal CPNS memisahkan nama prodi mirip (mis. S-1 Informatika vs S-1 Teknik Informatika) mengikuti teks resmi SSCASN BKN.",
  },
  {
    q: "Apa maksud filter Bebas Syarat Khusus (tinggi, TOEIC/TOEFL, STR)?",
    a: "Filter ini menyaring formasi yang tidak mensyaratkan dokumen atau kriteria fisik tertentu dari pengumuman instansi. Meski begitu, pastikan selalu membaca surat edaran resmi instansi sebelum finalisasi pendaftaran di SSCASN.",
  },
  {
    q: "Seberapa sering data formasi dan kuota di halaman ini diperbarui?",
    a: "Data formasi disinkronkan secara otomatis setiap jam langsung dari API publik SSCASN BKN sehingga perubahan kuota maupun instansi yang baru merilis langsung muncul.",
  },
  {
    q: "Apakah saya bisa langsung mendaftar CPNS dari halaman ini?",
    a: "Portal CPNS adalah platform riset formasi dan simulasi CAT independen. Pendaftaran resmi dan unggah dokumen CPNS 2026 hanya dilakukan di portal pemerintah sscasn.bkn.go.id.",
  },
];

export default async function CariPage() {
  const meta = await getMeta();
  return (
    <div className="bg-white">
      <Suspense fallback={<SearchFallback />}>
        <SearchPage version={dataVersion(meta)} totalRows={meta?.rows ?? 0} />
      </Suspense>
      <div className="container-page pb-20">
        <PageFaq
          title="Pertanyaan seputar Pencarian Formasi"
          subtitle="Panduan cepat memfilter jurusan, kuota, dan syarat formasi CPNS 2026."
          items={CARI_FAQ}
        />
      </div>
    </div>
  );
}

/**
 * Isi HTML awal sebelum mesin pencari klien siap. Sengaja berisi data nyata, bukan kerangka abu-abu:
 * inilah yang dibaca mesin pencari dan pengunjung dengan koneksi lambat.
 */
async function SearchFallback() {
  const ds = await getDataset();
  const preview = ds.list.slice(0, 12);

  return (
    <div className="container-page space-y-5 pb-24 pt-6 sm:pt-8">
      <div className="space-y-3">
        <h1 className="text-[24px] font-bold tracking-[-0.03em] text-ink sm:text-[32px]">
          Cari Formasi {SEO_LABEL}
        </h1>
        <p className="max-w-2xl text-[13.5px] leading-relaxed text-muted">
          {num(ds.list.length)} formasi dari {num(ds.instansi.length)} instansi. Cocokkan jurusan, instansi, lokasi, dan syarat langsung dari data
          SSCASN BKN.
        </p>
      </div>

      <FormasiHubTabs active="cari" />

      {/* Placeholder baris filter 2x5 agar tidak melompat saat hidrasi */}
      <div className="rounded-[18px] bg-[#F5F5F7] p-2 md:rounded-[22px] md:p-2.5">
        <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
          {Array.from({ length: 10 }, (_, idx) => (
            <div key={idx} className={`h-9 rounded-xl bg-white/80 ${idx >= 4 ? "hidden md:block" : ""}`} />
          ))}
        </div>
      </div>

      {/* Grid Kartu 3 Kolom — selaras 100% dengan tampilan aktif /cari */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {preview.map((f) => (
          <FormasiCard key={f.id} variant="card" f={toCard(f)} />
        ))}
      </div>
    </div>
  );
}
