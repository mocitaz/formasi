import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { SearchBox } from "@/components/SearchBox";
import { InstansiLogo } from "@/components/InstansiLogo";
import { Reveal } from "@/components/Reveal";
import { JsonLd } from "@/components/ui";
import portraitImg from "@/public/hero/portrait-cutout.webp";
import { getDataset, getMeta, dataVersion } from "@/lib/data";
import { jenjangLabel, num } from "@/lib/format";
import { getUpcomingInstansi, TOTAL_INSTANSI_TARGET } from "@/lib/instansi-catalog";
import { wildcardSlug } from "@/lib/wildcard";
import { titleCase } from "@/lib/normalize";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

const SHADES = ["#0F172A", "#1E293B", "#334155", "#475569", "#B91C1C", "#DC2626", "#64748B", "#94A3B8"];

const pct = (v: number, total: number) => `${((v / Math.max(1, total)) * 100).toFixed(1).replace(".", ",")}%`;

function Bar({ value, max }: { value: number; max: number }) {
  return (
    <span aria-hidden className="mt-2 block h-1.5 w-full overflow-hidden rounded-full bg-surface">
      <span className="block h-full rounded-full bg-ink transition-all duration-300 group-hover:bg-[#B91C1C]" style={{ width: `${Math.max(3, (value / Math.max(1, max)) * 100)}%` }} />
    </span>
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
    q: "Kenapa prodi seperti S-1 Informatika dan S-1 Teknik Informatika dipisah?",
    a: "Di seleksi administrasi CASN, nama prodi pada ijazah harus sama persis dengan kualifikasi SSCASN. Kami memisahkan 1-to-1 setiap nama prodi agar pelamar tidak salah pilih dan gugur (TMS).",
  },
  {
    q: "Kenapa baru 8 dari 24 instansi yang tampil kuotanya?",
    a: "Instansi merilis formasi secara bertahap di API SSCASN BKN. Begitu BKN mempublikasikan instansi baru, datanya otomatis muncul maksimal 1 jam kemudian.",
  },
];

