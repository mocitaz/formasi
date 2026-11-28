import type { Metadata } from "next";
import { SELEKSI_LABEL } from "@/lib/site";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BreakdownTable, FormasiList } from "@/components/FormasiList";
import { Breadcrumbs, SectionTitle, Stat, StatStrip } from "@/components/ui";
import { formasiForProdi, getDataset, groupCount, sumKuota, type Dataset } from "@/lib/data";
import { jenjangLabel, num } from "@/lib/format";
import { titleCase } from "@/lib/normalize";
import { findSimilarProdi } from "@/lib/similar-prodi";
import { wildcardFromSlug, wildcardSlug } from "@/lib/wildcard";
import type { Jenjang } from "@/lib/types";

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  const ds = await getDataset();
  return [...ds.prodi.map((p) => ({ slug: p.slug })), ...ds.wildcard.map((w) => ({ slug: wildcardSlug(w.jenjang) }))];
}

type Props = { params: Promise<{ slug: string }> };

function resolve(ds: Dataset, slug: string) {
  const wj = wildcardFromSlug(slug);
  if (wj) {
    const list = ds.list.filter((f) => f.terbukaSemuaJurusan.includes(wj));
    return list.length ? ({ kind: "wildcard", jenjang: wj, list } as const) : null;
  }
  const p = ds.prodiBySlug.get(slug);
  if (!p) return null;
  const { direct, wildcard } = formasiForProdi(ds, p.slug, p.jenjang);
  return { kind: "prodi", prodi: p, direct, wildcard } as const;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const r = resolve(await getDataset(), slug);
  if (!r) return { title: "Jurusan tidak ditemukan" };
  if (r.kind === "wildcard") {
    return {
      title: `Formasi ${SELEKSI_LABEL} untuk Semua Jurusan ${jenjangLabel(r.jenjang)}: ${num(r.list.length)} formasi, ${num(sumKuota(r.list))} kuota`,
      description: `Formasi ${SELEKSI_LABEL} yang terbuka untuk lulusan ${jenjangLabel(r.jenjang)} jurusan apa pun.`,
      alternates: { canonical: `/jurusan/${slug}` },
    };
  }
  const name = titleCase(r.prodi.label);
  return {
    title: `Formasi ${SELEKSI_LABEL} ${name}: ${num(r.direct.length)} formasi, ${num(sumKuota(r.direct))} kuota`,
    description: `Lulusan ${name} bisa melamar ${num(r.direct.length)} formasi di ${num(r.prodi.instansi.length)} instansi (total ${num(
      sumKuota(r.direct),
    )} kuota), plus ${num(r.wildcard.length)} formasi terbuka semua jurusan ${jenjangLabel(r.prodi.jenjang)}.`,
    alternates: { canonical: `/jurusan/${r.prodi.slug}` },
  };
}

function WildcardPage({ jenjang, list }: { jenjang: Jenjang; list: Dataset["list"] }) {
  const label = jenjangLabel(jenjang);
  const inst = groupCount(list, (f) => f.instansi.nama);
  return (
    <div className="container-page py-8 sm:py-12">
      <Breadcrumbs items={[{ href: "/jurusan", label: "Jurusan" }, { label: `Semua Jurusan ${label}` }]} />
      <div className="mt-5 max-w-2xl">
        <span className="inline-flex rounded-full border border-line/80 bg-surface/70 px-3 py-0.5 text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
          Semua Jurusan · {label}
        </span>
        <h1 className="mt-3 text-[30px] font-semibold leading-[1.1] tracking-[-0.035em] text-ink sm:text-[40px]">
          Terbuka untuk semua jurusan {label}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted sm:text-[15px]">
          Lulusan {label} jurusan apa pun bisa melamar formasi di bawah ini. Cek syarat khusus tiap formasi sebelum mendaftar.
        </p>
      </div>

      <StatStrip className="mt-8">
        <Stat value={num(list.length)} label="Formasi terbuka" />
        <Stat value={num(sumKuota(list))} label="Total kuota" />
        <Stat value={num(inst.length)} label="Instansi" />
      </StatStrip>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <section className="min-w-0">
          <SectionTitle aside={`${num(list.length)} formasi`}>Daftar formasi</SectionTitle>
          <FormasiList list={list} limit={40} moreHref={`/cari?jenjang=${encodeURIComponent(jenjang)}`} wildcardHit />
        </section>
        <aside className="min-w-0">
          <div className="rounded-3xl border border-line/80 bg-surface/50 p-6 lg:sticky lg:top-24">
            <SectionTitle>Per instansi</SectionTitle>
            <BreakdownTable head="Instansi" rows={inst.map(([k, v]) => ({ key: k, label: k, ...v }))} />
          </div>
        </aside>
      </div>
    </div>
  );
}

