import type { Metadata } from "next";
import { SEO_LABEL, SITE_URL } from "@/lib/site";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { FormasiAuthModal } from "@/components/FormasiAuthModal";
import { FormasiCard } from "@/components/FormasiCard";
import { InstansiLogo } from "@/components/InstansiLogo";
import { AlertTriangle, ArrowUpRight, Calendar, ChevronDown, ChevronRight, FileText, GraduationCap, Layers, MapPin, Scale, Wallet } from "lucide-react";
import { Panel } from "@/components/Panel";
import { Breadcrumbs, JsonLd, SscasnButton } from "@/components/ui";
import { PageFaq, type FaqItem } from "@/components/PageFaq";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { CekSiapDaftar } from "@/components/CekSiapDaftar";
import { PrediksiPersainganPanel } from "@/components/PrediksiPersainganPanel";
import { getPrediksiFormasi } from "@/lib/prediksi-formasi";
import { syaratFormasi } from "@/lib/kesiapan";
import { FormasiActions } from "@/components/FormasiActions";
import { FormasiBackButton } from "@/components/FormasiBackButton";
import { ProdiFilterList } from "@/components/ProdiFilterList";
import { TargetFormasiButton } from "@/components/TargetFormasiButton";
import { INSTANSI_EDARAN_LIST } from "@/data/timeline-cpns-2026";
import { lokasiLabel, toCard } from "@/lib/card";
import { getDataset } from "@/lib/data";
import { gajiRange, jenjangLabel, num, tanggal, usiaRange } from "@/lib/format";
import { PENDAFTARAN_WINDOW } from "@/lib/jadwal";
import { getInstansiLink } from "@/lib/instansi-links";
import { prettyJabatan, titleCase } from "@/lib/normalize";
import { cleanDocText, extractAngkaSyarat, extractSyaratKritis, formatIpk, formatTinggiDetail } from "@/lib/syarat";
import type { Formasi } from "@/lib/types";

// Halaman detail formasi wajib login → render per-request (tidak di-cache statis).
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const f = (await getDataset()).byId.get(id);
  if (!f) return { title: "Formasi tidak ditemukan" };
  const jab = prettyJabatan(f.jabatan.nama);
  const instShort = f.instansi.singkatan || f.instansi.nama;
  const rawTitle = `${jab} · ${instShort}`;
  const title = rawTitle.length > 48 ? `${rawTitle.slice(0, 45).trimEnd()}…` : rawTitle;
  const rawDesc = `Formasi ${SEO_LABEL} ${jab} di ${instShort} (${num(f.jumlah)} kuota, ${f.lokasi.nama})${
    f.prodi.length ? `, ${f.prodi.length} prodi` : ""
  }. Cek syarat & dokumen SSCASN BKN.`;
  const description = rawDesc.length > 158 ? `${rawDesc.slice(0, 155).trimEnd()}…` : rawDesc;
  return {
    title,
    description,
    // Halaman detail formasi memerlukan login (modal auth), sehingga hindari soft-404/thin-content di Googlebot.
    robots: { index: false, follow: true },
    alternates: { canonical: `/formasi/${f.id}` },
    openGraph: { title, description, url: `/formasi/${f.id}` },
    twitter: { card: "summary_large_image", title, description },
  };
}

function jobPosting(f: Formasi) {
  const desc = [
    f.jobdesc,
    `Formasi ${f.jenisPengadaan} ${f.jenisFormasi} pada ${f.instansi.nama}, lokasi ${f.lokasi.nama}. Kuota ${f.jumlah}.`,
    f.prodi.length ? `Kualifikasi pendidikan: ${f.prodi.map((p) => p.raw).join(", ")}.` : null,
    "Pendaftaran resmi melalui sscasn.bkn.go.id.",
  ]
    .filter(Boolean)
    .join(" ");
  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: f.jabatan.nama,
    description: desc,
    datePosted: f.firstSeen,
    validThrough: PENDAFTARAN_WINDOW.end.toISOString(),
    employmentType: "FULL_TIME",
    identifier: { "@type": "PropertyValue", name: "SSCASN", value: f.id },
    hiringOrganization: {
      "@type": "Organization",
      name: f.instansi.nama,
      sameAs: `${SITE_URL}/instansi/${f.instansi.slug}`,
      ...(f.instansi.logo ? { logo: `${SITE_URL}${f.instansi.logo}` } : {}),
    },
    applicantLocationRequirements: { "@type": "Country", name: "Indonesia" },
    jobLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        streetAddress: f.lokasi.nama,
        addressLocality: f.lokasi.tipe === "kabkota" ? f.lokasi.nama : (f.lokasi.provinsi ?? f.lokasi.provinsiList[0] ?? "Jakarta Pusat"),
        addressRegion: f.lokasi.provinsi ?? f.lokasi.provinsiList[0] ?? "DKI Jakarta",
        addressCountry: "ID",
      },
    },
    totalJobOpenings: f.jumlah,
    directApply: false,
    ...(f.gaji.min || f.gaji.max
      ? {
          baseSalary: {
            "@type": "MonetaryAmount",
            currency: "IDR",
            value: { "@type": "QuantitativeValue", minValue: f.gaji.min ?? f.gaji.max, maxValue: f.gaji.max ?? f.gaji.min, unitText: "MONTH" },
          },
        }
      : {}),
  };
}


