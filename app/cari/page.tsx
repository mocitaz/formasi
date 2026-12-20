import type { Metadata } from "next";
import { SEO_LABEL } from "@/lib/site";
import { Suspense } from "react";
import { SearchPage } from "@/components/SearchPage";
import { PageFaq, type FaqItem } from "@/components/PageFaq";
import { FormasiList } from "@/components/FormasiList";
import { FormasiHubTabs } from "@/components/FormasiHubTabs";
import { Panel } from "@/components/Panel";
import { getDataset, getMeta, dataVersion } from "@/lib/data";
import { jenjangLabel, num } from "@/lib/format";
import { titleCase } from "@/lib/normalize";
import { wildcardSlug } from "@/lib/wildcard";
import Link from "next/link";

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
  const topProdi = [...ds.prodi].sort((a, b) => b.totalKuota - a.totalKuota).slice(0, 16);
  const groups = [
    { judul: "Semua jurusan", items: ds.wildcard.map((w) => ({ href: `/jurusan/${wildcardSlug(w.jenjang)}`, label: jenjangLabel(w.jenjang) })) },
    { judul: "Jurusan populer", items: topProdi.map((p) => ({ href: `/jurusan/${p.slug}`, label: titleCase(p.label) })) },
    { judul: "Instansi", items: ds.instansi.slice(0, 24).map((i) => ({ href: `/instansi/${i.slug}`, label: i.nama })) },
    {
      judul: "Provinsi",
      items: ds.lokasi.filter((l) => l.tipe === "provinsi").slice(0, 38).map((l) => ({ href: `/lokasi/${l.slug}`, label: l.nama })),
    },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="container-page space-y-6 pb-24 pt-8">
      <header>
        <h1 className="text-[28px] font-semibold tracking-[-0.035em] text-ink sm:text-[38px]">Cari Formasi {SEO_LABEL}</h1>
        <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-muted">
          {num(ds.list.length)} formasi dari {num(ds.instansi.length)} instansi. Cocokkan jurusan, instansi, lokasi, dan syarat langsung dari data
          SSCASN BKN.
        </p>
      </header>
      <FormasiHubTabs active="cari" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_340px]">
        <Panel title="Kuota terbanyak" className="min-w-0">
          <FormasiList inset list={ds.list} limit={20} />
        </Panel>
        <aside className="min-w-0 space-y-5">
          {groups.map((g) => (
            <Panel key={g.judul} title={g.judul}>
              <ul className="flex flex-wrap gap-x-3 gap-y-1.5 p-4">
                {g.items.map((it) => (
                  <li key={it.href}>
                    <Link href={it.href} prefetch={false} className="text-[13px] font-medium text-ink hover:text-[#DC2626]">
                      {it.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          ))}
        </aside>
      </div>
    </div>
  );
}