export default async function JurusanPage({ params }: Props) {
  const { slug } = await params;
  const ds = await getDataset();
  const r = resolve(ds, slug);
  if (!r) notFound();
  if (r.kind === "wildcard") return <WildcardPage jenjang={r.jenjang} list={r.list} />;

  const { prodi, direct, wildcard } = r;
  const name = titleCase(prodi.label);
  const jl = jenjangLabel(prodi.jenjang);
  const perInstansi = groupCount(direct, (f) => `${f.instansi.slug}|${f.instansi.nama}`);
  const perJabatan = groupCount(direct, (f) => `${f.jabatan.slug}|${f.jabatan.nama}`).slice(0, 10);
  const similar = findSimilarProdi(ds.prodi, prodi, 8);

  return (
    <div className="container-page py-8 sm:py-12">
      <Breadcrumbs items={[{ href: "/jurusan", label: "Jurusan" }, { label: name }]} />
      <div className="mt-5 max-w-2xl">
        <span className="inline-flex rounded-full border border-line/80 bg-surface/70 px-3 py-0.5 text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
          {jl}
        </span>
        <h1 className="mt-3 text-[30px] font-semibold leading-[1.1] tracking-[-0.035em] text-ink sm:text-[40px]">{name}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted sm:text-[15px]">
          Lulusan {name} bisa melamar <strong className="num font-semibold text-ink">{num(direct.length)}</strong> formasi di{" "}
          <strong className="num font-semibold text-ink">{num(prodi.instansi.length)}</strong> instansi
          {wildcard.length > 0 && (
            <>
              , ditambah <strong className="num font-semibold text-ink">{num(wildcard.length)}</strong> formasi ({num(sumKuota(wildcard))} kuota)
              yang terbuka untuk semua jurusan {jl}
            </>
          )}
          .
        </p>
      </div>

      <StatStrip className="mt-8">
        <Stat value={num(direct.length)} label="Formasi langsung" />
        <Stat value={num(sumKuota(direct))} label="Total kuota" />
        <Stat value={num(prodi.instansi.length)} label="Instansi" />
        {wildcard.length > 0 && <Stat value={num(wildcard.length)} label={`Semua jurusan ${jl}`} />}
      </StatStrip>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-10">
          <section>
            <SectionTitle aside={`${num(direct.length)} formasi`}>Formasi yang menerima {name}</SectionTitle>
            <FormasiList list={direct} limit={40} moreHref={`/cari?jurusan=${prodi.slug}`} highlight={[prodi.slug]} />
          </section>

          {wildcard.length > 0 && (
            <section>
              <SectionTitle
                aside={
                  <Link href={`/jurusan/${wildcardSlug(prodi.jenjang)}`} className="font-medium text-ink hover:text-[#B91C1C]">
                    Semua →
                  </Link>
                }
              >
                Juga terbuka: Semua Jurusan {jl}
              </SectionTitle>
              <p className="-mt-2 mb-4 text-sm text-muted">Formasi ini tidak menyebut {name} secara khusus, tetapi menerima lulusan {jl} jurusan apa pun.</p>
              <FormasiList list={wildcard} limit={12} moreHref={`/jurusan/${wildcardSlug(prodi.jenjang)}`} wildcardHit />
            </section>
          )}
        </div>

        <aside className="min-w-0 space-y-6">
          <section className="rounded-3xl border border-line/80 bg-surface/50 p-6">
            <SectionTitle>Per instansi</SectionTitle>
            <BreakdownTable
              head="Instansi"
              rows={perInstansi.map(([k, v]) => {
                const [s, n] = k.split("|");
                return { key: s, label: <Link href={`/instansi/${s}`}>{n}</Link>, ...v };
              })}
            />
          </section>
          <section className="rounded-3xl border border-line/80 bg-surface/50 p-6">
            <SectionTitle>Jabatan teratas</SectionTitle>
            <BreakdownTable
              head="Jabatan"
              rows={perJabatan.map(([k, v]) => {
                const [s, n] = k.split("|");
                return { key: s, label: <Link href={`/jabatan/${s}`}>{n}</Link>, ...v };
              })}
            />
          </section>
          <section className="rounded-3xl border border-line/80 bg-surface/50 p-6">
            <SectionTitle>Teks resmi di SSCASN</SectionTitle>
            <p className="-mt-1 mb-3 text-xs leading-relaxed text-muted">Pastikan nama prodi di ijazah Anda sama persis agar aman saat seleksi administrasi.</p>
            <ul className="space-y-1.5">
              {prodi.varian.map((v) => (
                <li key={v} className="rounded-xl border border-line/70 bg-white px-3 py-1.5 font-mono text-xs text-ink">
                  {v}
                </li>
              ))}
            </ul>
          </section>
          {similar.length > 0 && (
            <section className="rounded-3xl border border-amber-200/80 bg-amber-50/50 p-6">
              <h2 className="text-sm font-semibold tracking-[-0.01em] text-amber-950">Prodi lain dengan nama mirip</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-amber-900/90">
                Hati-hati: di seleksi administrasi CASN, nama prodi di ijazah harus sama persis. Cek halaman prodi lain hanya jika sesuai ijazah Anda:
              </p>
              <ul className="mt-4 divide-y divide-amber-200/50 border-t border-amber-200/50">
                {similar.map((s) => (
                  <li key={s.slug}>
                    <Link
                      href={`/jurusan/${s.slug}`}
                      className="flex items-center justify-between gap-2 py-2 text-xs font-medium text-ink transition-colors hover:text-[#B91C1C]"
                    >
                      <span className="truncate">{titleCase(s.label)}</span>
                      <span className="num shrink-0 text-muted">{num(s.totalKuota)} kuota</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
