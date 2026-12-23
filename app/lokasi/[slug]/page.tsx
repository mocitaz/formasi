import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Briefcase, ChevronRight, MapPin } from "lucide-react";
import { FormasiCard } from "@/components/FormasiCard";
import { PageBanner } from "@/components/PageBanner";
import { Panel } from "@/components/Panel";
import { RankList } from "@/components/RankList";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { provinsiSlug } from "@/lib/aggregate";
import { toCard } from "@/lib/card";
import { formasiForLokasi, getDataset, groupCount, sumKuota } from "@/lib/data";
import { num } from "@/lib/format";
import { prettyJabatan } from "@/lib/normalize";
import { SEO_LABEL, SITE_URL } from "@/lib/site";

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await getDataset()).lokasi.filter((l) => l.tipe !== "unit").slice(0, 40).map((l) => ({ slug: l.slug }));
}

type Props = { params: Promise<{ slug: string }> };

const judul = (l: { nama: string; tipe: string }) => (l.tipe === "provinsi" && !/^prov/i.test(l.nama) ? `Provinsi ${l.nama}` : l.nama);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const ds = await getDataset();
  const l = ds.lokasiBySlug.get(slug);
  if (!l) return { title: "Lokasi tidak ditemukan" };
  const rawTitle = `Formasi ${SEO_LABEL} ${judul(l)} (${num(l.totalKuota)} Kuota)`;
  const title = rawTitle.length > 52 ? `${rawTitle.slice(0, 49).trimEnd()}…` : rawTitle;
  const description = `Daftar ${num(l.totalFormasi)} formasi (${num(l.totalKuota)} kuota) ${SEO_LABEL} penempatan ${judul(l)}. Data resmi SSCASN BKN diperbarui tiap jam.`;
  return {
    title,
    description,
    alternates: { canonical: `/lokasi/${l.slug}` },
    openGraph: { title, description, url: `/lokasi/${l.slug}` },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function LokasiPage({ params }: Props) {
  const { slug } = await params;
  const ds = await getDataset();
  const l = ds.lokasiBySlug.get(slug);
  if (!l) notFound();

  const list = formasiForLokasi(ds, slug);
  const totalKuota = sumKuota(list);
  const instansiCount = new Set(list.map((f) => f.instansi.slug)).size;
  const isProv = l.tipe === "provinsi";
  const sub = isProv
    ? groupCount(list, (f) => `${f.lokasi.tipe === "unit" ? "" : f.lokasi.slug}|${f.lokasi.nama}`).filter(([k]) => !k.startsWith(`${slug}|`))
    : [];
  const jabatan = groupCount(list, (f) => `${f.jabatan.slug}|${f.jabatan.nama}`);
  const topJabatan = jabatan.slice(0, 12);
  const LIMIT = 40;
  const shown = list.slice(0, LIMIT);

  const desc =
    l.tipe === "regional"
      ? "Formasi regional: penempatan berada di salah satu provinsi yang termasuk dalam wilayah ini."
      : isProv
        ? "Mencakup seluruh formasi kabupaten/kota di provinsi ini serta formasi regional yang melingkupinya."
        : `Daftar formasi penempatan ${judul(l)} dari data resmi SSCASN BKN, diperbarui otomatis setiap jam.`;

  const lokasiJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Beranda", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Formasi", item: `${SITE_URL}/cari` },
      { "@type": "ListItem", position: 3, name: judul(l), item: `${SITE_URL}/lokasi/${l.slug}` },
    ],
  };

  return (
    <div className="container-page pb-20 pt-5 sm:pt-6">
      <JsonLd data={lokasiJsonLd} />
      <PageBanner
        eyebrow={
          <Breadcrumbs
            items={[
              { label: "Lokasi" },
              ...(l.provinsi && !isProv ? [{ href: `/lokasi/${provinsiSlug(l.provinsi)}`, label: l.provinsi }] : []),
              { label: judul(l) },
            ]}
          />
        }
        title={judul(l)}
        desc={desc}
        card={{
          icon: <MapPin aria-hidden className="size-5" />,
          iconClass: "bg-maroon-600",
          title: (
            <>
              <span className="tabular-nums">{num(totalKuota)}</span> kuota
            </>
          ),
          tag: l.tipe === "regional" ? "Wilayah regional" : isProv ? "Cakupan provinsi" : "Lokasi penempatan",
          tagClass: "text-maroon-600",
          foot: [
            <>
              <span className="font-semibold text-ink tabular-nums">{num(list.length)}</span> formasi
            </>,
            <>
              <span className="font-semibold text-ink tabular-nums">{num(instansiCount)}</span> instansi
            </>,
          ],
        }}
        card2={{
          icon: <Briefcase aria-hidden className="size-4" />,
          iconClass: "bg-ink",
          title: (
            <>
              <span className="tabular-nums">{num(jabatan.length)}</span> jabatan
            </>
          ),
          tag: "Tersedia di lokasi ini",
          tagClass: "text-emerald-700",
        }}
        mobileStats={
          <>
            <span className="font-semibold text-ink tabular-nums">{num(totalKuota)}</span> kuota ·{" "}
            <span className="font-semibold text-ink tabular-nums">{num(list.length)}</span> formasi ·{" "}
            <span className="font-semibold text-ink tabular-nums">{num(instansiCount)}</span> instansi
          </>
        }
      />

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <Panel
            title="Daftar formasi"
            aside={
              list.length > LIMIT ? (
                <Link href={`/cari?lokasi=${slug}`} className="group inline-flex items-center gap-0.5 font-medium text-maroon-600">
                  Lihat semua {num(list.length)}
                  <ChevronRight aria-hidden className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              ) : (
                `${num(list.length)} formasi`
              )
            }
          >
            {shown.map((f) => (
              <FormasiCard key={f.id} inset f={toCard(f)} />
            ))}
            {list.length > LIMIT && (
              <Link
                href={`/cari?lokasi=${slug}`}
                className="group flex h-12 items-center justify-center gap-1 border-t border-[#F0F0F3] text-[13px] font-medium text-maroon-600 transition-colors hover:bg-[#FAFAFB]"
              >
                Lihat semua {num(list.length)} formasi di halaman Cari
                <ChevronRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            )}
          </Panel>
        </div>

        <aside className="min-w-0 space-y-4">
          {sub.length > 0 && (
            <Panel title="Rincian lokasi" aside={`${num(sub.length)} titik`}>
              <RankList
                inset
                rank={false}
                items={sub.slice(0, 12).map(([k, v]) => {
                  const [s, n] = k.split("|");
                  return {
                    key: k,
                    href: s ? `/lokasi/${s}` : undefined,
                    label: n,
                    value: v.kuota,
                    sub: `${num(v.formasi)} formasi`,
                  };
                })}
              />
            </Panel>
          )}

          <Panel title="Jabatan terbanyak" aside={`Top ${topJabatan.length}`}>
            <RankList
              inset
              items={topJabatan.map(([k, v]) => {
                const [s, n] = k.split("|");
                return {
                  key: s,
                  href: `/jabatan/${s}`,
                  label: prettyJabatan(n),
                  value: v.kuota,
                  sub: `${num(v.formasi)} formasi`,
                };
              })}
            />
          </Panel>
        </aside>
      </div>
    </div>
  );
}
