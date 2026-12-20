import type { Metadata } from "next";
import Link from "next/link";
import { InstansiLogo } from "@/components/InstansiLogo";
import { FormasiHubTabs } from "@/components/FormasiHubTabs";
import { ArrowUpRight, Building2, Clock, RefreshCw } from "lucide-react";
import { PageBanner } from "@/components/PageBanner";
import { PageFaq, type FaqItem } from "@/components/PageFaq";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { getDataset, sumKuota } from "@/lib/data";
import { gajiRange, num } from "@/lib/format";
import { getUpcomingInstansi, TOTAL_INSTANSI_TARGET } from "@/lib/instansi-catalog";
import { getInstansiLink } from "@/lib/instansi-links";
import { SEO_LABEL, SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: `Daftar Instansi & Kuota Rekrutmen ${SEO_LABEL}`,
  description: `Daftar lengkap 23 instansi pusat pembuka penerimaan & rekrutmen ${SEO_LABEL}: rincian kuota CPNS 2026, jumlah jabatan, kisaran gaji, dan tautan portal resmi.`,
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
    description: `Rincian kuota CPNS 2026 di 23 instansi pusat, jumlah jabatan, kisaran gaji, dan tautan portal resmi.`,
    url: "/instansi",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: `Daftar Instansi & Kuota ${SEO_LABEL}` }],
  },
};

