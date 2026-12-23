import type { Metadata } from "next";
import { Building2, Clock, RefreshCw } from "lucide-react";
import { FormasiHubTabs } from "@/components/FormasiHubTabs";
import {
  InstansiDirectoryClient,
  type InstansiDirectoryRow,
  type PeluangTier,
} from "@/components/InstansiDirectoryClient";
import { InstansiLogo } from "@/components/InstansiLogo";
import { PageBanner } from "@/components/PageBanner";
import { PageFaq, type FaqItem } from "@/components/PageFaq";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import pelamarJson from "@/data/pelamar.json";
import { getDataset, sumKuota } from "@/lib/data";
import { num } from "@/lib/format";
import { getUpcomingInstansi, TOTAL_INSTANSI_TARGET } from "@/lib/instansi-catalog";
import { getInstansiLink } from "@/lib/instansi-links";
import { instansiInfo } from "@/lib/normalize";
import { SEO_LABEL, SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: `Daftar Instansi & Kuota Rekrutmen ${SEO_LABEL}`,
  description: `Daftar lengkap 23 instansi pusat pembuka penerimaan & rekrutmen ${SEO_LABEL}: rincian kuota CPNS 2026, rasio pelamar BKN, jumlah jabatan, kisaran gaji, dan tautan portal resmi.`,
  keywords: [
    "daftar instansi CPNS 2026",
    "kuota CPNS 2026",
    "rekrutmen CPNS 2026",
    "penerimaan CPNS 2026",
    "formasi instansi pusat CPNS 2026",
  ],
  alternates: { canonical: "/instansi" },
  openGraph: {
    title: `Daftar Instansi & Kuota Rekrutmen ${SEO_LABEL}`,
    description: `Rincian kuota CPNS 2026 di 23 instansi pusat, rasio pelamar BKN, jumlah jabatan, kisaran gaji, dan tautan portal resmi.`,
    url: "/instansi",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: `Daftar Instansi & Kuota ${SEO_LABEL}` }],
  },
};

type PelamarItem = { nama: string; pelamar: number; submit: number };

const PELAMAR_BY_SLUG = new Map<string, PelamarItem>();
for (const item of pelamarJson.instansi as PelamarItem[]) {
  const info = instansiInfo(item.nama);
  PELAMAR_BY_SLUG.set(info.slug, item);
  PELAMAR_BY_SLUG.set(item.nama.trim().toLowerCase(), item);
}

function classifyTier(ratio: number | null): PeluangTier | null {
  if (ratio === null) return null;
  if (ratio < 15) return "longgar";
  if (ratio < 40) return "sedang";
  if (ratio < 80) return "ketat";
  return "sangat-ketat";
}

