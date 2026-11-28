import Link from "next/link";
import { SearchBox } from "@/components/SearchBox";
import { InstansiLogo } from "@/components/InstansiLogo";
import { RelativeTime } from "@/components/RelativeTime";
import { ChangeList } from "@/components/ChangeList";
import { JsonLd, SectionTitle } from "@/components/ui";
import { getChanges, getDataset, getMeta } from "@/lib/data";
import { num } from "@/lib/format";
import { titleCase } from "@/lib/normalize";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

const CHIPS = [
  { href: "/jurusan/semua-jurusan-s1", label: "Semua Jurusan S-1" },
  { href: "/cari?q=sma", label: "SMA/SLTA" },
  { href: "/cari?jenjang=D-III", label: "D-III" },
  { href: "/cari?jenis=PENYANDANG+DISABILITAS", label: "Disabilitas" },
  { href: "/cari?jenis=PUTRA%2FPUTRI+PAPUA", label: "Putra/Putri Papua" },
];

const FAQ = [
  {
    q: "Apakah ini situs resmi BKN?",
    a: "Bukan. Formasi adalah situs independen yang menyalin data publik formasi dari SSCASN BKN agar lebih mudah dicari. Pendaftaran tetap hanya di sscasn.bkn.go.id.",
  },
  {
    q: "Seberapa baru datanya?",
    a: "Data diambil otomatis dari SSCASN setiap jam. Waktu sinkronisasi terakhir selalu tertulis di bagian atas halaman dan di halaman Status.",
  },
  {
    q: "Kenapa formasi “Semua Jurusan” ikut muncul saat saya cari jurusan tertentu?",
    a: "Formasi dengan kualifikasi “S-1 Semua Jurusan” (atau D-III/D-IV) terbuka untuk lulusan prodi apa pun di jenjang itu, jadi selalu kami tampilkan dengan label terpisah.",
  },
  {
    q: "Formasi guru PPPK tidak punya daftar jurusan?",
    a: "Benar, data SSCASN untuk PPPK Guru Sekolah Rakyat tidak memuat kualifikasi pendidikan. Kami menampilkan mata pelajaran dari nama jabatan; kualifikasi lengkap lihat pengumuman resmi.",
  },
];

