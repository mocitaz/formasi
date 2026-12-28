import type { Metadata } from "next";
import { SEO_LABEL, SITE_URL } from "@/lib/site";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { FormasiAuthModal } from "@/components/FormasiAuthModal";
import { InstansiLogo } from "@/components/InstansiLogo";
import { ChevronDown } from "lucide-react";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { PageBanner } from "@/components/PageBanner";
import { PageFaq, type FaqItem } from "@/components/PageFaq";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { PrediksiPersainganPanel } from "@/components/PrediksiPersainganPanel";
import { getPrediksiFormasi } from "@/lib/prediksi-formasi";
import { FormasiActions } from "@/components/FormasiActions";
import { ProdiFilterList } from "@/components/ProdiFilterList";
import { TargetFormasiButton } from "@/components/TargetFormasiButton";
import { lokasiLabel } from "@/lib/card";
import { getDataset } from "@/lib/data";
import { gajiRange, jenjangLabel, num, usiaRange } from "@/lib/format";
import { jadwalTahap, PENDAFTARAN_WINDOW } from "@/lib/jadwal";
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


const LAYOUT = "container-page mt-8 grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-16";
const PANEL = "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6";
const LATIHAN = "inline-flex h-11 items-center justify-center rounded-full bg-maroon-600 px-5 text-sm font-medium text-white hover:bg-maroon-700";
const SECTION = "border-t border-slate-200 pt-8";
const HEADING = "text-[16px] font-semibold tracking-tight text-ink";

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
        <div className="pointer-events-none select-none" aria-hidden="true">
          <PageBanner fullBleed compact photo="korpriDuo" eyebrow={f.instansi.nama} title={jab} desc={lokasi}
            logo={<InstansiLogo nama={f.instansi.nama} logo={f.instansi.logo} singkatan={f.instansi.singkatan} size={40} />} />
          <div className={LAYOUT}>
            <div className="space-y-6 blur-[6px]">
              {[40, 75, 60, 85, 50, 70].map((w, i) => <div key={i} className="h-4 rounded bg-slate-100" style={{ width: `${w}%` }} />)}
            </div>
            <dl className={`${PANEL} space-y-4 text-[13.5px] blur-[5px]`}>
              <div className="flex justify-between"><dt>Kuota</dt><dd className="font-semibold">{num(f.jumlah)}</dd></div>
              <div className="flex justify-between"><dt>Penghasilan</dt><dd className="font-semibold">{gajiRange(f.gaji.min, f.gaji.max)}</dd></div>
              <div className="flex justify-between"><dt>Pendidikan</dt><dd className="font-semibold">{f.prodi.length} prodi</dd></div>
            </dl>
          </div>
        </div>
        <FormasiAuthModal
          formasiId={f.id}
          instansi={f.instansi.nama}
          instansiLogo={f.instansi.logo}
          instansiSingkatan={f.instansi.singkatan}
        />
      </div>
    );
  }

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
  const facts: [string, React.ReactNode][] = [
    ["Lokasi", f.lokasi.tipe === "unit" ? lokasi : <Link href={`/lokasi/${f.lokasi.slug}`} className="hover:text-maroon-700">{lokasi}</Link>],
    ["Penghasilan", gajiRange(f.gaji.min, f.gaji.max) ?? "–"],
    ["Usia", usiaRange(f.usia.min, f.usia.max) ?? "–"],
    [
      "Pendidikan",
      f.terbukaSemuaJurusan.length > 0
        ? `Semua ${f.terbukaSemuaJurusan.map(jenjangLabel).join("/")}`
        : prodiShown.length > 1
          ? `${num(prodiShown.length)} prodi (${(f.jumlah / prodiShown.length).toFixed(1).replace(".", ",")} kuota/prodi)`
          : prodiShown.length === 1 ? "Khusus 1 prodi" : "–",
    ],
  ];
  if (angkaSyarat.ipkMin !== null) facts.push(["IPK minimal", formatIpk(angkaSyarat.ipkMin)]);
  if (tinggiDetail) facts.push(["Tinggi badan", tinggiDetail]);
  facts.push(["Jenis", titleCase(f.jenisFormasi)], ["Kode jabatan", f.jabatan.kode]);

  const catatan = [
    f.butuhStr && "butuh STR",
    (f.disabilitas === true || f.jenisFormasi === "PENYANDANG DISABILITAS") && "ramah disabilitas",
    ...extractSyaratKritis(docs).slice(0, 3).map((t) => t.label),
  ].filter(Boolean);
  const prediksi = getPrediksiFormasi(ds, f);

  return (
    <div className="bg-white pb-28 md:pb-20">
      {/* Google meminta lowongan yang sudah tutup tidak lagi ditandai JobPosting */}
      {Date.now() <= PENDAFTARAN_WINDOW.end.getTime() && <JsonLd data={jobPosting(f)} />}

      <PageBanner
        fullBleed
        compact
        photo="korpriDuo"
        eyebrow={
          <Breadcrumbs
            items={[
              { href: "/cari", label: "Formasi" },
              { href: `/instansi/${f.instansi.slug}`, label: f.instansi.singkatan || f.instansi.nama },
              { label: prettyJabatan(f.jabatan.nama) },
            ]}
          />
        }
        logo={<InstansiLogo nama={f.instansi.nama} logo={f.instansi.logo} singkatan={f.instansi.singkatan} size={40} />}
        title={prettyJabatan(f.jabatan.nama)}
        desc={<Link href={`/instansi/${f.instansi.slug}`} className="hover:text-maroon-700">{f.instansi.nama}</Link>}
      />

      <div className={LAYOUT}>
        {/* Panel tindakan: di HP tampil lebih dulu, di desktop menempel di kanan */}
        <aside aria-label="Ringkasan formasi" className={`${PANEL} min-w-0 lg:sticky lg:top-20 lg:order-last`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[12.5px] text-slate-500">Kuota</p>
              <p className="mt-1 text-[28px] leading-none font-semibold tracking-tight tabular-nums">{num(f.jumlah)}</p>
            </div>
            <div className="no-print flex items-center gap-1.5">
              <span className="max-sm:hidden"><FormasiActions id={f.id} variant="detail" /></span>
              <CopyLinkButton title={prettyJabatan(f.jabatan.nama)} shortPath={`/f/${f.id.replace(/-/g, "").slice(0, 8)}`} />
            </div>
          </div>
          <dl className="mt-5 divide-y divide-slate-100 border-t border-slate-100 text-[13px]">
            {facts.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-5 py-2.5">
                <dt className="shrink-0 text-slate-500">{label}</dt>
                <dd className="min-w-0 text-right font-medium tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="no-print mt-4 space-y-2">
            <Link href="/tryout" className={`${LATIHAN} w-full max-sm:hidden`}>Latihan SKD untuk formasi ini</Link>
            <TargetFormasiButton formasiId={f.id} instansiSlug={f.instansi.slug} instansiNama={f.instansi.nama} />
          </div>
        </aside>

        <div className="min-w-0 space-y-8">
          <section>
            <h2 className={HEADING}>Persaingan</h2>
            <PrediksiPersainganPanel data={prediksi} />
          </section>

          <section className={SECTION}>
            <h2 className={HEADING}>Kualifikasi pendidikan</h2>
            {f.terbukaSemuaJurusan.length > 0 && (
              <p className="mt-2 text-[13.5px] text-slate-600">Terbuka untuk semua jurusan {f.terbukaSemuaJurusan.map(jenjangLabel).join("/")}.</p>
            )}
            {f.mapel ? (
              <p className="mt-2 text-[13.5px] text-slate-600">
                Mapel <strong className="font-semibold text-ink">{titleCase(f.mapel)}</strong>
              </p>
            ) : prodiShown.length > 0 ? (
              <ProdiFilterList
                prodi={prodiShown.map((p) => ({
                  slug: p.slug,
                  label: titleCase(p.label),
                  rawTitle: [p.raw, ...p.rawLain].join(" / "),
                }))}
              />
            ) : null}
            {f.pendidikanRaw && (
              <details className="group/raw mt-3">
                <summary className="inline-flex min-h-8 cursor-pointer list-none items-center gap-1 text-[12.5px] text-slate-500 hover:text-ink [&::-webkit-details-marker]:hidden">
                  Teks asli SSCASN
                  <ChevronDown aria-hidden className="size-3.5 group-open/raw:rotate-180" />
                </summary>
                <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">{f.pendidikanRaw}</p>
              </details>
            )}
          </section>

          {f.jobdesc && (
            <section className={SECTION}>
              <h2 className={HEADING}>Uraian tugas</h2>
              <div className="mt-2 max-w-[68ch] text-[13.5px] leading-relaxed text-slate-600">
                {f.jobdesc.length <= 320 ? (
                  <p>{f.jobdesc}</p>
                ) : (
                  <details className="group/jd">
                    <summary className="cursor-pointer list-none group-open/jd:hidden [&::-webkit-details-marker]:hidden">
                      {f.jobdesc.slice(0, 320).replace(/\s+\S*$/, "")}…{" "}
                      <span className="font-semibold text-maroon-700">Selengkapnya</span>
                    </summary>
                    <p>{f.jobdesc}</p>
                  </details>
                )}
              </div>
            </section>
          )}

          <section className={SECTION}>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className={HEADING}>Dokumen persyaratan</h2>
              <p className="shrink-0 text-[12.5px] text-slate-500 tabular-nums">
                {wajib.length} wajib{opsional.length ? `, ${opsional.length} opsional` : ""}
              </p>
            </div>
            {catatan.length > 0 && (
              <p className="mt-2 text-[13.5px] text-slate-600">
                Perhatikan: <span className="font-medium text-ink">{catatan.join(", ")}</span>
              </p>
            )}
            <ol className="mt-3 divide-y divide-slate-100">
              {[...scopedDocs, ...generalDocs].map((p, i) => {
                const catatanDokumen = [(p.scope === "jabatan" || p.scope === "lokasi") && "Khusus", !p.wajib && "Opsional"].filter(Boolean).join(", ");
                return (
                  <li key={i}>
                    <details className="group/doc">
                      <summary className="flex cursor-pointer list-none items-start gap-3 py-3 text-[13.5px] leading-relaxed [&::-webkit-details-marker]:hidden">
                        <span className="w-5 shrink-0 text-slate-400 tabular-nums">{i + 1}</span>
                        <span className="line-clamp-2 min-w-0 flex-1 text-slate-700 group-open/doc:line-clamp-none">{cleanDocText(p.nama)}</span>
                        {catatanDokumen && <span className="shrink-0 text-[12px] leading-[1.8] text-slate-500">{catatanDokumen}</span>}
                        <ChevronDown aria-hidden className="mt-1 size-4 shrink-0 text-slate-300 group-open/doc:rotate-180" />
                      </summary>
                    </details>
                  </li>
                );
              })}
              {!docs.length && <li className="py-3 text-[13.5px] text-slate-500">Tidak dicantumkan.</li>}
            </ol>
          </section>

          <div className={SECTION}>
          <PageFaq
            plain
            title="Pertanyaan umum"
            items={[
              {
                q: `Apa tahap berikutnya setelah melamar ${prettyJabatan(f.jabatan.nama)} di ${f.instansi.nama}?`,
                a: `Pendaftaran sudah ditutup pada 27 Desember 2026. Hasil seleksi administrasi diumumkan ${jadwalTahap(4)}, masa sanggah ${jadwalTahap(5)}, lalu SKD ${jadwalTahap(11)}. Hasil resminya bisa kamu lihat di akun SSCASN.`,
              },
              {
                q: "Apakah nama prodi di ijazah harus sama persis dengan daftar kualifikasi pendidikan?",
                a: "Ya. Sesuai ketentuan verifikasi administrasi SSCASN BKN, nomenklatur program studi di ijazah harus sesuai dengan kualifikasi pendidikan yang ditetapkan instansi agar terhindar dari status Tidak Memenuhi Syarat (TMS).",
              },
              {
                q: "Di mana saya bisa melihat syarat khusus dan surat edaran resmi instansi ini?",
                a: `Kamu dapat membaca rangkuman syarat khusus di halaman ini dan memeriksa PDF surat edaran resmi ${f.instansi.nama} di menu Informasi atau langsung melalui portal resmi instansi.`,
              },
              {
                q: "Bagaimana persiapan ujian untuk formasi ini?",
                a: "Tahap pertama adalah SKD CAT (TWK, TIU, TKP — 110 soal 100 menit) dengan ambang batas resmi BKN, dilanjutkan SKB (bobot 60%). Kamu bisa menyimpan formasi ini sebagai Target Formasi untuk latihan CAT di Portal CPNS.",
              },
            ] satisfies FaqItem[]}
          />
          </div>

          <p className="text-[12.5px] leading-relaxed text-slate-500">
            Sumber:{" "}
            <a href="https://sscasn.bkn.go.id/daftar-formasi/" className="text-slate-700 underline underline-offset-2 hover:text-ink" rel="noopener">
              SSCASN BKN
            </a>
            . Pengumuman resmi tetap mengacu ke portal SSCASN dan situs instansi.
          </p>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-line/80 bg-white/95 px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:hidden">
        <FormasiActions id={f.id} variant="detail" />
        <Link href="/tryout" className={`${LATIHAN} flex-1`}>Latihan SKD untuk formasi ini</Link>
      </div>
    </div>
  );
}