export default async function InstansiDirectoryPage() {
  const ds = await getDataset();
  const totalKuota = sumKuota(ds.list);

  const rows: InstansiDirectoryRow[] = ds.instansi.map((inst) => {
    const list = ds.list.filter((f) => f.instansi.slug === inst.slug);
    const mins = list.map((f) => f.gaji.min).filter((v): v is number => v !== null && v > 0);
    const maxs = list.map((f) => f.gaji.max ?? f.gaji.min).filter((v): v is number => v !== null && v > 0);
    const gajiMin = mins.length ? Math.min(...mins) : null;
    const gajiMax = maxs.length ? Math.max(...maxs) : null;
    const prodiCount = new Set(list.flatMap((f) => f.prodi.map((p) => p.slug))).size;
    const pel = PELAMAR_BY_SLUG.get(inst.slug) ?? PELAMAR_BY_SLUG.get(inst.nama.trim().toLowerCase()) ?? null;
    const ratio = pel && inst.totalKuota > 0 ? pel.pelamar / inst.totalKuota : null;
    const link = getInstansiLink(inst.nama);

    return {
      slug: inst.slug,
      nama: inst.nama,
      singkatan: inst.singkatan || "",
      logo: inst.logo ?? null,
      totalKuota: inst.totalKuota,
      totalFormasi: inst.totalFormasi,
      jabatanCount: inst.jabatanCount,
      prodiCount,
      gajiMin,
      gajiMax,
      pelamar: pel?.pelamar ?? null,
      submit: pel?.submit ?? null,
      ratio,
      tier: classifyTier(ratio),
      portalUrl: link?.url ?? null,
    };
  });

  const upcoming = getUpcomingInstansi(ds.instansi);
  const released = ds.instansi.length;

  const instansiDatasetLd = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: `Daftar Instansi & Kuota Rekrutmen ${SEO_LABEL}`,
    description: `Rincian ${num(totalKuota)} kuota dan ${num(ds.list.length)} formasi penerimaan CPNS 2026 pada ${num(released)} instansi pusat berdasarkan data publik SSCASN BKN.`,
    url: `${SITE_URL}/instansi`,
    inLanguage: "id-ID",
    creator: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
    keywords: ["kuota CPNS 2026", "penerimaan CPNS 2026", "rekrutmen CPNS 2026", "daftar instansi CPNS 2026"],
  };

  return (
    <div className="bg-white">
      <JsonLd data={instansiDatasetLd} />
      <PageBanner
        fullBleed
        eyebrow={<Breadcrumbs items={[{ label: "Instansi" }]} />}
        title={`${num(released)} Instansi Aktif 2026.`}
        desc={`Dari ${TOTAL_INSTANSI_TARGET} instansi target, lengkap dengan kuota, rasio pelamar BKN, gaji, dan edaran resmi.`}
        card={{
          icon: <Building2 aria-hidden className="size-5" />,
          iconClass: "bg-emerald-500",
          title: (
            <>
              <span className="tabular-nums">{num(totalKuota)}</span> kuota terbuka
            </>
          ),
          tag: `${num(ds.list.length)} formasi aktif`,
          tagClass: "text-emerald-700",
          foot: [
            <>
              <span className="font-semibold text-ink tabular-nums">{num(ds.jabatan.length)}</span> jabatan
            </>,
            <>
              <span className="font-semibold text-ink tabular-nums">{num(released)}</span> instansi
            </>,
          ],
        }}
        card2={{ icon: <RefreshCw aria-hidden className="size-4" />, iconClass: "bg-ink", title: "Sinkron tiap jam", tag: "API SSCASN BKN", tagClass: "text-maroon-600" }}
        mobileStats={
          <>
            <span className="font-semibold text-ink tabular-nums">{num(totalKuota)}</span> kuota ·{" "}
            <span className="font-semibold text-ink tabular-nums">{num(ds.list.length)}</span> formasi ·{" "}
            <span className="font-semibold text-ink tabular-nums">{num(ds.jabatan.length)}</span> jabatan
          </>
        }
      >
        <div className="mt-4 max-w-md">
          <div className="flex items-baseline justify-between text-[12px] text-ink/60">
            <span>
              <span className="font-semibold text-ink tabular-nums">{num(released)}</span> sudah rilis
            </span>
            <span>
              <span className="font-semibold text-ink tabular-nums">{num(upcoming.length)}</span> menunggu
            </span>
          </div>
          <div aria-hidden className="mt-2 flex gap-[3px]">
            {Array.from({ length: TOTAL_INSTANSI_TARGET }, (_, k) => (
              <span key={k} className={`h-5 flex-1 rounded-full ${k < released ? "bg-ink" : "bg-white/80 ring-1 ring-inset ring-ink/10"}`} />
            ))}
          </div>
        </div>
      </PageBanner>

      <div className="container-page space-y-8 pb-20 pt-6 sm:pt-8">
        <FormasiHubTabs active="instansi" />

        <InstansiDirectoryClient rows={rows} />

        {upcoming.length > 0 && (
          <section className="rounded-2xl border border-slate-200/90 bg-slate-50 p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3">
              <h2 className="text-[15px] font-bold tracking-[-0.02em] text-ink">Menunggu update BKN</h2>
              <span className="text-[12px] text-slate-500">Muncul otomatis maks. 1 jam setelah dirilis</span>
            </div>
            <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {upcoming.map((u) => (
                <li key={u.slug} className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5">
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#F5F5F7]">
                    <InstansiLogo nama={u.nama} logo={u.logo} singkatan={u.singkatan} size={24} className="opacity-60 grayscale" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-ink">{u.nama}</span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                      <Clock aria-hidden className="size-3" /> {u.singkatan} · belum rilis
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <PageFaq
          title="Pertanyaan seputar Daftar Instansi CPNS 2026"
          subtitle="Informasi rilis formasi, kuota, dan portal resmi kementerian/lembaga."
          items={[
            {
              q: "Kenapa beberapa instansi belum tampil atau masih berstatus menunggu update BKN?",
              a: "Setiap kementerian dan lembaga merilis pengumuman formasi secara bertahap di sistem SSCASN BKN. Begitu data resmi instansi tayang di API SSCASN, halaman ini memperbaruinya otomatis dalam 1 jam.",
            },
            {
              q: "Apakah saya bisa melamar lebih dari satu instansi pada CPNS 2026?",
              a: "Tidak. Setiap pelamar hanya diperbolehkan memilih 1 instansi dan 1 formasi jabatan pada 1 periode seleksi CASN di portal sscasn.bkn.go.id.",
            },
            {
              q: "Bagaimana cara membandingkan persaingan antar instansi?",
              a: "Gunakan filter Peluang di atas atau menu Statistik untuk melihat jumlah pelamar terbaru BKN, rasio pelamar dibanding kuota (ketat vs longgar), serta tren pergerakan peringkat tiap instansi.",
            },
            {
              q: "Dari mana kisaran gaji di daftar instansi berasal?",
              a: "Kisaran gaji minimum dan maksimum diambil langsung dari data resmi formasi yang diinput masing-masing instansi di portal SSCASN BKN.",
            },
          ] satisfies FaqItem[]}
        />
      </div>
    </div>
  );
}
