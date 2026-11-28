import type { Metadata } from "next";
import { SELEKSI_LABEL } from "@/lib/site";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FormasiCard } from "@/components/FormasiCard";
import { InstansiLogo } from "@/components/InstansiLogo";
import { Breadcrumbs, JsonLd, SscasnButton } from "@/components/ui";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { FormasiActions } from "@/components/FormasiActions";
import { ShareCardButton } from "@/components/ShareCardButton";
import { lokasiLabel, toCard } from "@/lib/card";
import { getDataset } from "@/lib/data";
import { gajiRange, jenjangLabel, num, tanggal, usiaRange } from "@/lib/format";
import { getInstansiLink } from "@/lib/instansi-links";
import { prettyJabatan, titleCase } from "@/lib/normalize";
import { cleanDocText, extractSyaratKritis } from "@/lib/syarat";
import type { Formasi } from "@/lib/types";

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  const ds = await getDataset();
  return [...ds.list].sort((a, b) => b.jumlah - a.jumlah).slice(0, 500).map((f) => ({ id: f.id }));
}

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const f = (await getDataset()).byId.get(id);
  if (!f) return { title: "Formasi tidak ditemukan" };
  const title = `${prettyJabatan(f.jabatan.nama)} · ${f.instansi.nama}${f.lokasi.tipe === "unit" ? "" : ` · ${f.lokasi.nama}`} (${num(f.jumlah)} kuota)`;
  return {
    title,
    description: `Formasi ${SELEKSI_LABEL} ${f.jabatan.nama} di ${f.instansi.nama}, ${f.lokasi.nama}: ${num(f.jumlah)} kuota, jenis ${f.jenisFormasi}${
      f.prodi.length ? `, menerima ${f.prodi.length} prodi` : ""
    }. Data SSCASN BKN.`,
    alternates: { canonical: `/formasi/${f.id}` },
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
    identifier: { "@type": "PropertyValue", name: "SSCASN", value: f.id },
    hiringOrganization: { "@type": "GovernmentOrganization", name: f.instansi.nama },
    jobLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressCountry: "ID",
        ...(f.lokasi.tipe === "kabkota" ? { addressLocality: f.lokasi.nama } : {}),
        ...(f.lokasi.provinsi ? { addressRegion: f.lokasi.provinsi } : {}),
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
  const { id } = await params;
  const ds = await getDataset();
  const f = ds.byId.get(id);
  if (!f) notFound();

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
  const PRODI_SHOWN = 12;
  const lokasi = lokasiLabel(f.lokasi.nama, f.instansi.nama);
  // "SLTA Sederajat" sudah tercakup kalimat "semua jurusan SMA/SLTA"; jangan ditulis dua kali.
  const prodiShown = f.terbukaSemuaJurusan.includes("SLTA") ? f.prodi.filter((p) => !/sederajat/.test(p.slug)) : f.prodi;
  const JOBDESC_MAX = 360;
  const facts: { label: string; value: React.ReactNode }[] = [
    {
      label: "Lokasi",
      value:
        f.lokasi.tipe === "unit" ? (
          <span title={f.lokasi.nama}>{lokasi}</span>
        ) : (
          <Link href={`/lokasi/${f.lokasi.slug}`} className="hover:text-[#B91C1C]">
            {lokasi}
          </Link>
        ),
    },
    { label: "Usia", value: usiaRange(f.usia.min, f.usia.max) ?? "–" },
    { label: "Penghasilan / bulan", value: gajiRange(f.gaji.min, f.gaji.max) ?? "–" },
    { label: "Pengadaan", value: f.jenisPengadaan },
    { label: "Jenis formasi", value: titleCase(f.jenisFormasi) },
  ];

  return (
    <div className="pb-28 md:pb-16">
      <JsonLd data={jobPosting(f)} />
      <div className="container-page pt-6">
        <Breadcrumbs items={[{ href: `/instansi/${f.instansi.slug}`, label: f.instansi.nama }, { label: prettyJabatan(f.jabatan.nama) }]} />

        <header className="mt-6 grid grid-cols-1 items-end gap-6 md:grid-cols-[1fr_auto]">
          <div className="flex gap-4">
            <InstansiLogo nama={f.instansi.nama} logo={f.instansi.logo} singkatan={f.instansi.singkatan} size={48} />
            <div className="min-w-0">
              <Link href={`/instansi/${f.instansi.slug}`} className="text-sm text-muted hover:text-[#B91C1C]">
                {f.instansi.nama}
              </Link>
              <h1 className="mt-1 text-[28px] font-semibold leading-tight tracking-[-0.025em] text-ink sm:text-[34px]">{prettyJabatan(f.jabatan.nama)}</h1>
              <p className="mt-1.5 text-sm text-muted">
                <span className="num">{f.jabatan.kode}</span> · {f.event.nama.replace(/^Seleksi\s+/i, "")}
              </p>
            </div>
          </div>
          <div className="flex items-end gap-6 md:flex-col md:items-end md:gap-3">
            <div className="md:text-right">
              <div className="num text-[40px] font-semibold leading-none text-[#B91C1C]">{num(f.jumlah)}</div>
              <div className="mt-1 text-xs text-muted">kuota</div>
            </div>
            <div className="no-print hidden items-center gap-2.5 sm:flex">
              <FormasiActions id={f.id} variant="detail" />
              <ShareCardButton
                formasiId={f.id}
                jabatan={prettyJabatan(f.jabatan.nama)}
                instansi={f.instansi.nama}
                kuota={f.jumlah}
                gaji={gajiRange(f.gaji.min, f.gaji.max)}
                lokasi={lokasi}
              />
              <CopyLinkButton title={prettyJabatan(f.jabatan.nama)} />
              <SscasnButton />
            </div>
          </div>
        </header>

        <dl className="mt-8 grid grid-cols-2 gap-y-5 border-y border-line py-5 md:flex md:gap-y-0">
          {facts.map((x, i) => (
            <div key={x.label} className={`flex min-w-0 flex-col-reverse md:flex-1 ${i > 0 ? "md:border-l md:border-line md:pl-6" : ""} md:pr-6`}>
              <dd className="mt-1 truncate text-sm font-medium text-ink">{x.value}</dd>
              <dt className="text-xs text-muted">{x.label}</dt>
            </div>
          ))}
        </dl>

        <div className="mt-10 grid grid-cols-1 gap-x-16 gap-y-12 lg:grid-cols-[1fr_280px]">
          <div className="min-w-0 space-y-12">
            <section>
              <Heading count={prodiShown.length ? `${prodiShown.length} prodi` : undefined}>Kualifikasi pendidikan</Heading>
              {f.terbukaSemuaJurusan.length > 0 && (
                <p className="mt-3 text-sm font-medium text-[#B91C1C]">Terbuka untuk semua jurusan {f.terbukaSemuaJurusan.map(jenjangLabel).join(", ")}</p>
              )}
              {f.mapel ? (
                <p className="mt-3 text-sm text-ink">
                  Mapel <strong className="font-semibold">{titleCase(f.mapel)}</strong>
                  <span className="block text-muted">Kualifikasi pendidikan lihat pengumuman resmi.</span>
                </p>
              ) : (
                prodiShown.length > 0 && <ProdiList prodi={prodiShown.slice(0, PRODI_SHOWN)} />
              )}
              {prodiShown.length > PRODI_SHOWN && (
                <details className="group">
                  <summary className="mt-3 cursor-pointer list-none text-sm font-medium text-ink hover:text-[#B91C1C] group-open:hidden">
                    Tampilkan {prodiShown.length - PRODI_SHOWN} prodi lainnya
                  </summary>
                  <ProdiList prodi={prodiShown.slice(PRODI_SHOWN)} />
                </details>
              )}
              {f.pendidikanRaw && (
                <details className="mt-4 text-xs">
                  <summary className="cursor-pointer text-muted hover:text-ink">Teks asli SSCASN</summary>
                  <p className="mt-2 border-l-2 border-line pl-3 font-mono leading-relaxed text-ink">{f.pendidikanRaw}</p>
                </details>
              )}
            </section>

            <section>
              <Heading count={`${wajib.length} wajib${opsional.length ? ` · ${opsional.length} opsional` : ""}`}>Dokumen persyaratan</Heading>
              {(() => {
                const tags = extractSyaratKritis(docs);
                return (
                  tags.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5" aria-label="Ringkasan syarat kritis">
                      {tags.map((t) => (
                        <span
                          key={t.id}
                          className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                            t.tone === "warn" ? "border border-amber-200/70 bg-amber-50 text-amber-800" : "border border-line bg-surface text-muted"
                          }`}
                        >
                          {t.label}
                        </span>
                      ))}
                    </div>
                  )
                );
              })()}
              <ol className="mt-3 border-t border-line">
                {docs.map((p, i) => {
                  const text = cleanDocText(p.nama);
                  return (
                    <li key={i} className="border-b border-line">
                      <details className="group py-3">
                        <summary className="flex cursor-pointer list-none gap-3 text-sm">
                          <span className="num w-5 shrink-0 text-xs leading-5 text-muted">{String(i + 1).padStart(2, "0")}</span>
                          <span className="min-w-0 flex-1 text-ink group-open:hidden">
                            <span className="line-clamp-1">{text}</span>
                          </span>
                          <span className="hidden min-w-0 flex-1 leading-relaxed text-ink group-open:block">{text}</span>
                          <span className={`shrink-0 text-xs ${p.wajib ? "font-medium text-[#B91C1C]" : "text-muted"}`}>
                            {p.wajib ? "Wajib" : "Opsional"}
                          </span>
                        </summary>
                        {p.khusus && <p className="mt-1 pl-8 text-xs text-muted">Khusus formasi {titleCase(p.khusus)}</p>}
                      </details>
                    </li>
                  );
                })}
                {!docs.length && <li className="border-b border-line py-3 text-sm text-muted">Tidak dicantumkan.</li>}
              </ol>
            </section>

            {f.jobdesc && (
              <section>
                <Heading>Uraian tugas</Heading>
                {f.jobdesc.length <= JOBDESC_MAX ? (
                  <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink">{f.jobdesc}</p>
                ) : (
                  <details className="group mt-3 max-w-2xl text-sm leading-relaxed text-ink">
                    <summary className="cursor-pointer list-none group-open:hidden">
                      {f.jobdesc.slice(0, JOBDESC_MAX).replace(/\s+\S*$/, "")}…{" "}
                      <span className="font-medium text-muted hover:text-[#B91C1C]">Baca selengkapnya</span>
                    </summary>
                    <p>{f.jobdesc}</p>
                  </details>
                )}
              </section>
            )}
          </div>

          <aside className="min-w-0">
            <dl className="border-t border-line text-sm">
              {(
                [
                ["Butuh STR", f.butuhStr ? "Ya" : "Tidak dicantumkan"],
                [
                  "Ramah disabilitas",
                  f.disabilitas === true || f.jenisFormasi === "PENYANDANG DISABILITAS"
                    ? "Ya"
                    : f.disabilitas === false
                      ? "Tidak"
                      : "Tidak dicantumkan",
                ],
                ["Pertama terlihat", tanggal(f.firstSeen)],
                [
                  "Riwayat kuota",
                  f.riwayatKuota.length ? f.riwayatKuota.map((r) => `${num(r.from)} → ${num(r.to)} (${tanggal(r.at)})`).join(", ") : "Belum berubah",
                ],
                [
                  "Lokasi di SSCASN",
                  f.lokasi.tipe === "unit" ? (
                    <>
                      {f.lokasi.nama}
                      <span className="mt-1 block text-xs text-muted">Kode unit kerja dari SSCASN. Lokasi penempatan lihat pengumuman resmi instansi.</span>
                    </>
                  ) : (
                    f.lokasi.nama
                  ),
                ],
                ] as [string, React.ReactNode][]
              ).map(([k, v]) => (
                <div key={k} className="border-b border-line py-3">
                  <dt className="text-xs text-muted">{k}</dt>
                  <dd className="mt-1 text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            {(() => {
              const link = getInstansiLink(f.instansi.nama);
              return (
                link && (
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="no-print mt-4 flex items-center justify-between rounded-lg border border-line px-3.5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C]"
                  >
                    <span>{link.label}</span>
                    <span aria-hidden>↗</span>
                  </a>
                )
              );
            })()}
            <p className="mt-4 text-xs leading-relaxed text-muted">
              Data:{" "}
              <a href="https://sscasn.bkn.go.id/daftar-formasi/" className="underline underline-offset-2 hover:text-ink" rel="noopener">
                SSCASN BKN
              </a>
              . Selalu cek ulang di situs resmi sebelum mendaftar.
            </p>
          </aside>
        </div>

        {(sameJabatan.length > 0 || sameInstansiProdi.length > 0) && (
          <section className="mt-16">
            <div className="flex items-baseline justify-between gap-4">
              <Heading>Formasi serupa</Heading>
              <Link href={`/jabatan/${f.jabatan.slug}`} className="text-sm font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-[#B91C1C]">
                Semua formasi jabatan ini
              </Link>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-x-12 border-t border-line md:grid-cols-2">
              {[...sameJabatan, ...sameInstansiProdi].slice(0, 6).map((x) => (
                <FormasiCard key={x.id} f={toCard(x)} highlight={[...prodiSlugs]} />
              ))}
            </div>
          </section>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 border-t border-line bg-white p-3 sm:hidden">
        <CopyLinkButton title={prettyJabatan(f.jabatan.nama)} className="shrink-0 px-1" />
        <SscasnButton className="flex-1" />
      </div>
    </div>
  );
}

function Heading({ children, count }: { children: React.ReactNode; count?: string }) {
  return (
    <h2 className="flex items-baseline gap-3 text-lg font-semibold tracking-[-0.01em] text-ink">
      {children}
      {count && <span className="text-sm font-normal text-muted">{count}</span>}
    </h2>
  );
}

function ProdiList({ prodi }: { prodi: Formasi["prodi"] }) {
  return (
    <ul className="mt-3 grid grid-cols-1 gap-x-10 border-t border-line sm:grid-cols-2">
      {prodi.map((p) => (
        <li key={p.slug} className="border-b border-line">
          <Link
            href={`/jurusan/${p.slug}`}
            title={`Teks SSCASN: ${[p.raw, ...p.rawLain].join(" / ")}`}
            className="flex items-center justify-between gap-3 py-2.5 text-sm text-ink hover:text-[#B91C1C]"
          >
            <span className="min-w-0 truncate">{titleCase(p.label)}</span>
            <span aria-hidden className="text-muted">→</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
