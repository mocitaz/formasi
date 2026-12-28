import { majorHref, selectedMajors, focusPairs } from "@/lib/seo/formasi";
import type { Metadata } from "next";
import { SEO_LABEL } from "@/lib/site";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InstansiLogo } from "@/components/InstansiLogo";
import { PlainHeader } from "@/components/PlainHeader";
import { RowsLipat } from "@/components/Rows";
import { getDataset, groupCount, prodiCount, sumKuota } from "@/lib/data";
import { daftarKuota, gajiRange, num } from "@/lib/format";
import { prettyJabatan, titleCase } from "@/lib/normalize";
import { PageFaq } from "@/components/PageFaq";

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await getDataset()).jabatan.slice(0, 50).map((j) => ({ slug: j.slug }));
}

const SECTION = "border-t border-slate-200 pt-8";
const HEADING = "text-[16px] font-semibold tracking-tight text-ink";
const PERSIAPAN = [
  { href: "/panduan/tips-lulus-seleksi-administrasi-sscasn", label: "Hasil administrasi" },
  { href: "/tryout", label: "Latihan SKD" },
  { href: "/panduan/persiapan-skb-cpns-dan-bobot-tambahan", label: "Persiapan SKB" },
  { href: "/informasi", label: "Jadwal dan pengumuman" },
];

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const ds = await getDataset();
  const j = ds.jabatanBySlug.get(slug);
  if (!j) return { title: "Jabatan tidak ditemukan" };
  const focus = focusPairs.find((pair) => pair.job === slug);
  const agency = focus && ds.instansiBySlug.get(focus.agency);
  const featured = agency && j.instansi.includes(agency.nama) ? agency : null;
  const nama = prettyJabatan(j.nama);
  const title = `Formasi ${nama} ${SEO_LABEL}`;
  const scope = featured
    ? `Cek formasi ${nama} di ${featured.nama}${featured.singkatan ? ` (${featured.singkatan})` : ""}.`
    : `Cek jurusan, gaji, dan lokasi ${nama}.`;
  const description = `${scope} Bandingkan ${num(j.totalKuota)} kuota nasional di ${num(j.lokasiCount)} lokasi berdasarkan data SSCASN BKN.`;
  return {
    title,
    description,
    alternates: { canonical: `/jabatan/${j.slug}` },
    openGraph: { title, description, url: `/jabatan/${j.slug}` },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function JabatanPage({ params }: Props) {
  const { slug } = await params;
  const ds = await getDataset();
  const j = ds.jabatanBySlug.get(slug);
  if (!j) notFound();
  const list = ds.list.filter((f) => f.jabatan.slug === slug);
  const focus = focusPairs.find((pair) => pair.job === slug);
  const matches = focus ? list.filter((f) => f.instansi.slug === focus.agency) : [];
  const agency = matches[0]?.instansi;
  const majors = selectedMajors();
  const prodi = prodiCount(list);
  const terbuka = [...new Set(list.flatMap((f) => f.terbukaSemuaJurusan))];
  const lokasi = groupCount(list, (f) => `${f.lokasi.tipe === "unit" ? "" : f.lokasi.slug}|${f.lokasi.nama}`);
  const instansi = groupCount(list, (f) => `${f.instansi.slug}|${f.instansi.nama}`);

  const gajiMin = list.map((f) => f.gaji.min).filter((v): v is number => !!v && v > 0);
  const gajiMax = list.map((f) => f.gaji.max ?? f.gaji.min).filter((v): v is number => !!v && v > 0);
  const gaji = gajiRange(gajiMin.length ? Math.min(...gajiMin) : null, gajiMax.length ? Math.max(...gajiMax) : null);
  const teratas = [...list].sort((a, b) => b.jumlah - a.jumlah).slice(0, 8);
  const cari = `/cari?jabatan=${slug}`;
  const pisah = (k: string) => { const [s, n] = k.split("|"); return { slug: s, nama: n }; };

  const nama = prettyJabatan(j.nama);
  const kuota = sumKuota(list);
  const perInstansi = instansi.map(([k, v]) => ({ label: pisah(k).nama, value: v.kuota }));
  const faq = [
    {
      q: `Berapa kuota ${nama} di ${SEO_LABEL}?`,
      a: `Ada ${num(kuota)} kuota ${nama} pada ${num(list.length)} formasi. ${perInstansi.length === 1 ? `Semuanya di ${perInstansi[0].label}.` : `Kuota terbanyak ada di ${daftarKuota(perInstansi.slice(0, 3))}.`}`,
    },
    ...(lokasi.length > 1 ? [{
      q: `Di unit mana formasi ${nama} paling banyak?`,
      a: `Unit dengan kuota terbanyak: ${daftarKuota(lokasi.slice(0, 3).map(([k, v]) => ({ label: pisah(k).nama, value: v.kuota })))}.`,
    }] : []),
    {
      q: `Jurusan apa yang bisa melamar ${nama}?`,
      a: prodi.length
        ? `Ada ${num(prodi.length)} prodi yang diterima, terbanyak ${prodi.slice(0, 4).map((p) => titleCase(p.label)).join(", ")}${terbuka.length ? `, ditambah semua jurusan ${terbuka.join(", ")}` : ""}. Syaratnya berbeda di tiap formasi, jadi cocokkan nama prodi dengan ijazahmu.`
        : `Terbuka untuk semua jurusan ${terbuka.join(", ")}.`,
    },
  ];

  const facts: [string, string][] = [
    ["Formasi", num(list.length)],
    ["Instansi", num(instansi.length)],
    ["Lokasi", num(j.lokasiCount)],
    ...(gaji ? [["Gaji", gaji] as [string, string]] : []),
    ["Prodi diterima", prodi.length ? num(prodi.length) : `Semua jurusan ${terbuka.join(", ")}`],
    ...(j.mapel ? [["Mapel", j.mapel] as [string, string]] : []),
    ["Kode", j.kode.join(", ")],
  ];

  return (
    <div className="bg-white">
      <div className="container-page pt-6 pb-16 sm:pt-10">
        <PlainHeader
          parent={{ href: "/jabatan", label: "Jabatan" }}
          crumb={nama}
          title={`Formasi ${nama} ${SEO_LABEL}`}
          desc={`${num(sumKuota(list))} kuota di ${num(j.lokasiCount)} lokasi, dari ${instansi.length === 1 ? pisah(instansi[0][0]).nama : `${num(instansi.length)} instansi`}.`}
        />

        <div className="mt-8 grid grid-cols-1 items-start gap-10 border-t border-slate-200 pt-8 sm:mt-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-16">
          <aside aria-label="Ringkasan jabatan" className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:sticky lg:top-20 lg:order-last">
            <p className="text-[12.5px] text-slate-500">Kuota</p>
            <p className="mt-1 text-[28px] leading-none font-semibold tracking-tight tabular-nums">{num(sumKuota(list))}</p>
            <dl className="mt-5 divide-y divide-slate-100 border-t border-slate-100 text-[13px]">
              {facts.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-5 py-2.5">
                  <dt className="shrink-0 text-slate-500">{label}</dt>
                  <dd className="min-w-0 text-right font-medium break-words tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 space-y-2 text-sm font-medium">
              <Link href="/tryout" className="flex h-11 items-center justify-center rounded-full bg-maroon-600 text-white hover:bg-maroon-700">Latihan SKD</Link>
              <Link href={cari} className="flex h-11 items-center justify-center rounded-full border border-slate-300 hover:bg-slate-50">Lihat formasi</Link>
            </div>
          </aside>

          <div className="min-w-0 space-y-8">
            <section>
              <h2 className={HEADING}>Formasi terbanyak</h2>
              {agency && (
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-600">
                  {num(sumKuota(matches))} dari {num(j.totalKuota)} kuota ada di{" "}
                  <Link className="font-medium text-maroon-700 hover:underline" href={`/instansi/${agency.slug}`}>{agency.nama}</Link>.{" "}
                  <Link className="font-medium text-maroon-700 hover:underline" href={`${cari}&instansi=${agency.slug}`}>Cek syarat dan lokasinya</Link>
                </p>
              )}
              <ul className="mt-2 divide-y divide-slate-100">
                {teratas.map((f) => (
                  <li key={f.id}>
                    <Link href={`/formasi/${f.id}`} prefetch={false} className="group flex items-center gap-4 py-3.5">
                      <InstansiLogo nama={f.instansi.nama} logo={f.instansi.logo} singkatan={f.instansi.singkatan} size={28} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] leading-snug font-semibold text-ink group-hover:text-maroon-700">{f.lokasi.nama}</span>
                        <span className="mt-0.5 block text-[12.5px] leading-snug text-slate-500">
                          {[f.instansi.nama, f.jenisFormasi !== "UMUM" && titleCase(f.jenisFormasi), gajiRange(f.gaji.min, f.gaji.max)].filter(Boolean).join(", ")}
                        </span>
                      </span>
                      <span className="shrink-0 text-right text-[14px] font-semibold tabular-nums">{num(f.jumlah)}<span className="block text-[11.5px] font-normal text-slate-500">kuota</span></span>
                    </Link>
                  </li>
                ))}
              </ul>
              {list.length > teratas.length && (
                <Link href={cari} prefetch={false} className="flex min-h-11 items-center text-[13px] font-semibold text-maroon-700 hover:underline">
                  Lihat semua {num(list.length)} formasi
                </Link>
              )}
            </section>

            {instansi.length > 1 && (
              <section className={SECTION}>
                <h2 className={HEADING}>Kuota per instansi</h2>
                <RowsLipat shown={8} satuan="instansi"
                  items={instansi.map(([k, v]) => ({ key: k, href: `/instansi/${pisah(k).slug}`, label: pisah(k).nama, sub: `${num(v.formasi)} formasi`, value: v.kuota }))} />
              </section>
            )}

            <section className={SECTION}>
              <h2 className={HEADING}>Kuota per lokasi</h2>
              <RowsLipat shown={8} satuan="lokasi"
                items={lokasi.slice(0, 60).map(([k, v]) => ({ key: k, href: pisah(k).slug ? `/lokasi/${pisah(k).slug}` : undefined, label: pisah(k).nama, value: v.kuota }))} />
              {lokasi.length > 60 && <Link href={cari} className="flex min-h-11 items-center text-[13px] font-semibold text-maroon-700 hover:underline">Lihat semua {num(lokasi.length)} lokasi</Link>}
            </section>

            {prodi.length > 0 && (
              <section className={SECTION}>
                <h2 className={HEADING}>Prodi yang diterima</h2>
                {terbuka.length > 0 && <p className="mt-1 text-[12.5px] text-slate-500">Ditambah semua jurusan {terbuka.join(", ")}</p>}
                <RowsLipat shown={8} satuan="prodi"
                  items={prodi.map((p) => ({ key: p.slug, href: majorHref(p.slug, majors), label: titleCase(p.label), value: p.kuota }))} />
              </section>
            )}

            <section className={SECTION}>
              <h2 className={HEADING}>Persiapan seleksi</h2>
              <ul className="mt-3 flex flex-wrap gap-x-7 gap-y-1 text-[13.5px] font-medium">
                {PERSIAPAN.map((l) => (
                  <li key={l.href}><Link href={l.href} className="inline-flex min-h-9 items-center text-maroon-700 hover:underline">{l.label}</Link></li>
                ))}
              </ul>
            </section>

            <div className={SECTION}><PageFaq plain items={faq} /></div>
          </div>
        </div>
      </div>
    </div>
  );
}
