import Link from "next/link";
import { SearchBox } from "@/components/SearchBox";
import { InstansiLogo } from "@/components/InstansiLogo";
import Image from "next/image";
import heroImg from "@/public/hero/casn-hero.jpg";
import { RelativeTime } from "@/components/RelativeTime";
import { ChangeList } from "@/components/ChangeList";
import { JsonLd } from "@/components/ui";
import { getChanges, getDataset, getMeta, groupCount, dataVersion } from "@/lib/data";
import { jenjangLabel, num } from "@/lib/format";
import { getUpcomingInstansi, TOTAL_INSTANSI_TARGET } from "@/lib/instansi-catalog";
import { wildcardSlug } from "@/lib/wildcard";
import { titleCase } from "@/lib/normalize";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

/** Gradasi abu gelap natural tipis dengan kurva ease-out agar teks terbaca tanpa menutupi foto. */
function easedScrim(direction: string, from = 8, to = 82, maxAlpha = 0.78): string {
  const stops = Array.from({ length: 15 }, (_, i) => {
    const t = i / 14;
    const a = maxAlpha * Math.pow(1 - t, 1.9);
    return `rgba(15,23,42,${a.toFixed(3)}) ${(from + t * (to - from)).toFixed(1)}%`;
  });
  return `linear-gradient(${direction}, rgba(15,23,42,${maxAlpha}) 0%, ${stops.join(", ")}, rgba(15,23,42,0.06) 100%)`;
}

const SHADES = ["#7F1D1D", "#991B1B", "#B91C1C", "#DC2626", "#EF4444", "#F87171", "#FCA5A5", "#FECACA"];

const pct = (v: number, total: number) => `${((v / total) * 100).toFixed(1).replace(".", ",")}%`;

const labelJenis = (k: string) =>
  /^(CPNS|PPPK)/.test(k) || k !== k.toUpperCase() ? k : k.charAt(0) + k.slice(1).toLowerCase().replace("/putri papua", "/Putri Papua");

function pengadaanNames(list: { jenisPengadaan: string }[]): string[] {
  return [...new Set(list.map((f) => f.jenisPengadaan))].sort();
}

function Bar({ value, max }: { value: number; max: number }) {
  return (
    <span aria-hidden className="mt-1.5 block h-1 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
      <span className="block h-full rounded-full bg-[#B91C1C]" style={{ width: `${Math.max(2, (value / max) * 100)}%` }} />
    </span>
  );
}

function Section({
  title,
  desc,
  link,
  children,
}: {
  title: string;
  desc?: string;
  link?: { href: string; label: string };
  children: React.ReactNode;
}) {
  return (
    <section className="grid grid-cols-1 gap-x-12 gap-y-5 border-t border-line pt-8 first:border-t-0 md:grid-cols-[240px_1fr] [&+section]:mt-14">
      <header>
        <h2 className="text-xl font-semibold tracking-[-0.015em] text-ink">{title}</h2>
        {desc && <p className="mt-1.5 text-sm leading-relaxed text-muted">{desc}</p>}
        {link && (
          <Link href={link.href} className="mt-3 inline-block text-sm font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-[#B91C1C]">
            {link.label} →
          </Link>
        )}
      </header>
      <div className="min-w-0">{children}</div>
    </section>
  );
}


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
    onlyIfMapel: true,
    a: "Benar, data SSCASN untuk PPPK Guru Sekolah Rakyat tidak memuat kualifikasi pendidikan. Kami menampilkan mata pelajaran dari nama jabatan; kualifikasi lengkap lihat pengumuman resmi.",
  },
];

