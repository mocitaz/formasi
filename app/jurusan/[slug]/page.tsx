import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, Building2, CheckCircle2, FileCheck2, GraduationCap, Layers, Play, Search, Users } from "lucide-react";
import { FormasiAuthModal } from "@/components/FormasiAuthModal";
import { FormasiList } from "@/components/FormasiList";
import { PageBanner } from "@/components/PageBanner";
import { PageFaq, type FaqItem } from "@/components/PageFaq";
import { Panel } from "@/components/Panel";
import { RankList } from "@/components/RankList";
import { Breadcrumbs } from "@/components/ui";
import { provinsiSlug } from "@/lib/aggregate";
import { getCurrentUser } from "@/lib/auth/session";
import { formasiForProdi, getDataset, groupCount, sumKuota, type Dataset } from "@/lib/data";
import { jenjangLabel, num } from "@/lib/format";
import { prettyJabatan, titleCase } from "@/lib/normalize";
import { findSimilarProdi } from "@/lib/similar-prodi";
import { SEO_LABEL } from "@/lib/site";
import type { Jenjang } from "@/lib/types";
import { wildcardFromSlug, wildcardSlug } from "@/lib/wildcard";

// Halaman detail jurusan wajib login (popup modal) → render per-request.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

function resolveSummary(ds: Dataset, slug: string) {
  const wj = wildcardFromSlug(slug);
  if (wj) {
    const w = ds.wildcard.find((x) => x.jenjang === wj);
    return w ? ({ kind: "wildcard", jenjang: wj, totalFormasi: w.totalFormasi, totalKuota: w.totalKuota } as const) : null;
  }
  const p = ds.prodiBySlug.get(slug);
  if (!p) return null;
  return { kind: "prodi", prodi: p } as const;
}

function resolveFull(ds: Dataset, slug: string) {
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
  const r = resolveSummary(await getDataset(), slug);
  if (!r) return { title: "Jurusan tidak ditemukan" };
  if (r.kind === "wildcard") {
    const rawTitle = `Formasi ${SEO_LABEL} Semua Jurusan ${jenjangLabel(r.jenjang)} (${num(r.totalKuota)} Kuota)`;
    const title = rawTitle.length > 52 ? `${rawTitle.slice(0, 49).trimEnd()}…` : rawTitle;
    const description = `Daftar ${num(r.totalFormasi)} formasi (${num(r.totalKuota)} kuota) ${SEO_LABEL} yang terbuka untuk lulusan ${jenjangLabel(r.jenjang)} semua jurusan.`;
    return {
      title,
      description,
      // Halaman detail jurusan memerlukan login (modal auth), sehingga hindari soft-404/thin-content di Googlebot.
      robots: { index: false, follow: true },
      alternates: { canonical: `/jurusan/${slug}` },
      openGraph: { title, description, url: `/jurusan/${slug}` },
      twitter: { card: "summary_large_image", title, description },
    };
  }
  const name = titleCase(r.prodi.label);
  const rawTitle = `Formasi ${SEO_LABEL} ${name} (${num(r.prodi.totalKuota)} Kuota)`;
  const title = rawTitle.length > 52 ? `${rawTitle.slice(0, 49).trimEnd()}…` : rawTitle;
  const rawDesc = `Lulusan ${name} bisa melamar ${num(r.prodi.totalFormasi)} formasi di ${num(r.prodi.instansi.length)} instansi (${num(
    r.prodi.totalKuota,
  )} kuota).`;
  const description = rawDesc.length > 158 ? `${rawDesc.slice(0, 155).trimEnd()}…` : rawDesc;
  return {
    title,
    description,
    // Halaman detail jurusan memerlukan login (modal auth), sehingga hindari soft-404/thin-content di Googlebot.
    robots: { index: false, follow: true },
    alternates: { canonical: `/jurusan/${r.prodi.slug}` },
    openGraph: { title, description, url: `/jurusan/${r.prodi.slug}` },
    twitter: { card: "summary_large_image", title, description },
  };
}