export default async function FormasiPage({ params }: Props) {
  const [{ id }, user] = await Promise.all([params, getCurrentUser()]);
  const ds = await getDataset();
  const f = ds.byId.get(id);
  if (!f) notFound();

  if (!user) {
    const jab = prettyJabatan(f.jabatan.nama);
    const lokasi = lokasiLabel(f.lokasi.nama, f.instansi.nama);
    return (
      <div className="relative min-h-[75vh]">
        <div className="container-page py-8 sm:py-10 select-none pointer-events-none" aria-hidden="true">
          <div className="rounded-[24px] border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <div className="flex items-start gap-4">
              <InstansiLogo nama={f.instansi.nama} logo={f.instansi.logo} singkatan={f.instansi.singkatan} size={52} />
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-semibold text-slate-500">{f.instansi.nama}</p>
                <h1 className="mt-1 text-[22px] font-bold tracking-[-0.02em] text-ink sm:text-[26px]">{jab}</h1>
                <p className="mt-1.5 text-[13px] text-slate-500">{lokasi}</p>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 blur-[5px] sm:grid-cols-4">
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-[11px] text-slate-400">Kebutuhan</p>
                <p className="mt-1 text-[18px] font-bold text-ink">{num(f.jumlah)} kursi</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-[11px] text-slate-400">Estimasi Rasio</p>
                <p className="mt-1 text-[18px] font-bold text-ink">~XX org / kursi</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-[11px] text-slate-400">Rentang Gaji</p>
                <p className="mt-1 text-[16px] font-bold text-ink">{gajiRange(f.gaji.min, f.gaji.max)}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-[11px] text-slate-400">Kualifikasi</p>
                <p className="mt-1 text-[16px] font-bold text-ink">{f.prodi.length} prodi</p>
              </div>
            </div>
            <div className="mt-6 space-y-3 blur-[6px] opacity-65">
              <div className="h-24 rounded-2xl bg-slate-100" />
              <div className="h-32 rounded-2xl bg-slate-100" />
            </div>
          </div>
        </div>
        <FormasiAuthModal
          formasiId={f.id}
          jabatan={jab}
          instansi={f.instansi.nama}
          instansiLogo={f.instansi.logo}
          instansiSingkatan={f.instansi.singkatan}
          kuota={f.jumlah}
        />
      </div>
    );
  }

  const prodiSlugs = new Set(f.prodi.map((p) => p.slug));
  const sameJabatan = ds.list.filter((x) => x.id !== f.id && x.jabatan.slug === f.jabatan.slug).slice(0, 4);
  const sameInstansiProdi = prodiSlugs.size
    ? ds.list
        .filter((x) => x.id !== f.id && x.instansi.slug === f.instansi.slug && x.jabatan.slug !== f.jabatan.slug && x.prodi.some((p) => prodiSlugs.has(p.slug)))
        .slice(0, 4)
    : [];
  const wajib = f.persyaratan.filter((p) => p.wajib);
  const opsional = f.persyaratan.filter((p) => !p.wajib);

  const docs = [...wajib, ...opsional];
  const scopedDocs = docs.filter((p) => p.scope === "jabatan" || p.scope === "lokasi");
  const generalDocs = docs.filter((p) => !p.scope);
  const angkaSyarat = extractAngkaSyarat(docs, f.jenisFormasi);
  const tinggiDetail = formatTinggiDetail(angkaSyarat);
  const lokasi = lokasiLabel(f.lokasi.nama, f.instansi.nama);
  // "SLTA Sederajat" sudah tercakup kalimat "semua jurusan SMA/SLTA"; jangan ditulis dua kali.
  const prodiShown = f.terbukaSemuaJurusan.includes("SLTA") ? f.prodi.filter((p) => !/sederajat/.test(p.slug)) : f.prodi;
  const JOBDESC_MAX = 360;
  const facts: { label: string; value: React.ReactNode; icon: React.ReactNode }[] = [
    {
      label: "Lokasi Penempatan",
      icon: <MapPin aria-hidden className="size-3.5 shrink-0 text-[#DC2626]" />,
      value:
        f.lokasi.tipe === "unit" ? (
          <span>{lokasi}</span>
        ) : (
          <Link href={`/lokasi/${f.lokasi.slug}`} className="transition-colors hover:text-[#B91C1C]">
            {lokasi}
          </Link>
        ),
    },
    {
      label: "Batas Usia",
      icon: <Calendar aria-hidden className="size-3.5 shrink-0 text-slate-400" />,
      value: usiaRange(f.usia.min, f.usia.max) ?? "–",
    },
    {
      label: "Penghasilan / Bulan",
      icon: <Wallet aria-hidden className="size-3.5 shrink-0 text-slate-400" />,
      value: gajiRange(f.gaji.min, f.gaji.max) ?? "–",
    },
    {
      label: "Persaingan Prodi",
      icon: <GraduationCap aria-hidden className="size-3.5 shrink-0 text-slate-400" />,
      value:
        f.terbukaSemuaJurusan.length > 0
          ? "Terbuka semua jurusan"
          : prodiShown.length === 1
            ? "Khusus 1 prodi (eksklusif)"
            : prodiShown.length > 1
              ? `${num(prodiShown.length)} prodi (${(f.jumlah / prodiShown.length).toFixed(1).replace(".", ",")} kuota/prodi)`
              : "–",
    },
  ];

  const link = getInstansiLink(f.instansi.nama);
  const hasEdaran = INSTANSI_EDARAN_LIST.some((e) => e.slug === f.instansi.slug);
  const tags = extractSyaratKritis(docs);
  const ramah = f.disabilitas === true || f.jenisFormasi === "PENYANDANG DISABILITAS";
  const similarList = [...sameJabatan, ...sameInstansiProdi].slice(0, 6);
  const prediksi = getPrediksiFormasi(ds, f);

  return (
    <div className="bg-white pb-28 md:pb-20">
      {/* Google meminta lowongan yang sudah tutup tidak lagi ditandai JobPosting */}
      {Date.now() <= PENDAFTARAN_WINDOW.end.getTime() && <JsonLd data={jobPosting(f)} />}

      {/* HEADER FRAMED SKY-LIGHT — SIMETRIS, BERSIH & SEIMBANG */}
      <div className="container-page pt-2">
        <header className="relative rounded-[24px] border border-slate-200/80 bg-[#EFF5FD] sm:rounded-[28px]">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-[24px] sm:rounded-[28px]"
            style={{
              background:
                "radial-gradient(62% 110% at 90% 15%, rgba(147, 197, 253, 0.45) 0%, rgba(191, 219, 254, 0.25) 48%, transparent 76%), radial-gradient(45% 85% at 6% 100%, rgba(254, 226, 226, 0.28) 0%, transparent 65%), linear-gradient(105deg, #F8FAFD 0%, #EEF4FC 55%, #E3EEFC 100%)",
            }}
          />
          <div className="relative px-4 py-4 sm:px-8 sm:py-6">
            {/* Baris 1: Kembali + Breadcrumb (Kiri) · Aksi Ringan Simpan & Bagikan (Kanan) */}
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex min-w-0 items-center gap-2 text-[12px] font-medium text-muted">
                <FormasiBackButton />
                <div className="hidden min-w-0 truncate sm:block">
                  <Breadcrumbs
                    items={[
                      { href: `/instansi/${f.instansi.slug}`, label: f.instansi.singkatan || f.instansi.nama },
                      { label: prettyJabatan(f.jabatan.nama) },
                    ]}
                  />
                </div>
              </div>
              <div className="no-print flex items-center gap-2">
                <span className="hidden sm:inline-flex">
                  <FormasiActions id={f.id} variant="detail" />
                </span>
                <CopyLinkButton title={prettyJabatan(f.jabatan.nama)} shortPath={`/f/${f.id.replace(/-/g, "").slice(0, 8)}`} />
              </div>
            </div>

            {/* Baris 2: Identitas Formasi (Kiri) · Kuota + Aksi Utama (Kanan) — Rapat & Sejajar Atas */}
            <div className="mt-3.5 flex flex-col justify-between gap-4 sm:mt-4 sm:gap-5 lg:flex-row lg:items-center">
              <div className="flex min-w-0 items-start gap-3 sm:items-center sm:gap-4">
                <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-2xs sm:size-16 sm:p-2">
                  <InstansiLogo nama={f.instansi.nama} logo={f.instansi.logo} singkatan={f.instansi.singkatan} size={42} />
                </span>
                <div className="min-w-0">
                  <Link
                    href={`/instansi/${f.instansi.slug}`}
                    className="inline-block text-[12.5px] font-medium text-slate-600 transition-colors hover:text-[#DC2626] sm:text-[13px]"
                  >
                    {f.instansi.nama}
                  </Link>
                  <h1 className="mt-0.5 text-[19px] font-bold leading-[1.2] tracking-[-0.025em] text-ink sm:text-[27px] sm:leading-[1.18] sm:tracking-[-0.03em]">
                    {prettyJabatan(f.jabatan.nama)}
                  </h1>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                    <span className="text-ink">{f.jabatan.kode}</span>
                    <span aria-hidden className="text-slate-300">·</span>
                    <span>{f.jenisPengadaan}</span>
                    <span aria-hidden className="text-slate-300">·</span>
                    <span className="font-sans font-medium normal-case tracking-normal text-slate-600">
                      {titleCase(f.jenisFormasi)}
                    </span>
                    <span aria-hidden className="text-slate-300">·</span>
                    <span className="font-sans font-normal normal-case tracking-normal text-muted">
                      {f.event.nama.replace(/^Seleksi\s+/i, "")}
                    </span>
                    {f.butuhStr && (
                      <>
                        <span aria-hidden className="text-slate-300">·</span>
                        <span className="text-amber-700">Butuh STR</span>
                      </>
                    )}
                    {ramah && (
                      <>
                        <span aria-hidden className="text-slate-300">·</span>
                        <span className="text-emerald-600">Ramah Disabilitas</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Kanan: Kuota Ringkas + Tombol Aksi Utama (Kompak di Mobile, Sejajar di Desktop) */}
              <div className="flex shrink-0 flex-row flex-wrap items-center justify-between gap-3 border-t border-slate-300/50 pt-3.5 sm:border-t-0 sm:pt-0 lg:flex-col lg:items-end lg:gap-2.5">
                <div className="flex items-baseline gap-1.5 sm:gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-muted sm:text-[10.5px]">
                    Kuota
                  </span>
                  <span className="font-mono text-[26px] font-bold leading-none tracking-[-0.035em] text-[#DC2626] tabular-nums sm:text-[32px]">
                    {num(f.jumlah)}
                  </span>
                  <span className="text-[12.5px] font-medium text-slate-600 sm:text-[13px]">formasi</span>
                </div>

                <div className="no-print flex flex-wrap items-center gap-2">
                  <TargetFormasiButton formasiId={f.id} instansiSlug={f.instansi.slug} instansiNama={f.instansi.nama} />
                  <span className="hidden sm:inline-flex">
                    <SscasnButton copyText={f.jabatan.nama} />
                  </span>
                </div>
              </div>
            </div>

            {/* Baris 3: 4 Kolom Fakta (2 Kolom Kompak di Mobile, 4 Kolom di Desktop) */}
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3.5 border-t border-slate-300/60 pt-4 sm:mt-5 sm:gap-4 sm:pt-4.5 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-slate-300/60">
              {facts.map((x, idx) => (
                <div
                  key={x.label}
                  className={`min-w-0 ${idx === 0 ? "col-span-2 sm:col-span-1 lg:pr-5" : idx === facts.length - 1 ? "col-span-2 sm:col-span-1 lg:pl-5" : "lg:px-5"}`}
                >
                  <dt className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
                    {x.icon}
                    <span>{x.label}</span>
                  </dt>
                  <dd className="mt-1 text-[13px] font-semibold leading-snug text-ink sm:mt-1.5 sm:text-[13.5px]">{x.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </header>
      </div>

      <div className="container-page pt-4 sm:pt-7">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_340px]">
          <div className="min-w-0 space-y-4">
            <PrediksiPersainganPanel data={prediksi} />
            <Panel title="Kualifikasi pendidikan" aside={prodiShown.length ? `${prodiShown.length} prodi` : undefined}>
              {f.terbukaSemuaJurusan.length > 0 && (
                <p className="flex items-center gap-2 border-b border-[#F0F0F3] bg-red-50/60 px-4 py-2.5 text-[12.5px] font-semibold text-[#B91C1C] sm:px-5">
                  <Layers aria-hidden className="size-4" />
                  Terbuka untuk semua jurusan {f.terbukaSemuaJurusan.map(jenjangLabel).join(", ")}
                </p>
              )}
              {f.mapel ? (
                <p className="px-4 py-4 text-[13.5px] text-ink sm:px-5">
                  Mapel <strong className="font-semibold">{titleCase(f.mapel)}</strong>
                  <span className="block text-[12.5px] text-muted">Kualifikasi pendidikan lihat pengumuman resmi.</span>
                </p>
              ) : (
                prodiShown.length > 0 && (
                  <ProdiFilterList
                    prodi={prodiShown.map((p) => ({
                      slug: p.slug,
                      label: titleCase(p.label),
                      rawTitle: [p.raw, ...p.rawLain].join(" / "),
                    }))}
                  />
                )
              )}
              {f.pendidikanRaw && (
                <details className="group/raw border-t border-[#F0F0F3]">
                  <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-2.5 text-[12px] font-medium text-muted hover:text-ink sm:px-5">
                    Teks asli SSCASN
                    <ChevronDown aria-hidden className="size-3.5 transition-transform group-open/raw:rotate-180" />
                  </summary>
                  <p className="mx-4 mb-4 rounded-xl bg-[#F5F5F7] p-3 font-mono text-[12px] leading-relaxed text-ink sm:mx-5">{f.pendidikanRaw}</p>
                </details>
              )}
            </Panel>

            <Panel title="Dokumen persyaratan" aside={`${wajib.length} wajib${opsional.length ? ` · ${opsional.length} opsional` : ""}`}>
              {(tags.length > 0 || angkaSyarat.ipkMin !== null || tinggiDetail) && (
                <div className="flex flex-wrap items-center gap-1.5 border-b border-[#F0F0F3] px-4 py-3 sm:px-5" aria-label="Ringkasan syarat kritis">
                  <AlertTriangle aria-hidden className="size-3.5 text-amber-600" />
                  {angkaSyarat.ipkMin !== null && (
                    <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[11.5px] font-semibold text-indigo-800 tabular-nums">
                      IPK ≥ {formatIpk(angkaSyarat.ipkMin)}
                    </span>
                  )}
                  {tinggiDetail && (
                    <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[11.5px] font-semibold text-amber-900 tabular-nums">
                      Tinggi: {tinggiDetail}
                    </span>
                  )}
                  {tags.map((t) => (
                    <span key={t.id} className={`rounded-md px-1.5 py-0.5 text-[11.5px] font-medium ${t.tone === "warn" ? "bg-amber-50 text-amber-800" : "bg-[#F5F5F7] text-muted"}`}>
                      {t.label}
                    </span>
                  ))}
                </div>
              )}
              {scopedDocs.length > 0 ? (
                <div>
                  <div className="flex items-center justify-between border-b border-red-100 bg-red-50/60 px-4 py-2 text-[11.5px] font-semibold text-[#B91C1C] sm:px-5">
                    <span>Syarat khusus jabatan / lokasi ini</span>
                    <span className="tabular-nums">{scopedDocs.length} dokumen</span>
                  </div>
                  <ol>
                    {scopedDocs.map((p, i) => {
                      const text = cleanDocText(p.nama);
                      return (
                        <li key={`s-${i}`} className="border-b border-[#F5F5F7] bg-red-50/20 last:border-b-0">
                          <details className="group/doc">
                            <summary className="flex cursor-pointer list-none items-start gap-3 px-4 py-3 text-[13px] transition-colors hover:bg-red-50/40 sm:px-5">
                              <span
                                className={`mt-px inline-flex size-[22px] shrink-0 items-center justify-center rounded-full text-[10.5px] font-semibold tabular-nums ${p.wajib ? "bg-[#DC2626] text-white" : "bg-[#F5F5F7] text-muted"}`}
                              >
                                {i + 1}
                              </span>
                              <span className="min-w-0 flex-1 text-ink">
                                <span className="line-clamp-2 font-medium sm:line-clamp-1 group-open/doc:line-clamp-none group-open/doc:leading-relaxed">{text}</span>
                                <span className="mt-1 flex flex-wrap items-center gap-1.5">
                                  <span className="rounded bg-red-100/80 px-1.5 py-0.5 text-[10.5px] font-semibold text-[#B91C1C]">
                                    {p.scope === "lokasi" ? "Khusus lokasi ini" : "Khusus jabatan ini"}
                                  </span>
                                  {p.khusus && <span className="text-[11.5px] text-muted">Formasi {titleCase(p.khusus)}</span>}
                                </span>
                              </span>
                              <span className="flex shrink-0 items-center gap-1.5 pt-px">
                                <span className={`text-[11px] font-semibold uppercase tracking-[0.06em] ${p.wajib ? "text-[#DC2626]" : "text-muted"}`}>
                                  {p.wajib ? "Wajib" : "Opsional"}
                                </span>
                                <ChevronDown aria-hidden className="size-3.5 text-slate-400 transition-transform group-open/doc:rotate-180 group-open/doc:text-ink" />
                              </span>
                            </summary>
                          </details>
                        </li>
                      );
                    })}
                  </ol>
                  {generalDocs.length > 0 && (
                    <>
                      <div className="flex items-center justify-between border-y border-[#F0F0F3] bg-[#FAFAFB] px-4 py-2 text-[11.5px] font-semibold text-muted sm:px-5">
                        <span>Dokumen umum instansi</span>
                        <span className="tabular-nums">{generalDocs.length} dokumen</span>
                      </div>
                      <ol>
                        {generalDocs.map((p, i) => {
                          const text = cleanDocText(p.nama);
                          return (
                            <li key={`g-${i}`} className="border-b border-[#F5F5F7] last:border-b-0">
                              <details className="group/doc">
                                <summary className="flex cursor-pointer list-none items-start gap-3 px-4 py-3 text-[13px] transition-colors hover:bg-[#FAFAFB] sm:px-5">
                                  <span
                                    className={`mt-px inline-flex size-[22px] shrink-0 items-center justify-center rounded-full text-[10.5px] font-semibold tabular-nums ${p.wajib ? "bg-ink text-white" : "bg-[#F5F5F7] text-muted"}`}
                                  >
                                    {scopedDocs.length + i + 1}
                                  </span>
                                  <span className="min-w-0 flex-1 text-ink">
                                    <span className="line-clamp-2 sm:line-clamp-1 group-open/doc:line-clamp-none group-open/doc:leading-relaxed">{text}</span>
                                    {p.khusus && <span className="mt-1 hidden text-[12px] text-muted group-open/doc:block">Khusus formasi {titleCase(p.khusus)}</span>}
                                  </span>
                                  <span className="flex shrink-0 items-center gap-1.5 pt-px">
                                    <span className={`text-[11px] font-semibold uppercase tracking-[0.06em] ${p.wajib ? "text-[#DC2626]" : "text-muted"}`}>
                                      {p.wajib ? "Wajib" : "Opsional"}
                                    </span>
                                    <ChevronDown aria-hidden className="size-3.5 text-slate-400 transition-transform group-open/doc:rotate-180 group-open/doc:text-ink" />
                                  </span>
                                </summary>
                              </details>
                            </li>
                          );
                        })}
                      </ol>
                    </>
                  )}
                </div>
              ) : (
                <ol>
                  {docs.map((p, i) => {
                    const text = cleanDocText(p.nama);
                    return (
                      <li key={i} className="border-b border-[#F5F5F7] last:border-b-0">
                        <details className="group/doc">
                          <summary className="flex cursor-pointer list-none items-start gap-3 px-4 py-3 text-[13px] transition-colors hover:bg-[#FAFAFB] sm:px-5">
                            <span
                              className={`mt-px inline-flex size-[22px] shrink-0 items-center justify-center rounded-full text-[10.5px] font-semibold tabular-nums ${p.wajib ? "bg-[#DC2626] text-white" : "bg-[#F5F5F7] text-muted"}`}
                            >
                              {i + 1}
                            </span>
                            <span className="min-w-0 flex-1 text-ink">
                              <span className="line-clamp-2 sm:line-clamp-1 group-open/doc:line-clamp-none group-open/doc:leading-relaxed">{text}</span>
                              {p.khusus && <span className="mt-1 hidden text-[12px] text-muted group-open/doc:block">Khusus formasi {titleCase(p.khusus)}</span>}
                            </span>
                            <span className="flex shrink-0 items-center gap-1.5 pt-px">
                              <span className={`text-[11px] font-semibold uppercase tracking-[0.06em] ${p.wajib ? "text-[#DC2626]" : "text-muted"}`}>
                                {p.wajib ? "Wajib" : "Opsional"}
                              </span>
                              <ChevronDown aria-hidden className="size-3.5 text-slate-400 transition-transform group-open/doc:rotate-180 group-open/doc:text-ink" />
                            </span>
                          </summary>
                        </details>
                      </li>
                    );
                  })}
                  {!docs.length && <li className="px-5 py-4 text-[13px] text-muted">Tidak dicantumkan.</li>}
                </ol>
              )}
            </Panel>

            {f.jobdesc && (
              <Panel title="Uraian tugas">
                <div className="px-4 py-4 text-[13.5px] leading-relaxed text-ink sm:px-5">
                  {f.jobdesc.length <= JOBDESC_MAX ? (
                    <p className="max-w-2xl">{f.jobdesc}</p>
                  ) : (
                    <details className="group/jd max-w-2xl">
                      <summary className="cursor-pointer list-none group-open/jd:hidden">
                        {f.jobdesc.slice(0, JOBDESC_MAX).replace(/\s+\S*$/, "")}… <span className="font-medium text-[#DC2626] hover:underline">Baca selengkapnya</span>
                      </summary>
                      <p>{f.jobdesc}</p>
                    </details>
                  )}
                </div>
              </Panel>
            )}
          </div>

          <aside className="min-w-0">
            <div className="space-y-4 lg:sticky lg:top-20">
              <Panel title="Detail & verifikasi">
                <dl>
                  {(
                    [
                      ...(angkaSyarat.ipkMin !== null ? ([["IPK minimal", <span key="ipk" className="font-semibold text-indigo-700 tabular-nums">≥ {formatIpk(angkaSyarat.ipkMin)}</span>]] as [string, React.ReactNode][]) : []),
                      ...(tinggiDetail ? ([["Tinggi badan", <span key="tb" className="font-semibold text-amber-800 tabular-nums">{tinggiDetail}</span>]] as [string, React.ReactNode][]) : []),
                      ["Butuh STR", f.butuhStr ? <span className="text-amber-700">Ya, wajib STR</span> : "Tidak dicantumkan"],
                      ["Ramah disabilitas", ramah ? <span className="text-emerald-700">Ya</span> : f.disabilitas === false ? "Tidak" : "Tidak dicantumkan"],
                      ["Pertama terlihat", tanggal(f.firstSeen)],
                      ["Riwayat kuota", f.riwayatKuota.length ? f.riwayatKuota.map((r) => `${num(r.from)} → ${num(r.to)} (${tanggal(r.at)})`).join(", ") : "Belum berubah"],
                      [
                        "Lokasi di SSCASN",
                        f.lokasi.tipe === "unit" ? (
                          <>
                            {f.lokasi.nama}
                            <span className="mt-1 block text-[11.5px] font-normal text-muted">Kode unit kerja dari SSCASN. Lokasi penempatan lihat pengumuman resmi instansi.</span>
                          </>
                        ) : (
                          f.lokasi.nama
                        ),
                      ],
                    ] as [string, React.ReactNode][]
                  ).map(([k, v]) => (
                    <div key={k} className="border-b border-[#F5F5F7] px-4 py-3 last:border-b-0">
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">{k}</dt>
                      <dd className="mt-1 text-[13px] font-medium text-ink">{v}</dd>
                    </div>
                  ))}
                </dl>
              </Panel>

              {Date.now() <= PENDAFTARAN_WINDOW.end.getTime() && (
                <CekSiapDaftar
                  formasiId={f.id}
                  syarat={syaratFormasi(f)}
                  dokumen={wajib.filter((p) => !p.khusus || p.khusus === f.jenisFormasi).map((p) => cleanDocText(p.nama))}
                  linkInstansi={hasEdaran ? `/informasi?instansi=${f.instansi.slug}` : "/informasi"}
                />
              )}

              <div className="space-y-2 rounded-[24px] bg-[#F5F5F7] p-3">
                {hasEdaran && (
                  <Link
                    href={`/informasi?instansi=${f.instansi.slug}`}
                    className="no-print group flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 text-[13px] font-semibold text-[#DC2626] transition-colors hover:bg-red-50/40"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <FileText aria-hidden className="size-4 shrink-0" />
                      <span className="truncate">Rangkuman &amp; PDF Edaran</span>
                    </span>
                    <ChevronRight aria-hidden className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                )}
                {link && (
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="no-print group flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 text-[13px] font-medium text-ink transition-colors hover:text-[#DC2626]"
                  >
                    <span className="truncate">{link.label}</span>
                    <ArrowUpRight aria-hidden className="size-4 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </a>
                )}
                <p className="px-2 pt-1 text-[12px] leading-relaxed text-muted">
                  Data:{" "}
                  <a href="https://sscasn.bkn.go.id/daftar-formasi/" className="underline underline-offset-2 hover:text-ink" rel="noopener">
                    SSCASN BKN
                  </a>
                  . Selalu cek ulang di situs resmi sebelum mendaftar.
                </p>
              </div>
            </div>
          </aside>
        </div>

        {similarList.length > 0 && (
          <Panel
            className="mt-4"
            title="Formasi serupa"
            aside={
              <Link href={`/jabatan/${f.jabatan.slug}`} className="font-medium text-[#DC2626] hover:underline">
                Semua formasi jabatan ini
              </Link>
            }
          >
            <div className="grid grid-cols-1 divide-y divide-[#F0F0F3] md:grid-cols-2 md:divide-y-0">
              {similarList.map((x) => (
                <div
                  key={x.id}
                  className="flex flex-col justify-between border-[#F0F0F3] md:border-b md:odd:border-r"
                >
                  <FormasiCard inset f={toCard(x)} highlight={[...prodiSlugs]} />
                  <div className="flex items-center justify-end border-t border-[#F5F5F7] bg-[#FAFAFB]/70 px-4 py-2 sm:px-5">
                    <Link
                      href={`/dashboard?tab=bandingkan&ids=${encodeURIComponent(`${f.id},${x.id}`)}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3 py-1 text-[11.5px] font-semibold text-ink transition-colors hover:border-[#DC2626]/40 hover:bg-[#FEF2F2]/60 hover:text-[#DC2626]"
                    >
                      <Scale aria-hidden className="size-3 text-[#DC2626]" />
                      <span>Bandingkan dengan ini</span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        )}

        <div className="mt-12">
          <PageFaq
            title={`Pertanyaan seputar ${prettyJabatan(f.jabatan.nama)}`}
            items={[
              {
                q: `Bagaimana cara mendaftar formasi ${prettyJabatan(f.jabatan.nama)} di ${f.instansi.nama}?`,
                a: `Pendaftaran dilakukan secara daring melalui portal resmi sscasn.bkn.go.id. Gunakan nama jabatan dan kode ${f.jabatan.kode} sebagai referensi saat memilih formasi dan mengunggah dokumen persyaratan.`,
              },
              {
                q: "Apakah nama prodi di ijazah harus sama persis dengan daftar kualifikasi pendidikan?",
                a: "Ya. Sesuai ketentuan verifikasi administrasi SSCASN BKN, nomenklatur program studi di ijazah harus sesuai dengan kualifikasi pendidikan yang ditetapkan instansi agar terhindar dari status Tidak Memenuhi Syarat (TMS).",
              },
              {
                q: "Di mana saya bisa melihat syarat khusus dan surat edaran resmi instansi ini?",
                a: `Anda dapat membaca rangkuman syarat khusus di halaman ini dan memeriksa PDF surat edaran resmi ${f.instansi.nama} di menu Informasi atau langsung melalui portal resmi instansi.`,
              },
              {
                q: "Bagaimana persiapan ujian untuk formasi ini?",
                a: "Tahap pertama adalah SKD CAT (TWK, TIU, TKP — 110 soal 100 menit) dengan ambang batas resmi BKN, dilanjutkan SKB (bobot 60%). Anda bisa menyimpan formasi ini sebagai Target Formasi untuk latihan CAT di Portal CPNS.",
              },
            ] satisfies FaqItem[]}
          />
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-line/80 bg-white/95 px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:hidden">
        <FormasiActions id={f.id} variant="detail" />
        <SscasnButton copyText={f.jabatan.nama} className="flex-1" />
      </div>
    </div>
  );
}