export default async function Home() {
  const [ds, meta, changes] = await Promise.all([getDataset(), getMeta(), getChanges()]);
  const totalKuota = meta?.totalKuota ?? 0;
  const topProdi = [...ds.prodi].sort((a, b) => b.totalKuota - a.totalKuota).slice(0, 12);
  const s1Wild = ds.wildcard.find((w) => w.jenjang === "S-1");
  // Tombol cepat & teks hanya untuk yang benar-benar ada di data (mis. event Nasional tidak punya "S-1 Semua Jurusan").
  const jenisSet = new Set(ds.list.map((f) => f.jenisFormasi));
  const jenjangSet = new Set(ds.prodi.map((p) => p.jenjang));
  const chips = [
    ...ds.wildcard.map((w) => ({ href: `/jurusan/${wildcardSlug(w.jenjang)}`, label: `Semua Jurusan ${jenjangLabel(w.jenjang)}` })),
    ...(["D-III", "D-IV", "S-2"] as const).filter((j) => jenjangSet.has(j)).map((j) => ({ href: `/cari?jenjang=${j}`, label: j })),
    ...(jenisSet.has("PENYANDANG DISABILITAS") ? [{ href: "/cari?jenis=PENYANDANG+DISABILITAS", label: "Disabilitas" }] : []),
    ...(jenisSet.has("PUTRA/PUTRI PAPUA") ? [{ href: "/cari?jenis=PUTRA%2FPUTRI+PAPUA", label: "Putra/Putri Papua" }] : []),
    ...(jenisSet.has("LULUSAN TERBAIK") ? [{ href: "/cari?jenis=LULUSAN+TERBAIK", label: "Lulusan Terbaik" }] : []),
  ].slice(0, 6);
  const hasMapel = ds.list.some((f) => f.mapel);
  const faq = FAQ.filter((f) => !("onlyIfMapel" in f) || hasMapel);
  const eyebrow = [...(meta?.events ?? []), ...pengadaanNames(ds.list)].join(" · ");
  const pengadaan = groupCount(ds.list, (f) => f.jenisPengadaan);
  const jenisFormasi = groupCount(ds.list, (f) => f.jenisFormasi);
  const upcomingInstansi = getUpcomingInstansi(ds.instansi);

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
      <section className="relative isolate overflow-hidden bg-slate-900 text-white">
        {/* Foto penuh dengan overlay abu tipis natural */}
        <div className="absolute inset-0 -z-10 hidden md:block">
          <Image
            src={heroImg}
            alt="Aparatur Sipil Negara berseragam khaki berjalan di halaman kantor instansi pemerintah dengan bendera Merah Putih"
            fill
            priority
            placeholder="blur"
            sizes="100vw"
            quality={80}
            className="kenburns object-cover object-[72%_25%]"
          />
        </div>
        <div aria-hidden className="absolute inset-0 -z-10 hidden md:block" style={{ background: easedScrim("90deg", 12, 78, 0.78) }} />
        <div aria-hidden className="absolute inset-0 -z-10 hidden md:block bg-[linear-gradient(to_top,rgba(15,23,42,0.4),transparent_45%)]" />

        <div className="container-page">
          <div className="max-w-[520px] py-10 md:py-14">
            <p className="text-xs font-medium tracking-wide text-white/80">{eyebrow}</p>
            <h1 className="mt-2.5 text-[32px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[42px]">
              Cari formasi CASN dari jurusanmu.
            </h1>
            <div className="relative z-30 mt-5 text-ink">
              <SearchBox size="lg" version={dataVersion(meta)} />
            </div>
            <p className="mt-3 flex flex-wrap gap-x-3.5 gap-y-1 text-xs">
              <span className="text-white/75">Populer:</span>
              {chips.slice(0, 4).map((c) => (
                <Link key={c.href} href={c.href} className="text-white/95 underline decoration-white/35 underline-offset-4 hover:decoration-white">
                  {c.label}
                </Link>
              ))}
            </p>
            <dl className="mt-6 flex flex-wrap items-baseline gap-x-6 gap-y-2 border-t border-white/15 pt-4 text-xs text-white/80">
              <div>
                <dd className="num inline text-base font-semibold text-white">{num(totalKuota)}</dd>{" "}
                <dt className="inline">kuota</dt>
              </div>
              <div>
                <dd className="num inline text-base font-semibold text-white">{num(meta?.rows ?? ds.list.length)}</dd>{" "}
                <dt className="inline">formasi</dt>
              </div>
              <div>
                <dd className="num inline text-base font-semibold text-white">{num(ds.prodi.length)}</dd>{" "}
                <dt className="inline">jurusan</dt>
              </div>
              <div>
                <dd className="num inline text-base font-semibold text-white">{num(ds.instansi.length)}/{TOTAL_INSTANSI_TARGET}</dd>{" "}
                <dt className="inline">instansi</dt>
              </div>
            </dl>
          </div>
        </div>

        <p className="absolute bottom-3 right-4 z-10 text-[11px] text-white/80 drop-shadow-sm">
          SSCASN BKN · <RelativeTime iso={meta?.checkedAt ?? null} />
          {meta?.status === "stale" && <span className="font-medium text-white"> · gagal sync</span>}
        </p>

        {/* Foto HP: melebur dari abu gelap tipis di atas */}
        <div className="relative h-48 md:hidden">
          <Image src={heroImg} alt="" fill sizes="100vw" quality={72} placeholder="blur" className="object-cover object-[72%_22%]" />
          <div aria-hidden className="absolute inset-0" style={{ background: easedScrim("180deg", 0, 75, 0.72) }} />
        </div>
      </section>

      <div className="container-page pb-6">
        <Section title="Jurusan dengan kuota terbanyak"
          desc="Total kuota dari semua formasi yang menyebut jurusan itu secara langsung."
          link={{ href: "/jurusan", label: `Semua ${num(ds.prodi.length)} jurusan` }}
        >
          <ol className="grid grid-cols-1 gap-x-12 lg:grid-cols-2">
            {topProdi.map((p, i) => (
              <li key={p.slug} className="border-b border-line">
                <Link href={`/jurusan/${p.slug}`} className="group grid grid-cols-[28px_1fr_auto] items-center gap-x-3 py-3">
                  <span className="num text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-ink group-hover:text-[#B91C1C]">{titleCase(p.label)}</span>
                    <Bar value={p.totalKuota} max={topProdi[0].totalKuota} />
                  </span>
                  <span className="num text-sm font-semibold text-ink">{num(p.totalKuota)}</span>
                </Link>
              </li>
            ))}
          </ol>
          {s1Wild && (
            <Link href="/jurusan/semua-jurusan-s1" className="mt-4 inline-flex items-baseline gap-2 text-sm text-[#B91C1C] hover:underline">
              Ditambah <strong className="num font-semibold">{num(s1Wild.totalKuota)}</strong> kuota yang terbuka untuk semua jurusan S-1 →
            </Link>
          )}
        </Section>

        <Section
          title="Instansi"
          desc={
            upcomingInstansi.length
              ? `${num(ds.instansi.length)} dari ${TOTAL_INSTANSI_TARGET} instansi sudah merilis formasi. ${num(upcomingInstansi.length)} lainnya masih menunggu update SSCASN.`
              : "Sebaran kuota per instansi pembuka formasi."
          }
          link={{ href: "/instansi", label: `Semua ${TOTAL_INSTANSI_TARGET} instansi` }}
        >
          <div className="flex h-2.5 w-full gap-[2px] overflow-hidden rounded-full" aria-hidden>
            {ds.instansi.map((i, idx) => (
              <div
                key={i.slug}
                title={`${i.nama}: ${num(i.totalKuota)}`}
                className="h-full"
                style={{ width: `${(i.totalKuota / totalKuota) * 100}%`, background: SHADES[idx % SHADES.length] }}
              />
            ))}
          </div>
          <table className="mt-5 w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs text-muted">
                <th scope="col" className="pb-2 font-normal">Instansi</th>
                <th scope="col" className="hidden pb-2 text-right font-normal sm:table-cell">Porsi</th>
                <th scope="col" className="hidden pb-2 text-right font-normal sm:table-cell">Formasi</th>
                <th scope="col" className="pb-2 text-right font-normal">Kuota</th>
              </tr>
            </thead>
            <tbody>
              {ds.instansi.map((i, idx) => (
                <tr key={i.slug} className="border-b border-line">
                  <td className="w-full max-w-0 py-2.5 pr-3">
                    <Link href={`/instansi/${i.slug}`} className="group flex min-w-0 items-center gap-3">
                      <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: SHADES[idx % SHADES.length] }} />
                      <InstansiLogo nama={i.nama} logo={i.logo} singkatan={i.singkatan} size={28} />
                      <span className="min-w-0 truncate font-medium text-ink group-hover:text-[#B91C1C]">{i.nama}</span>
                    </Link>
                  </td>
                  <td className="num hidden py-2.5 text-right text-muted sm:table-cell">{pct(i.totalKuota, totalKuota)}</td>
                  <td className="num hidden py-2.5 pl-6 text-right text-muted sm:table-cell">{num(i.totalFormasi)}</td>
                  <td className="num py-2.5 pl-6 text-right font-semibold text-ink">{num(i.totalKuota)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {upcomingInstansi.length > 0 && (
            <div className="mt-6">
              <p className="text-xs font-medium text-muted">
                Belum update di SSCASN ({num(upcomingInstansi.length)} instansi)
              </p>
              <ul className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {upcomingInstansi.map((u) => (
                  <li key={u.slug} className="flex items-center justify-between gap-2.5 rounded-lg border border-dashed border-line bg-surface/50 px-3 py-2">
                    <span className="flex min-w-0 items-center gap-2.5">
                      <InstansiLogo nama={u.nama} logo={u.logo} singkatan={u.singkatan} size={24} className="opacity-80" />
                      <span className="truncate text-xs font-medium text-ink" title={u.nama}>
                        {u.nama}
                      </span>
                    </span>
                    <span className="shrink-0 text-[11px] text-muted">Belum update</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Section>

        <Section title="Komposisi formasi" desc="Pembagian kuota per kategori formasi.">
          <div className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-2">
            {[
              { title: "Jenis pengadaan", rows: pengadaan, param: "pengadaan" },
              { title: "Jenis formasi", rows: jenisFormasi, param: "jenis" },
            ]
              .filter((g) => g.rows.length > 1)
              .map((g) => (
              <div key={g.title}>
                <h3 className="text-xs text-muted">{g.title}</h3>
                <ul className="mt-2">
                  {g.rows.map(([k, v]) => (
                    <li key={k} className="border-b border-line">
                      <Link href={`/cari?${g.param}=${encodeURIComponent(k)}`} className="group grid grid-cols-[1fr_auto_auto] items-center gap-x-4 py-3">
                        <span className="min-w-0">
                          <span className="block text-sm font-medium text-ink group-hover:text-[#B91C1C]">{labelJenis(k)}</span>
                          <Bar value={v.kuota} max={g.rows[0][1].kuota} />
                        </span>
                        <span className="num w-14 text-right text-xs text-muted">{pct(v.kuota, totalKuota)}</span>
                        <span className="num w-16 text-right text-sm font-semibold text-ink">{num(v.kuota)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Perubahan terbaru" desc="Dicatat setiap sinkronisasi per jam." link={{ href: "/terbaru", label: "Semua perubahan" }}>
          {changes.length ? (
            <ChangeList changes={changes.slice(0, 5)} />
          ) : (
            <p className="border-y border-line py-4 text-sm text-muted">
              Belum ada perubahan sejak sinkronisasi pertama. Formasi baru, kuota berubah, dan formasi dihapus akan tercatat di sini.
            </p>
          )}
        </Section>

        <Section title="Pertanyaan umum">
          <div className="divide-y divide-line border-y border-line">
            {faq.map((f) => (
              <details key={f.q} className="group py-3.5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded text-sm font-medium text-ink">
                  {f.q}
                  <span aria-hidden className="num text-muted group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </Section>
      </div>
    </>
  );
}