function WildcardPage({ jenjang, list }: { jenjang: Jenjang; list: Dataset["list"] }) {
  const label = jenjangLabel(jenjang);
  const inst = groupCount(list, (f) => `${f.instansi.slug}|${f.instansi.nama}`);
  const kuota = sumKuota(list);
  return (
    <div className="bg-white">
      <PageBanner
        fullBleed
        eyebrow={<Breadcrumbs items={[{ href: "/jurusan", label: "Jurusan" }, { label: `Semua Jurusan ${label}` }]} />}
        title={`Semua Jurusan ${label}.`}
        desc={`Lulusan ${label} jurusan apa pun dapat melamar ${num(list.length)} formasi di ${num(inst.length)} instansi.`}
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
        <div className="mt-5 flex flex-wrap gap-2">
          <Link
            href={`/cari?jenjang=${encodeURIComponent(jenjang)}`}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#DC2626] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
          >
            <Search aria-hidden className="size-3.5" />
            Cari dengan Filter
          </Link>
          <Link
            href="/tryout"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-medium text-ink shadow-2xs ring-1 ring-slate-200 transition-colors hover:bg-slate-50"
          >
            <Play aria-hidden className="size-3.5 text-[#DC2626]" />
            Tryout CAT 2026
          </Link>
        </div>
      </PageBanner>

      <div className="container-page pb-24 pt-7">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_340px]">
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

        <div className="pt-10">
          <PageFaq
            title={`Pertanyaan seputar Formasi Semua Jurusan ${label}`}
            items={[
              {
                q: `Apakah lulusan ${label} dari jurusan apa pun benar-benar bisa melamar daftar ini?`,
                a: `Ya. Tercatat ${num(list.length)} formasi (${num(kuota)} kuota) di ${num(inst.length)} instansi yang menerima lulusan ${label} lintas jurusan. Tetap periksa syarat khusus seperti batas usia, tinggi badan, atau sertifikat di detail tiap formasi.`,
              },
              {
                q: "Apakah persaingan formasi semua jurusan lebih ketat?",
                a: "Umumnya jumlah pelamarnya lebih tinggi karena terbuka untuk banyak latar belakang pendidikan. Gunakan menu Statistik untuk melihat rasio pelamar vs kuota tiap instansi sebelum memilih.",
              },
              {
                q: "Apakah saya tetap perlu mengecek formasi khusus prodi saya?",
                a: "Sangat disarankan. Selain formasi semua jurusan ini, cek juga direktori jurusan untuk melihat formasi yang khusus mencantumkan nama prodi ijazah Anda karena pesaingnya lebih tersegmentasi.",
              },
            ] satisfies FaqItem[]}
          />
        </div>
      </div>
    </div>
  );
}