export default async function InstansiDirectoryPage() {
  const ds = await getDataset();
  const totalKuota = sumKuota(ds.list);

  const rows = ds.instansi.map((inst) => {
    const list = ds.list.filter((f) => f.instansi.slug === inst.slug);
    const mins = list.map((f) => f.gaji.min).filter((v): v is number => v !== null && v > 0);
    const maxs = list.map((f) => f.gaji.max ?? f.gaji.min).filter((v): v is number => v !== null && v > 0);
    const gajiMin = mins.length ? Math.min(...mins) : null;
    const gajiMax = maxs.length ? Math.max(...maxs) : null;
    const prodiCount = new Set(list.flatMap((f) => f.prodi.map((p) => p.slug))).size;
    return { inst, gajiMin, gajiMax, prodiCount, link: getInstansiLink(inst.nama) };
  });

  const maxKuota = Math.max(1, ...rows.map((r) => r.inst.totalKuota));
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
        desc={`Dari ${TOTAL_INSTANSI_TARGET} instansi target, lengkap dengan kuota, jabatan, kisaran gaji, dan portal resmi.`}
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
        card2={{ icon: <RefreshCw aria-hidden className="size-4" />, iconClass: "bg-ink", title: "Sinkron tiap jam", tag: "API SSCASN BKN", tagClass: "text-[#DC2626]" }}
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

      <div className="container-page space-y-10 pb-20 pt-8">
        <FormasiHubTabs active="instansi" />
      {/* Daftar instansi aktif */}
      <section className="rounded-[26px] bg-[#F5F5F7] p-5 sm:p-6">
        <div className="flex items-baseline justify-between pb-3.5">
          <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-ink">Sudah merilis formasi</h2>
          <span className="text-[12px] text-muted">Urut kuota terbanyak</span>
        </div>
        <div className="overflow-hidden rounded-2xl bg-white">
          <div className="hidden grid-cols-[1fr_72px_72px_150px_110px_64px] gap-x-4 border-b border-[#F0F0F3] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted lg:grid">
            <span>Instansi</span>
            <span className="text-right">Jabatan</span>
            <span className="text-right">Prodi</span>
            <span className="text-right">Kisaran gaji</span>
            <span className="text-right">Kuota</span>
            <span className="text-right">Portal</span>
          </div>
          <ul>
            {rows.map(({ inst, gajiMin, gajiMax, prodiCount, link }, i) => (
              <li
                key={inst.slug}
                className="group relative grid grid-cols-[1fr_auto] items-center gap-x-4 border-b border-[#F5F5F7] px-4 py-3.5 transition-colors last:border-b-0 hover:bg-[#FAFAFB] sm:px-5 lg:grid-cols-[1fr_72px_72px_150px_110px_64px]"
              >
                <Link href={`/instansi/${inst.slug}`} prefetch={false} className="flex min-w-0 items-center gap-3.5 after:absolute after:inset-0 after:content-['']">
                  <span className="relative inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#F5F5F7] transition-transform duration-300 group-hover:scale-105">
                    <InstansiLogo nama={inst.nama} logo={inst.logo} singkatan={inst.singkatan} size={30} />
                    {i < 3 && (
                      <span className="absolute -right-1 -top-1 inline-flex size-[18px] items-center justify-center rounded-full bg-[#DC2626] text-[10px] font-bold text-white ring-2 ring-white">
                        {i + 1}
                      </span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 block text-[14px] font-semibold leading-snug tracking-[-0.01em] text-ink transition-colors group-hover:text-[#DC2626] lg:truncate">{inst.nama}</span>
                    <span className="mt-0.5 block truncate text-[12px] text-muted lg:hidden">
                      {num(inst.jabatanCount)} jabatan · {num(prodiCount)} prodi{gajiRange(gajiMin, gajiMax) ? ` · ${gajiRange(gajiMin, gajiMax)}` : ""}
                    </span>
                    <span aria-hidden className="mt-1.5 block h-1 w-full max-w-[220px] overflow-hidden rounded-full bg-[#F0F0F3]">
                      <span className="block h-full rounded-full bg-[#DC2626]" style={{ width: `${Math.max(3, (inst.totalKuota / maxKuota) * 100)}%` }} />
                    </span>
                  </span>
                </Link>
                <span className="hidden text-right text-[13px] text-muted tabular-nums lg:block">{num(inst.jabatanCount)}</span>
                <span className="hidden text-right text-[13px] text-muted tabular-nums lg:block">{num(prodiCount)}</span>
                <span className="hidden text-right text-[13px] text-ink tabular-nums lg:block">{gajiRange(gajiMin, gajiMax) ?? "–"}</span>
                <span className="text-right">
                  <span className="block text-[17px] font-semibold leading-none tracking-[-0.03em] text-ink tabular-nums">{num(inst.totalKuota)}</span>
                  <span className="mt-1 block text-[11px] text-muted tabular-nums">{num(inst.totalFormasi)} formasi</span>
                </span>
                <span className="relative z-10 hidden text-right lg:block">
                  {link ? (
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Portal resmi ${inst.nama}`}
                      className="inline-flex size-8 items-center justify-center rounded-lg bg-[#F5F5F7] text-muted transition-colors hover:bg-ink hover:text-white"
                    >
                      <ArrowUpRight className="size-4" />
                    </a>
                  ) : (
                    <span className="text-[12px] text-muted">–</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {upcoming.length > 0 && (
        <section className="rounded-[26px] bg-[#F5F5F7] p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3.5">
            <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-ink">Menunggu update BKN</h2>
            <span className="text-[12px] text-muted">Muncul otomatis maks. 1 jam setelah dirilis</span>
          </div>
          <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((u) => (
              <li key={u.slug} className="flex items-center gap-3 rounded-2xl bg-white px-3.5 py-3">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#F5F5F7]">
                  <InstansiLogo nama={u.nama} logo={u.logo} singkatan={u.singkatan} size={26} className="opacity-60 grayscale" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium text-ink" title={u.nama}>
                    {u.nama}
                  </span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted">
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
            a: "Gunakan menu Statistik untuk melihat jumlah pelamar terbaru BKN, rasio pelamar dibanding kuota (ketat vs longgar), serta tren pergerakan peringkat tiap instansi.",
          },
          {
            q: "Dari mana kisaran gaji di tabel instansi berasal?",
            a: "Kisaran gaji minimum dan maksimum diambil langsung dari data resmi formasi yang diinput masing-masing instansi di portal SSCASN BKN.",
          },
        ] satisfies FaqItem[]}
      />
      </div>
    </div>
  );
}