export default async function Home() {
  const [ds, meta] = await Promise.all([getDataset(), getMeta()]);
  const totalKuota = meta?.totalKuota ?? 0;
  const totalRows = meta?.rows ?? ds.list.length;
  const topProdi = [...ds.prodi].sort((a, b) => b.totalKuota - a.totalKuota).slice(0, 10);
  const s1Wild = ds.wildcard.find((w) => w.jenjang === "S-1");
  const jenisSet = new Set(ds.list.map((f) => f.jenisFormasi));
  const jenjangSet = new Set(ds.prodi.map((p) => p.jenjang));
  const chips = [
    ...ds.wildcard.map((w) => ({ href: `/jurusan/${wildcardSlug(w.jenjang)}`, label: `Semua Jurusan ${jenjangLabel(w.jenjang)}` })),
    ...(["S-1", "D-IV", "D-III", "S-2"] as const).filter((j) => jenjangSet.has(j)).map((j) => ({ href: `/cari?jenjang=${j}`, label: j })),
    ...(jenisSet.has("PENYANDANG DISABILITAS") ? [{ href: "/cari?jenis=PENYANDANG+DISABILITAS", label: "Disabilitas" }] : []),
    ...(jenisSet.has("LULUSAN TERBAIK") ? [{ href: "/cari?jenis=LULUSAN+TERBAIK", label: "Cum Laude" }] : []),
  ].slice(0, 5);
  const upcomingInstansi = getUpcomingInstansi(ds.instansi);

  return (
    <div className="bg-white">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Formasi",
          url: SITE_URL,
          potentialAction: { "@type": "SearchAction", target: `${SITE_URL}/cari?q={search_term_string}`, "query-input": "required name=search_term_string" },
        }}
      />

      {/* 1. HERO EDITORIAL BERSIH + FRAMED VISUAL STAGE */}
      <section className="container-page pt-10 sm:pt-14">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-[36px] font-semibold leading-[1.06] tracking-[-0.04em] text-ink sm:text-[58px]">
            Cari formasi CASN
            <br />
            langsung dari jurusanmu.
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-muted sm:text-[17px]">
            Setiap jurusan dipisah persis sesuai ijazah SSCASN. Cek peluang, kisaran gaji, hingga rekomendasi adaptif tanpa perlu pilih instansi dulu.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/rekomendasi"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-6 text-sm font-medium text-white shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:bg-ink/90"
            >
              Coba Rekomendasi
            </Link>
            <Link
              href="/cari"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-white px-6 text-sm font-medium text-ink transition-all duration-150 hover:-translate-y-0.5 hover:border-ink/40"
            >
              Jelajahi {num(totalRows)} Formasi
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </div>
        </div>

        {/* Framed Visual Stage (luminous pastel mesh gradient + floating live UI cards, ala referensi) */}
        <div className="relative mx-auto mt-10 max-w-5xl">
          <div className="relative rounded-[24px] border border-line/80 shadow-[0_24px_60px_-28px_rgba(15,23,42,0.18)] sm:rounded-[30px]">
            <div className="relative min-h-[320px] sm:min-h-[390px]">
              {/* Latar mesh gradient pastel + kurva bukit abstrak SVG (tajam di semua layar, 0ms load) */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 overflow-hidden rounded-[24px] sm:rounded-[30px]"
                style={{
                  background:
                    "radial-gradient(circle at 12% 38%, rgba(236, 252, 114, 0.85) 0%, transparent 48%), radial-gradient(circle at 86% 24%, rgba(167, 243, 208, 0.8) 0%, transparent 46%), radial-gradient(circle at 76% 88%, rgba(196, 181, 253, 0.72) 0%, transparent 45%), radial-gradient(circle at 48% 15%, rgba(224, 242, 254, 0.95) 0%, transparent 60%), linear-gradient(135deg, #f7fee7 0%, #f0f9ff 50%, #eef2ff 100%)",
                }}
              >
                <svg viewBox="0 0 1200 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
                  <defs>
                    <linearGradient id="hill-left" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#d9f99d" stopOpacity="0.8" />
                      <stop offset="100%" stopColor="#bef264" stopOpacity="0.2" />
                    </linearGradient>
                    <linearGradient id="hill-center" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#0f172a" stopOpacity="0.16" />
                      <stop offset="55%" stopColor="#64748b" stopOpacity="0.08" />
                      <stop offset="100%" stopColor="#ffffff" stopOpacity="0.02" />
                    </linearGradient>
                    <linearGradient id="hill-right" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#c4b5fd" stopOpacity="0.6" />
                      <stop offset="100%" stopColor="#93c5fd" stopOpacity="0.25" />
                    </linearGradient>
                  </defs>
                  {/* Siluet awan lembut */}
                  <ellipse cx="260" cy="175" rx="90" ry="34" fill="#ffffff" fillOpacity="0.45" />
                  <ellipse cx="940" cy="135" rx="115" ry="38" fill="#ffffff" fillOpacity="0.5" />
                  {/* Kurva bukit abstrak */}
                  <path d="M-40 460 C 120 260, 420 260, 560 460 Z" fill="url(#hill-left)" />
                  <path d="M360 460 C 520 220, 740 230, 880 460 Z" fill="url(#hill-center)" />
                  <path d="M680 460 C 830 290, 1080 280, 1240 460 Z" fill="url(#hill-right)" />
                </svg>
                {/* Potret monokrom dark editorial menyatu di tengah belakang SearchBox */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center">
                  <Image
                    src={portraitImg}
                    alt=""
                    priority
                    className="h-[290px] w-auto object-contain object-bottom opacity-95 drop-shadow-[0_18px_28px_rgba(15,23,42,0.28)] sm:h-[360px]"
                  />
                </div>
              </div>

              {/* Kartu UI mengambang kiri atas (desktop) */}
              <div className="float-slow pointer-events-none absolute left-6 top-6 z-10 hidden items-center gap-2.5 rounded-2xl border border-white/80 bg-white/85 px-3.5 py-2.5 shadow-[0_10px_30px_-12px_rgba(15,23,42,0.16)] backdrop-blur-md lg:flex">
                <span className="inline-flex size-7 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <CheckCircle2 className="size-4" />
                </span>
                <div className="text-left">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <span>Prodi 1-to-1 SSCASN</span>
                    <span className="rounded-full bg-lime-200/90 px-1.5 py-0.5 text-[10px] font-semibold text-ink">Anti-TMS</span>
                  </div>
                  <div className="num text-[11px] text-muted">{num(ds.prodi.length)} jurusan dipisah persis</div>
                </div>
              </div>

              {/* Kartu UI mengambang kanan atas (desktop) */}
              <div className="float-slow-delayed pointer-events-none absolute right-6 top-7 z-10 hidden items-center gap-2.5 rounded-2xl border border-white/80 bg-white/85 px-3.5 py-2.5 shadow-[0_10px_30px_-12px_rgba(15,23,42,0.16)] backdrop-blur-md lg:flex">
                <div className="text-right">
                  <div className="flex items-center justify-end gap-1.5 text-xs font-semibold text-ink">
                    <span>Rekomendasi Adaptif</span>
                    <span className="rounded-full bg-ink px-1.5 py-0.5 text-[10px] font-medium text-white">STR · TOEFL</span>
                  </div>
                  <div className="num text-[11px] text-muted">{num(totalKuota)} kuota siap disaring</div>
                </div>
              </div>

              {/* Konten SearchBox di bagian bawah stage agar wajah potret terlihat penuh */}
              <div className="relative z-20 flex min-h-[340px] flex-col items-center justify-end px-4 pb-12 pt-44 sm:min-h-[420px] sm:px-8 sm:pb-14 sm:pt-56">
                <div className="w-full max-w-xl">
                  <SearchBox size="lg" version={dataVersion(meta)} />
                </div>

                <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
                  <span className="text-xs font-medium text-ink/75">Coba cepat:</span>
                  {chips.map((c) => (
                    <Link
                      key={c.href}
                      href={c.href}
                      className="rounded-full border border-white/85 bg-white/80 px-3 py-1 text-xs font-medium text-ink shadow-xs backdrop-blur-md transition-all hover:bg-white"
                    >
                      {c.label}
                    </Link>
                  ))}
                </div>
              </div>

              {/* Info sudut halus */}
              <div className="pointer-events-none absolute bottom-3.5 left-4 z-10 hidden items-center gap-2 rounded-full border border-white/70 bg-white/75 px-3 py-1 text-[11px] font-medium text-ink/80 backdrop-blur-md sm:inline-flex">
                <span>Seleksi CASN Nasional 2026</span>
              </div>
              <div className="pointer-events-none absolute bottom-3.5 right-4 z-10 inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/75 px-3 py-1 text-[11px] font-medium text-ink/80 backdrop-blur-md">
                <span className="num font-semibold text-ink">{num(totalKuota)}</span> kuota ·{" "}
                <span className="num font-semibold text-ink">{num(ds.prodi.length)}</span> jurusan
              </div>
            </div>
          </div>
        </div>

        {/* Strip Logo Instansi (seperti social proof bar di referensi) */}
        <div className="mx-auto mt-10 max-w-5xl">
          <p className="text-center text-xs font-medium uppercase tracking-wider text-muted">
            Instansi yang sudah merilis formasi ({num(ds.instansi.length)} dari {TOTAL_INSTANSI_TARGET})
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 sm:gap-x-8">
            {ds.instansi.map((i) => (
              <Link
                key={i.slug}
                href={`/instansi/${i.slug}`}
                className="group inline-flex items-center gap-2 rounded-full px-2.5 py-1.5 text-xs font-medium text-muted transition-all duration-150 hover:bg-surface hover:text-ink"
              >
                <InstansiLogo nama={i.nama} logo={i.logo} singkatan={i.singkatan} size={24} className="transition-transform duration-150 group-hover:scale-105" />
                <span>{i.singkatan}</span>
              </Link>
            ))}
            <Link
              href="/instansi"
              className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink/40"
            >
              +{num(upcomingInstansi.length)} belum update →
            </Link>
          </div>
        </div>
      </section>

      {/* 2. EDITORIAL STATEMENT + 3 BIG METRIC CARDS */}
      <section className="container-page mt-20 sm:mt-24">
        <Reveal>
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-block rounded-full border border-line bg-surface px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
              Presisi Administrasi
            </span>
            <h2 className="mt-5 text-2xl font-semibold leading-snug tracking-[-0.025em] text-ink sm:text-[36px] sm:leading-[1.18]">
              Formasi memastikan setiap pelamar{" "}
              <span className="text-muted">hanya melihat lowongan yang benar-benar menerima ijazahnya,</span> tanpa risiko gugur{" "}
              <span className="text-muted">karena beda ejaan prodi.</span>
            </h2>
          </div>
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            {
              no: "01",
              value: num(totalKuota),
              label: "Total kuota terbuka",
              sub: `Tersebar di ${num(totalRows)} formasi aktif`,
              href: "/cari",
            },
            {
              no: "02",
              value: num(ds.prodi.length),
              label: "Jurusan dipisah 1-to-1",
              sub: "Persis sesuai teks resmi SSCASN BKN",
              href: "/jurusan",
            },
            {
              no: "03",
              value: `${num(ds.instansi.length)}/${TOTAL_INSTANSI_TARGET}`,
              label: "Instansi sudah merilis",
              sub: "Otomatis sinkron setiap jam dari API BKN",
              href: "/instansi",
            },
          ].map((m, idx) => (
            <Reveal key={m.no} delay={idx * 90}>
              <Link
                href={m.href}
                className="group block h-full rounded-2xl border border-line/80 bg-surface/60 p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-ink/25 hover:bg-white hover:shadow-[0_12px_30px_-18px_rgba(15,23,42,0.2)]"
              >
                <div className="num text-xs text-muted">{m.no}</div>
                <div className="num mt-4 text-4xl font-semibold tracking-[-0.03em] text-ink transition-colors group-hover:text-[#B91C1C]">
                  {m.value}
                </div>
                <div className="mt-2 text-sm font-medium text-ink">{m.label}</div>
                <div className="mt-0.5 text-xs text-muted">{m.sub}</div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 3. JURUSAN TERBANYAK */}
      <section className="container-page mt-16 sm:mt-20">
        <Reveal>
          <div className="rounded-3xl border border-line/80 bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold tracking-[-0.02em] text-ink">Jurusan dengan kuota terbanyak</h2>
                <p className="mt-1 text-sm text-muted">Total kuota dari formasi yang menyebut jurusan tersebut secara langsung.</p>
              </div>
              <Link href="/jurusan" className="text-sm font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
                Semua {num(ds.prodi.length)} jurusan →
              </Link>
            </div>

            <ol className="mt-6 grid grid-cols-1 gap-x-10 sm:grid-cols-2">
              {topProdi.map((p, i) => (
                <li key={p.slug} className="border-b border-line/70 last:border-b-0 sm:[&:nth-last-child(-n+2)]:border-b-0">
                  <Link href={`/jurusan/${p.slug}`} className="group grid grid-cols-[24px_1fr_auto] items-center gap-x-3 py-3">
                    <span className="num text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-ink transition-colors group-hover:text-[#B91C1C]">{titleCase(p.label)}</span>
                      <Bar value={p.totalKuota} max={topProdi[0]?.totalKuota ?? 1} />
                    </span>
                    <span className="num text-sm font-semibold text-ink">{num(p.totalKuota)}</span>
                  </Link>
                </li>
              ))}
            </ol>

            {s1Wild && (
              <Link href="/jurusan/semua-jurusan-s1" className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 text-xs font-medium text-ink hover:bg-line/50">
                +<strong className="num">{num(s1Wild.totalKuota)}</strong> kuota terbuka untuk semua jurusan S-1 →
              </Link>
            )}
          </div>
        </Reveal>
      </section>

      {/* 4. INSTANSI AKTIF & BELUM UPDATE */}
      <section className="container-page mt-16 sm:mt-20">
        <Reveal>
          <div className="rounded-3xl border border-line/80 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold tracking-[-0.02em] text-ink">Daftar instansi CASN 2026</h2>
              <p className="mt-1 text-sm text-muted">
                <strong className="font-medium text-ink">{num(ds.instansi.length)} dari {TOTAL_INSTANSI_TARGET}</strong> instansi sudah merilis formasi.{" "}
                {upcomingInstansi.length > 0 && `${num(upcomingInstansi.length)} lainnya masih menunggu update BKN.`}
              </p>
            </div>
            <Link
              href="/instansi"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-4 text-xs font-medium text-ink transition-colors hover:border-ink/40"
            >
              Direktori {TOTAL_INSTANSI_TARGET} instansi →
            </Link>
          </div>

          <div className="mt-6 flex h-2.5 w-full gap-[2px] overflow-hidden rounded-full bg-surface" aria-hidden>
            {ds.instansi.map((i, idx) => (
              <div
                key={i.slug}
                title={`${i.nama}: ${num(i.totalKuota)}`}
                className="h-full"
                style={{ width: `${(i.totalKuota / Math.max(1, totalKuota)) * 100}%`, background: SHADES[idx % SHADES.length] }}
              />
            ))}
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-muted">
                  <th scope="col" className="pb-2.5 font-normal">Instansi</th>
                  <th scope="col" className="hidden pb-2.5 text-right font-normal sm:table-cell">Porsi</th>
                  <th scope="col" className="hidden pb-2.5 text-right font-normal sm:table-cell">Formasi</th>
                  <th scope="col" className="pb-2.5 text-right font-normal">Kuota</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {ds.instansi.map((i, idx) => (
                  <tr key={i.slug} className="group">
                    <td className="w-full max-w-0 py-3 pr-3">
                      <Link href={`/instansi/${i.slug}`} className="flex min-w-0 items-center gap-3">
                        <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: SHADES[idx % SHADES.length] }} />
                        <InstansiLogo nama={i.nama} logo={i.logo} singkatan={i.singkatan} size={28} />
                        <span className="min-w-0 truncate font-medium text-ink transition-colors group-hover:text-[#B91C1C]">{i.nama}</span>
                      </Link>
                    </td>
                    <td className="num hidden py-3 text-right text-muted sm:table-cell">{pct(i.totalKuota, totalKuota)}</td>
                    <td className="num hidden py-3 pl-6 text-right text-muted sm:table-cell">{num(i.totalFormasi)}</td>
                    <td className="num py-3 pl-6 text-right font-semibold text-ink">{num(i.totalKuota)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {upcomingInstansi.length > 0 && (
            <details className="mt-6 rounded-2xl border border-dashed border-line bg-surface/50 p-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium text-ink">
                <span>{num(upcomingInstansi.length)} instansi belum update di SSCASN</span>
                <span className="text-xs text-muted">Lihat daftar</span>
              </summary>
              <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {upcomingInstansi.map((u) => (
                  <li key={u.slug} className="flex items-center justify-between gap-2.5 rounded-xl border border-line/70 bg-white px-3 py-2">
                    <span className="flex min-w-0 items-center gap-2.5">
                      <InstansiLogo nama={u.nama} logo={u.logo} singkatan={u.singkatan} size={24} className="opacity-80" />
                      <span className="truncate text-xs font-medium text-ink" title={u.nama}>
                        {u.nama}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full bg-surface px-2 py-0.5 text-[10px] font-medium text-muted">Menunggu</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
          </div>
        </Reveal>
      </section>

      {/* 5. FAQ BERSIH */}
      <section className="container-page mt-16 sm:mt-20">
        <Reveal>
          <div className="mx-auto max-w-3xl">
            <h2 className="text-center text-2xl font-semibold tracking-[-0.02em] text-ink">Pertanyaan umum</h2>
            <div className="mt-6 divide-y divide-line rounded-2xl border border-line/80 bg-white px-5 sm:px-7">
              {FAQ.map((f) => (
                <details key={f.q} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-ink">
                    {f.q}
                    <span aria-hidden className="num text-base text-muted transition-transform duration-150 group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