export default async function Home() {
  const [ds, meta, changes] = await Promise.all([getDataset(), getMeta(), getChanges()]);
  const totalKuota = meta?.totalKuota ?? 0;
  const topProdi = [...ds.prodi].sort((a, b) => b.totalKuota - a.totalKuota).slice(0, 12);
  const s1Wild = ds.wildcard.find((w) => w.jenjang === "S-1");

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Formasi",
          url: SITE_URL,
          potentialAction: { "@type": "SearchAction", target: `${SITE_URL}/cari?q={search_term_string}`, "query-input": "required name=search_term_string" },
        }}
      />
      <section className="relative border-b border-line">
        <div aria-hidden className="dot-grid pointer-events-none absolute inset-0" />
        <div className="container-page relative grid grid-cols-1 gap-10 py-12 md:grid-cols-[3fr_2fr] md:py-20">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1 text-xs text-muted">
              <span aria-hidden className={`size-1.5 rounded-full ${meta?.status === "stale" ? "bg-accent" : "bg-success"}`} />
              Data SSCASN 2026 · diperbarui <RelativeTime iso={meta?.checkedAt ?? null} />
            </p>
            <h1 className="mt-5 text-[32px] font-semibold leading-[1.1] tracking-[-0.025em] text-ink sm:text-4xl">
              Cari formasi CASN dari jurusanmu.
            </h1>
            <p className="mt-3 max-w-xl text-base text-muted">
              <span className="num text-ink">{num(meta?.rows ?? ds.list.length)}</span> formasi,{" "}
              <span className="num text-ink">{num(ds.prodi.length)}</span> jurusan,{" "}
              <span className="num text-ink">{num(ds.instansi.length)}</span> instansi. Tanpa pilih instansi dulu.
            </p>
            <div className="relative z-30 mt-6 max-w-2xl">
              <SearchBox size="lg" version={meta?.hash} />
            </div>
            <ul className="mt-4 flex flex-wrap gap-2" aria-label="Pencarian cepat">
              {CHIPS.map((c) => (
                <li key={c.href}>
                  <Link href={c.href} className="inline-block rounded-md border border-line bg-white px-3 py-1.5 text-sm text-ink hover:border-ink/30">
                    {c.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="self-center">
            <dl className="grid grid-cols-2 overflow-hidden rounded-lg border border-line bg-white">
              {[
                ["Total kuota", totalKuota],
                ["Formasi", meta?.rows ?? ds.list.length],
                ["Jurusan", ds.prodi.length],
                ["Instansi", ds.instansi.length],
              ].map(([label, v], i) => (
                <div key={label as string} className={`p-4 sm:p-5 ${i % 2 === 0 ? "border-r" : ""} ${i < 2 ? "border-b" : ""} border-line`}>
                  <dt className="text-xs text-muted">{label}</dt>
                  <dd className="num mt-1 text-2xl font-semibold text-ink">{num(v as number)}</dd>
                </div>
              ))}
            </dl>
            <ul className="mt-4 flex flex-wrap items-center gap-3" aria-label="Instansi">
              {ds.instansi.map((i) => (
                <li key={i.slug}>
                  <Link
                    href={`/instansi/${i.slug}`}
                    title={i.nama}
                    className="block opacity-60 grayscale transition-[filter,opacity] duration-150 hover:opacity-100 hover:grayscale-0 focus-visible:opacity-100 focus-visible:grayscale-0"
                  >
                    <InstansiLogo nama={i.nama} logo={i.logo} singkatan={i.singkatan} size={32} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <div className="container-page space-y-14 py-12">
        <section>
          <SectionTitle aside={<Link href="/jurusan" className="text-primary hover:underline">Semua jurusan →</Link>}>Jurusan terpopuler</SectionTitle>
          <ul className="flex flex-wrap gap-2">
            {topProdi.map((p) => (
              <li key={p.slug}>
                <Link href={`/jurusan/${p.slug}`} className="inline-flex items-center gap-2 rounded-md border border-line px-3 py-1.5 text-sm hover:border-ink/30">
                  <span className="text-ink">{titleCase(p.label)}</span>
                  <span className="num text-xs text-muted">{num(p.totalKuota)}</span>
                </Link>
              </li>
            ))}
            {s1Wild && (
              <li>
                <Link
                  href="/jurusan/semua-jurusan-s1"
                  className="inline-flex items-center gap-2 rounded-md border border-primary/30 bg-primary/5 px-3 py-1.5 text-sm text-primary hover:border-primary"
                >
                  Semua Jurusan S-1 <span className="num text-xs">{num(s1Wild.totalKuota)}</span>
                </Link>
              </li>
            )}
          </ul>
        </section>

        <section>
          <SectionTitle>Instansi</SectionTitle>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {ds.instansi.map((i) => (
              <li key={i.slug}>
                <Link href={`/instansi/${i.slug}`} className="card flex items-center gap-3 p-4 hover:border-ink/20">
                  <InstansiLogo nama={i.nama} logo={i.logo} singkatan={i.singkatan} size={40} />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-ink">{i.nama}</div>
                    <div className="num text-xs text-muted">
                      {num(i.totalKuota)} kuota · {num(i.totalFormasi)} formasi
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <SectionTitle aside={<Link href="/terbaru" className="text-primary hover:underline">Semua perubahan →</Link>}>Perubahan terbaru</SectionTitle>
          {changes.length ? (
            <ChangeList changes={changes.slice(0, 5)} />
          ) : (
            <p className="card p-4 text-sm text-muted">
              Belum ada perubahan sejak sinkronisasi pertama. Formasi baru, kuota berubah, dan formasi dihapus akan tercatat di sini.
            </p>
          )}
        </section>

        <section className="grid gap-8 md:grid-cols-[1fr_2fr]">
          <h2 className="text-xl font-semibold tracking-[-0.01em]">Pertanyaan umum</h2>
          <div className="divide-y divide-line border-y border-line">
            {FAQ.map((f) => (
              <details key={f.q} className="group py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded text-sm font-medium text-ink">
                  {f.q}
                  <span aria-hidden className="text-muted group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-2 text-sm text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
