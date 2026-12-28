import type { Metadata } from "next";
import Link from "next/link";
import { permanentRedirect } from "next/navigation";
import { FormasiList } from "@/components/FormasiList";
import { formasiForProdi, getDataset, groupCount, sumKuota } from "@/lib/data";
import { num } from "@/lib/format";
import { titleCase } from "@/lib/normalize";
import { selectedMajors } from "@/lib/seo/formasi";
import { SEO_LABEL } from "@/lib/site";
import { wildcardFromSlug } from "@/lib/wildcard";

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 3600;
export function generateStaticParams() {
  return selectedMajors().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!selectedMajors().includes(slug)) return {};
  const major = (await getDataset()).prodiBySlug.get(slug);
  if (!major) return {};
  return {
    title: `Formasi ${SEO_LABEL} untuk Lulusan ${titleCase(major.label)}`,
    description: `Lihat ${num(major.totalFormasi)} formasi yang mencantumkan ${titleCase(major.label)}. Bandingkan kuota, jabatan, dan instansinya.`,
    alternates: { canonical: `/jurusan/${slug}` },
  };
}

export default async function JurusanPage({ params }: Props) {
  const { slug } = await params;
  const wild = wildcardFromSlug(slug);
  if (wild) permanentRedirect(`/cari?jenjang=${encodeURIComponent(wild)}`);
  const search = `/cari?jurusan=${encodeURIComponent(slug)}`;
  if (!selectedMajors().includes(slug)) permanentRedirect(search);
  const ds = await getDataset();
  const major = ds.prodiBySlug.get(slug);
  if (!major) permanentRedirect(search);
  const { direct, wildcard } = formasiForProdi(ds, slug, major.jenjang);
  return (
    <main className="container-page space-y-5 py-8">
      <h1 className="text-2xl font-semibold">Formasi {SEO_LABEL} untuk lulusan {titleCase(major.label)}</h1>
      <p>{num(direct.length)} formasi dengan {num(sumKuota(direct))} kuota mencantumkan jurusan ini.
        Kuota dapat dibagi dengan jurusan lain. Periksa kualifikasi pendidikan pada setiap formasi.</p>
      {wildcard.length > 0 && <p>Ada pula {num(wildcard.length)} formasi untuk semua jurusan jenjang {major.jenjang} di luar daftar ini.</p>}
      {(["jabatan", "instansi"] as const).map((kind) => (
        <section key={kind}>
          <h2 className="font-semibold">{kind === "jabatan" ? "Jabatan" : "Instansi"} dengan kuota terbanyak</h2>
          <ul className="flex flex-wrap gap-4 text-sm text-primary underline">
            {groupCount(direct, (f) => f[kind].slug).slice(0, 5).map(([key, counts]) => (
              <li key={key}><Link href={`/${kind}/${key}`}>{ds[`${kind}BySlug`].get(key)?.nama} ({num(counts.kuota)})</Link></li>
            ))}
          </ul>
        </section>
      ))}
      <Link className="inline-flex h-11 items-center justify-center rounded-full bg-maroon-600 px-5 text-sm font-medium text-white hover:bg-maroon-700" href="/tryout">Latihan SKD</Link>
      <Link className="block text-primary underline" href={search}>Filter berdasarkan lokasi dan instansi</Link>
      <FormasiList list={direct} limit={20} moreHref={search} />
    </main>
  );
}