export default async function JurusanPage({ params }: Props) {
  const [{ slug }, user] = await Promise.all([params, getCurrentUser()]);
  const ds = await getDataset();

  if (!user) {
    const s = resolveSummary(ds, slug);
    if (!s) notFound();
    const isWild = s.kind === "wildcard";
    const title = isWild ? `Semua Jurusan ${jenjangLabel(s.jenjang)}` : titleCase(s.prodi.label);
    const formasiCount = isWild ? s.totalFormasi : s.prodi.totalFormasi;
    const kuotaCount = isWild ? s.totalKuota : s.prodi.totalKuota;
    const instansiCount = isWild ? ds.instansi.length : s.prodi.instansi.length;
    const subLabel = isWild ? `${num(formasiCount)} formasi terbuka` : `${num(formasiCount)} formasi · ${num(instansiCount)} instansi`;
    return (
      <div className="relative min-h-[75vh]">
        <div className="container-page py-8 sm:py-10 select-none pointer-events-none" aria-hidden="true">
          <div className="rounded-[24px] border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <div className="flex items-start gap-4">
              <span className="inline-flex size-13 shrink-0 items-center justify-center rounded-2xl bg-[#FEF2F2] text-[#DC2626]">
                <GraduationCap aria-hidden className="size-6" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-semibold text-slate-500">Direktori Jurusan CPNS 2026</p>
                <h1 className="mt-1 text-[22px] font-bold tracking-[-0.02em] text-ink sm:text-[26px]">{title}</h1>
                <p className="mt-1.5 text-[13px] text-slate-500">{subLabel}</p>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 blur-[5px] sm:grid-cols-4">
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-[11px] text-slate-400">Total Kuota</p>
                <p className="mt-1 text-[18px] font-bold text-ink">{num(kuotaCount)} kursi</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-[11px] text-slate-400">Formasi Cocok</p>
                <p className="mt-1 text-[18px] font-bold text-ink">{num(formasiCount)} formasi</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-[11px] text-slate-400">Instansi</p>
                <p className="mt-1 text-[16px] font-bold text-ink">{num(instansiCount)} instansi</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-[11px] text-slate-400">Sumber Data</p>
                <p className="mt-1 text-[16px] font-bold text-ink">SSCASN BKN</p>
              </div>
            </div>
            <div className="mt-6 space-y-3 blur-[6px] opacity-65">
              <div className="h-24 rounded-2xl bg-slate-100" />
              <div className="h-32 rounded-2xl bg-slate-100" />
            </div>
          </div>
        </div>
        <FormasiAuthModal
          nextPath={`/jurusan/${slug}`}
          backHref="/jurusan"
          heading="Buka Detail Jurusan"
          showLogo={false}
          jabatan={title}
          instansi={subLabel}
          kuota={kuotaCount}
        />
      </div>
    );
  }

  const r = resolveFull(ds, slug);
  if (!r) notFound();
  if (r.kind === "wildcard") return <WildcardPage jenjang={r.jenjang} list={r.list} />;

  const { prodi, direct, wildcard } = r;
  const name = titleCase(prodi.label);
  const jl = jenjangLabel(prodi.jenjang);
  const perInstansi = groupCount(direct, (f) => `${f.instansi.slug}|${f.instansi.nama}`);
  const perProvinsi = new Map<string, { nama: string; formasi: number; kuota: number }>();
  for (const f of direct) {
    for (const nama of f.lokasi.provinsiList) {
      const s = provinsiSlug(nama);
      const v = perProvinsi.get(s) ?? { nama, formasi: 0, kuota: 0 };
      v.formasi += 1;
      v.kuota += f.jumlah;
      perProvinsi.set(s, v);
    }
  }
  const provinsiRows = [...perProvinsi].sort((a, b) => b[1].kuota - a[1].kuota).slice(0, 12);
  const perJabatan = groupCount(direct, (f) => `${f.jabatan.slug}|${f.jabatan.nama}`).slice(0, 10);
  const similar = findSimilarProdi(ds.prodi, prodi, 8);
  const kuota = sumKuota(direct);

  return (
    <div className="bg-white">
      <PageBanner
        fullBleed
        eyebrow={<Breadcrumbs items={[{ href: "/jurusan", label: "Jurusan" }, { label: name }]} />}
        title={name}
        desc={`Lulusan ${name} dapat melamar ${num(direct.length)} formasi di ${num(prodi.instansi.length)} instansi${
          wildcard.length > 0 ? `, plus ${num(wildcard.length)} formasi semua jurusan ${jl}` : ""
        }.`}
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
        mobileStats={
          <>
            <span className="font-semibold text-ink tabular-nums">{num(kuota)}</span> kuota ·{" "}
            <span className="font-semibold text-ink tabular-nums">{num(direct.length)}</span> formasi ·{" "}
            <span className="font-semibold text-ink tabular-nums">{num(prodi.instansi.length)}</span> instansi
          </>
        }
      >
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Link
            href={`/cari?jurusan=${prodi.slug}`}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#DC2626] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
          >
            <Search aria-hidden className="size-3.5" />
            Cari dengan Filter
          </Link>
          <Link
            href="/tryout"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-medium text-ink shadow-2xs ring-1 ring-slate-200 transition-colors hover:bg-slate-50"
          >
            <Play aria-hidden className="size-3.5 text-[#DC2626]" />
            Tryout CAT 2026
          </Link>
        </div>
      </PageBanner>

      <div className="container-page space-y-6 pb-24 pt-7">
        {/* 4-KPI Summary Strip */}
        <section className="rounded-[24px] bg-[#F5F5F7] p-3.5 sm:p-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { label: "Kuota Langsung", value: num(kuota), sub: `Khusus ${name}`, accent: true, icon: Users },
              { label: "Formasi Prodi", value: num(direct.length), sub: "Tercantum 1-to-1 SSCASN", icon: FileCheck2 },
              { label: "Instansi Membuka", value: num(prodi.instansi.length), sub: "Kementerian & Lembaga", icon: Building2 },
              { label: "Semua Jurusan", value: wildcard.length > 0 ? `+${num(wildcard.length)}` : "0", sub: `Formasi umum ${jl}`, icon: Layers },
            ].map((k) => {
              const Icon = k.icon;
              return (
                <div key={k.label} className="rounded-2xl border border-[#EDEDF0] bg-white p-4">
                  <div className="flex items-center justify-between text-[12px] text-muted">
                    <span>{k.label}</span>
                    <Icon aria-hidden className="size-3.5 text-muted/80" />
                  </div>
                  <p className={`mt-2 text-[22px] font-semibold leading-none tracking-[-0.03em] tabular-nums ${k.accent ? "text-[#DC2626]" : "text-ink"}`}>
                    {k.value}
                  </p>
                  <p className="mt-1.5 truncate text-[11.5px] text-muted">{k.sub}</p>
                </div>
              );
            })}
          </div>
        </section>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_340px]">
          <div className="min-w-0 space-y-5">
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

          <aside className="min-w-0 space-y-5">
            <Panel title="Teks resmi di SSCASN" aside={`${prodi.varian.length} ejaan`}>
              <div className="p-3">
                <p className="px-1 pb-2.5 text-[12px] leading-relaxed text-muted">
                  Pastikan nama prodi di ijazahmu sama persis agar aman saat seleksi administrasi.
                </p>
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

            {provinsiRows.length > 0 && (
              <Panel title="Per provinsi" aside={`${num(perProvinsi.size)} provinsi`}>
                <RankList
                  inset
                  rank={false}
                  items={provinsiRows.map(([s, v]) => ({
                    key: s,
                    href: `/cari?jurusan=${prodi.slug}&lokasi=${s}`,
                    label: v.nama,
                    value: v.kuota,
                    sub: `${num(v.formasi)} formasi`,
                  }))}
                />
                <p className="border-t border-[#F0F0F3] px-4 py-3 text-[11.5px] leading-snug text-muted">
                  Hanya formasi yang mencantumkan provinsi. Penempatan bernama unit kerja (mis. UPT) tidak dihitung di sini.
                </p>
              </Panel>
            )}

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
              <section className="rounded-[24px] bg-amber-50/80 p-3">
                <div className="flex items-start gap-2.5 px-2 pb-2.5 pt-1">
                  <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-700" />
                  <div>
                    <h2 className="text-[14.5px] font-semibold tracking-[-0.02em] text-amber-950">Prodi dengan nama mirip</h2>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-amber-900/80">
                      Nama prodi di ijazah harus sama persis. Buka hanya jika sesuai ijazahmu.
                    </p>
                  </div>
                </div>
                <ul className="overflow-hidden rounded-2xl bg-white">
                  {similar.map((s) => (
                    <li key={s.slug} className="border-b border-[#F5F5F7] last:border-b-0">
                      <Link
                        href={`/jurusan/${s.slug}`}
                        className="group flex h-11 items-center justify-between gap-3 px-4 text-[13px] transition-colors hover:bg-[#FAFAFB]"
                      >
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

        <div className="pt-6">
          <PageFaq
            title={`Pertanyaan seputar Formasi ${name}`}
            items={[
              {
                q: `Berapa banyak formasi CPNS 2026 untuk lulusan ${name}?`,
                a: `Tercatat ${num(direct.length)} formasi langsung (${num(kuota)} kuota) di ${num(prodi.instansi.length)} instansi yang mencantumkan ${name} secara eksplisit${
                  wildcard.length > 0 ? `, ditambah ${num(wildcard.length)} formasi terbuka semua jurusan ${jl}` : ""
                }.`,
              },
              {
                q: "Apakah jurusan dengan nama sedikit berbeda tetap bisa melamar?",
                a: "Sangat disarankan hanya melamar formasi yang nomenklatur prodi-nya sama persis dengan ijazah Anda, kecuali instansi secara tertulis menyatakan penyetaraan pada surat edaran resminya.",
              },
              {
                q: "Bagaimana langkah terbaik memilih formasi dari daftar ini?",
                a: "Bandingkan kuota per lokasi, cek syarat khusus (batas usia, IPK, akreditasi, atau sertifikat bahasa), lalu pantau rasio persaingan pelamar instansi tersebut di menu Statistik.",
              },
            ] satisfies FaqItem[]}
          />
        </div>
      </div>
    </div>
  );
}
