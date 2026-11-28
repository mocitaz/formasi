import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Circle } from "lucide-react";
import { FormasiCard } from "@/components/FormasiCard";
import { InstansiLogo } from "@/components/InstansiLogo";
import { Breadcrumbs, JsonLd, SectionTitle, SscasnButton } from "@/components/ui";
import { toCard } from "@/lib/card";
import { getDataset } from "@/lib/data";
import { gajiFull, jenjangLabel, num, tanggal, usiaRange } from "@/lib/format";
import { titleCase } from "@/lib/normalize";
import { provinsiSlug } from "@/lib/aggregate";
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
  const title = `${f.jabatan.nama} · ${f.instansi.nama} · ${f.lokasi.nama} (${num(f.jumlah)} kuota)`;
  return {
    title,
    description: `Formasi ${f.jenisPengadaan} 2026 ${f.jabatan.nama} di ${f.instansi.nama}, ${f.lokasi.nama}: ${num(f.jumlah)} kuota, jenis ${f.jenisFormasi}${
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

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-line p-4">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1 text-sm text-ink">{children}</dd>
    </div>
  );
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

  return (
    <div className="container-page pb-28 pt-6 md:pb-12">
      <JsonLd data={jobPosting(f)} />
      <Breadcrumbs
        items={[
          { href: `/instansi/${f.instansi.slug}`, label: f.instansi.nama },
          { href: `/jabatan/${f.jabatan.slug}`, label: f.jabatan.nama },
          { label: f.lokasi.nama },
        ]}
      />

      <header className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex gap-4">
          <InstansiLogo nama={f.instansi.nama} logo={f.instansi.logo} singkatan={f.instansi.singkatan} size={48} />
          <div className="min-w-0">
            <Link href={`/instansi/${f.instansi.slug}`} className="text-sm text-muted hover:text-ink">
              {f.instansi.nama}
            </Link>
            <h1 className="mt-0.5 text-2xl font-semibold tracking-[-0.02em] text-ink">{f.jabatan.nama}</h1>
            <p className="mt-1 text-sm text-muted">
              <span className="num">{f.jabatan.kode}</span> · {f.event.nama}
            </p>
          </div>
        </div>
        <div className="hidden shrink-0 sm:block">
          <SscasnButton />
        </div>
      </header>

      <dl className="mt-6 grid grid-cols-2 overflow-hidden rounded-lg border border-line md:grid-cols-4 [&>div]:border-b [&>div]:border-r">
        <Fact label="Kuota">
          <span className="num text-2xl font-semibold">{num(f.jumlah)}</span>
        </Fact>
        <Fact label="Lokasi">
          {f.lokasi.tipe === "unit" ? (
            <span>{f.lokasi.nama}</span>
          ) : (
            <Link href={`/lokasi/${f.lokasi.slug}`} className="hover:text-primary">
              {f.lokasi.nama}
            </Link>
          )}
          {f.lokasi.provinsi && f.lokasi.tipe === "kabkota" && (
            <Link href={`/lokasi/${provinsiSlug(f.lokasi.provinsi)}`} className="block text-xs text-muted hover:text-ink">
              {f.lokasi.provinsi}
            </Link>
          )}
          {f.lokasi.tipe === "unit" && <span className="block text-xs text-muted">Unit kerja</span>}
        </Fact>
        <Fact label="Usia">{usiaRange(f.usia.min, f.usia.max) ?? "Lihat pengumuman"}</Fact>
        <Fact label="Penghasilan / bulan">{gajiFull(f.gaji.min, f.gaji.max) ?? "Tidak dicantumkan"}</Fact>
        <Fact label="Jenis pengadaan">{f.jenisPengadaan}</Fact>
        <Fact label="Jenis formasi">{f.jenisFormasi}</Fact>
        <Fact label="Butuh STR">{f.butuhStr ? "Ya" : "Tidak dicantumkan"}</Fact>
        <Fact label="Pertama terlihat">{tanggal(f.firstSeen)}</Fact>
      </dl>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-10">
          <section>
            <SectionTitle aside={f.prodi.length ? `${f.prodi.length} prodi` : undefined}>Kualifikasi pendidikan</SectionTitle>
            {f.terbukaSemuaJurusan.length > 0 && (
              <p className="mb-3 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-sm text-primary">
                Terbuka untuk semua jurusan {f.terbukaSemuaJurusan.map(jenjangLabel).join(", ")}.
              </p>
            )}
            {f.mapel ? (
              <div className="card p-4 text-sm">
                <div className="text-ink">
                  Mata pelajaran: <strong className="font-semibold">{f.mapel}</strong>
                </div>
                <p className="mt-1 text-muted">Data SSCASN tidak memuat kualifikasi pendidikan untuk formasi ini; kualifikasi lihat pengumuman resmi.</p>
              </div>
            ) : (
              <ul className="flex flex-wrap gap-1.5">
                {f.prodi.map((p) => (
                  <li key={p.slug}>
                    <Link
                      href={`/jurusan/${p.slug}`}
                      title={`Teks SSCASN: ${[p.raw, ...p.rawLain].join(" / ")}`}
                      className="inline-block rounded-md border border-line bg-surface px-2.5 py-1 text-sm text-ink hover:border-ink/30"
                    >
                      {titleCase(p.label)}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {f.pendidikanRaw && (
              <details className="mt-3 text-sm">
                <summary className="cursor-pointer text-muted hover:text-ink">Teks asli SSCASN (untuk verifikasi berkas)</summary>
                <p className="mt-2 rounded-lg bg-surface p-3 font-mono text-xs leading-relaxed text-ink">{f.pendidikanRaw}</p>
              </details>
            )}
          </section>

          <section>
            <SectionTitle aside={`${wajib.length} wajib · ${opsional.length} opsional`}>Dokumen persyaratan</SectionTitle>
            <ul className="divide-y divide-line rounded-lg border border-line">
              {[...wajib, ...opsional].map((p, i) => (
                <li key={i} className="flex gap-3 p-3 text-sm">
                  {p.wajib ? <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-ink" /> : <Circle aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />}
                  <div>
                    <p className="text-ink">{p.nama}</p>
                    <p className="mt-1 text-xs text-muted">
                      {p.wajib ? "Wajib" : "Opsional"}
                      {p.khusus ? ` · khusus formasi ${p.khusus}` : ""}
                    </p>
                  </div>
                </li>
              ))}
              {!f.persyaratan.length && <li className="p-3 text-sm text-muted">Tidak dicantumkan.</li>}
            </ul>
          </section>

          {f.jobdesc && (
            <section>
              <SectionTitle>Uraian tugas</SectionTitle>
              <p className="whitespace-pre-line text-sm leading-relaxed text-ink">{f.jobdesc}</p>
            </section>
          )}
        </div>

        <aside className="space-y-8">
          <section>
            <h2 className="text-sm font-semibold text-ink">Riwayat kuota</h2>
            {f.riwayatKuota.length ? (
              <ul className="mt-2 space-y-1 text-sm">
                {f.riwayatKuota.map((r) => (
                  <li key={r.at} className="num">
                    Kuota {num(r.from)} → {num(r.to)} pada {tanggal(r.at)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-muted">Belum pernah berubah sejak {tanggal(f.firstSeen)}.</p>
            )}
          </section>
          <section className="text-sm text-muted">
            <h2 className="text-sm font-semibold text-ink">Sumber</h2>
            <p className="mt-2">
              Data:{" "}
              <a href="https://sscasn.bkn.go.id/daftar-formasi/" className="underline underline-offset-2 hover:text-ink" rel="noopener">
                SSCASN BKN
              </a>
              . Selalu cek ulang di situs resmi sebelum mendaftar.
            </p>
          </section>
        </aside>
      </div>

      {(sameJabatan.length > 0 || sameInstansiProdi.length > 0) && (
        <section className="mt-12">
          <SectionTitle
            aside={
              <Link href={`/jabatan/${f.jabatan.slug}`} className="text-primary hover:underline">
                Semua {f.jabatan.nama} →
              </Link>
            }
          >
            Formasi serupa
          </SectionTitle>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {[...sameJabatan, ...sameInstansiProdi].slice(0, 6).map((x) => (
              <FormasiCard key={x.id} f={toCard(x)} highlight={[...prodiSlugs]} />
            ))}
          </div>
        </section>
      )}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white p-3 sm:hidden">
        <SscasnButton className="w-full" />
      </div>
    </div>
  );
}
