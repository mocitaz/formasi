import type { Metadata } from "next";
import { SELEKSI_LABEL } from "@/lib/site";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, CheckCircle2, GraduationCap, Layers, Search, Target } from "lucide-react";
import { FormasiList } from "@/components/FormasiList";
import { PageBanner } from "@/components/PageBanner";
import { headBtn } from "@/components/PageHead";
import { Panel } from "@/components/Panel";
import { RankList } from "@/components/RankList";
import { Breadcrumbs } from "@/components/ui";
import { formasiForProdi, getDataset, groupCount, sumKuota, type Dataset } from "@/lib/data";
import { jenjangLabel, num } from "@/lib/format";
import { prettyJabatan, titleCase } from "@/lib/normalize";
import { findSimilarProdi } from "@/lib/similar-prodi";
import { wildcardFromSlug, wildcardSlug } from "@/lib/wildcard";
import type { Jenjang } from "@/lib/types";

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  const ds = await getDataset();
  const topProdi = [...ds.prodi].sort((a, b) => b.totalKuota - a.totalKuota).slice(0, 100);
  return [...topProdi.map((p) => ({ slug: p.slug })), ...ds.wildcard.map((w) => ({ slug: wildcardSlug(w.jenjang) }))];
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
  const inst = groupCount(list, (f) => `${f.instansi.slug}|${f.instansi.nama}`);
  const kuota = sumKuota(list);
  return (
    <div className="container-page pb-20 pt-5 sm:pt-6">
      <PageBanner
        eyebrow={<Breadcrumbs items={[{ href: "/jurusan", label: "Jurusan" }, { label: `Semua Jurusan ${label}` }]} />}
        title={
          <>
            Terbuka untuk semua
            <br className="hidden sm:block" /> jurusan {label}.
          </>
        }
        desc={`Lulusan ${label} jurusan apa pun bisa melamar formasi di bawah ini. Tetap cek syarat khusus tiap formasi sebelum mendaftar.`}
        card={{
          icon: <Layers aria-hidden className="size-5" />,
          iconClass: "bg-emerald-500",
          title: (
            <>
              <span className="tabular-nums">{num(list.length)}</span> formasi terbuka
            </>
          ),
          tag: `Semua jurusan ${label}`,
          tagClass: "text-emerald-700",
          foot: [
            <>
              <span className="font-semibold text-ink tabular-nums">{num(kuota)}</span> kuota
            </>,
            <>
              <span className="font-semibold text-ink tabular-nums">{num(inst.length)}</span> instansi
            </>,
          ],
        }}
        mobileStats={
          <>
            <span className="font-semibold text-ink tabular-nums">{num(list.length)}</span> formasi ·{" "}
            <span className="font-semibold text-ink tabular-nums">{num(kuota)}</span> kuota ·{" "}
            <span className="font-semibold text-ink tabular-nums">{num(inst.length)}</span> instansi
          </>
        }
      >
        <div className="mt-5">
          <Link href={`/cari?jenjang=${encodeURIComponent(jenjang)}`} className={headBtn("dark")}>
            <Search aria-hidden className="size-4" />
            Cari dengan filter
          </Link>
        </div>
      </PageBanner>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_340px]">
        <Panel title="Daftar formasi" aside={`${num(list.length)} formasi`} className="min-w-0">
          <FormasiList inset list={list} limit={30} moreHref={`/cari?jenjang=${encodeURIComponent(jenjang)}`} wildcardHit />
        </Panel>
        <aside className="min-w-0">
          <Panel title="Per instansi" aside={`${num(inst.length)} instansi`} className="lg:sticky lg:top-20">
            <RankList
              inset
              items={inst.map(([k, v]) => {
                const [s, n] = k.split("|");
                return { key: s, href: `/instansi/${s}`, label: n, value: v.kuota, sub: `${num(v.formasi)} formasi` };
              })}
            />
          </Panel>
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
  const kuota = sumKuota(direct);

  return (
    <div className="container-page pb-20 pt-5 sm:pt-6">
      <PageBanner
        eyebrow={<Breadcrumbs items={[{ href: "/jurusan", label: "Jurusan" }, { label: name }]} />}
        title={name}
        desc={
          <>
            Lulusan {name} bisa melamar <strong className="font-semibold text-ink">{num(direct.length)} formasi</strong> di{" "}
            <strong className="font-semibold text-ink">{num(prodi.instansi.length)} instansi</strong>
            {wildcard.length > 0 && (
              <>
                , plus <strong className="font-semibold text-ink">{num(wildcard.length)}</strong> formasi terbuka semua jurusan {jl}
              </>
            )}
            .
          </>
        }
        card={{
          icon: <GraduationCap aria-hidden className="size-5" />,
          iconClass: "bg-emerald-500",
          title: (
            <>
              <span className="tabular-nums">{num(kuota)}</span> kuota langsung
            </>
          ),
          tag: `${jl} · 1-to-1 SSCASN`,
          tagClass: "text-emerald-700",
          foot: [
            <>
              <span className="font-semibold text-ink tabular-nums">{num(direct.length)}</span> formasi
            </>,
            <>
              <span className="font-semibold text-ink tabular-nums">{num(prodi.instansi.length)}</span> instansi
            </>,
          ],
        }}
        card2={
          wildcard.length > 0
            ? {
                icon: <Layers aria-hidden className="size-4" />,
                iconClass: "bg-ink",
                title: (
                  <>
                    +<span className="tabular-nums">{num(wildcard.length)}</span> formasi
                  </>
                ),
                tag: `Semua jurusan ${jl}`,
                tagClass: "text-[#DC2626]",
              }
            : undefined
        }
        mobileStats={
          <>
            <span className="font-semibold text-ink tabular-nums">{num(kuota)}</span> kuota ·{" "}
            <span className="font-semibold text-ink tabular-nums">{num(direct.length)}</span> formasi ·{" "}
            <span className="font-semibold text-ink tabular-nums">{num(prodi.instansi.length)}</span> instansi
          </>
        }
      >
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Link href={`/cari?jurusan=${prodi.slug}`} className={headBtn("dark")}>
            <Search aria-hidden className="size-4" />
            Cari dengan filter
          </Link>
          <Link href="/rekomendasi" className={`${headBtn()} bg-white/80 backdrop-blur`}>
            <Target aria-hidden className="size-4" />
            Rekomendasi untukku
          </Link>
        </div>
      </PageBanner>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-4">
          <Panel title={`Formasi yang menerima ${name}`} aside={`${num(direct.length)} formasi`}>
            <FormasiList inset list={direct} limit={30} moreHref={`/cari?jurusan=${prodi.slug}`} highlight={[prodi.slug]} />
          </Panel>

          {wildcard.length > 0 && (
            <Panel
              title={`Juga terbuka: semua jurusan ${jl}`}
              aside={
                <Link href={`/jurusan/${wildcardSlug(prodi.jenjang)}`} className="font-medium text-[#DC2626] hover:underline">
                  {num(wildcard.length)} formasi
                </Link>
              }
            >
              <p className="border-b border-[#F0F0F3] px-4 py-3 text-[12.5px] text-muted sm:px-5">
                Formasi ini tidak menyebut {name} secara khusus, tetapi menerima lulusan {jl} jurusan apa pun.
              </p>
              <FormasiList inset list={wildcard} limit={10} moreHref={`/jurusan/${wildcardSlug(prodi.jenjang)}`} wildcardHit />
            </Panel>
          )}
        </div>

        <aside className="min-w-0 space-y-4">
          <Panel title="Teks resmi di SSCASN" aside={`${prodi.varian.length} ejaan`}>
            <div className="p-3">
              <p className="px-1 pb-2.5 text-[12px] leading-relaxed text-muted">Pastikan nama prodi di ijazahmu sama persis agar aman saat seleksi administrasi.</p>
              <ul className="space-y-1.5">
                {prodi.varian.map((v) => (
                  <li key={v} className="flex items-center gap-2 rounded-xl bg-[#F5F5F7] px-3 py-2 font-mono text-[12px] text-ink">
                    <CheckCircle2 aria-hidden className="size-3.5 shrink-0 text-emerald-600" />
                    {v}
                  </li>
                ))}
              </ul>
            </div>
          </Panel>

          <Panel title="Per instansi" aside={`${num(perInstansi.length)} instansi`}>
            <RankList
              inset
              items={perInstansi.map(([k, v]) => {
                const [s, n] = k.split("|");
                return { key: s, href: `/instansi/${s}`, label: n, value: v.kuota, sub: `${num(v.formasi)} formasi` };
              })}
            />
          </Panel>

          <Panel title="Jabatan teratas" aside={`Top ${perJabatan.length}`}>
            <RankList
              inset
              rank={false}
              items={perJabatan.map(([k, v]) => {
                const [s, n] = k.split("|");
                return { key: s, href: `/jabatan/${s}`, label: prettyJabatan(n), value: v.kuota, sub: `${num(v.formasi)} formasi` };
              })}
            />
          </Panel>

          {similar.length > 0 && (
            <section className="rounded-[24px] bg-amber-50 p-3">
              <div className="flex items-start gap-2.5 px-2 pb-2.5 pt-1">
                <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-700" />
                <div>
                  <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-amber-950">Prodi dengan nama mirip</h2>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-amber-900/80">Nama prodi di ijazah harus sama persis. Buka hanya jika sesuai ijazahmu.</p>
                </div>
              </div>
              <ul className="overflow-hidden rounded-2xl bg-white">
                {similar.map((s) => (
                  <li key={s.slug} className="border-b border-[#F5F5F7] last:border-b-0">
                    <Link href={`/jurusan/${s.slug}`} className="group flex h-11 items-center justify-between gap-3 px-4 text-[13px] transition-colors hover:bg-[#FAFAFB]">
                      <span className="truncate font-medium text-ink group-hover:text-[#DC2626]">{titleCase(s.label)}</span>
                      <span className="shrink-0 text-[12px] text-muted tabular-nums">{num(s.totalKuota)} kuota</span>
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
