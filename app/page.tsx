import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, CheckCircle2, ChevronDown, ChevronRight, SlidersHorizontal } from "lucide-react";
import { SearchBox } from "@/components/SearchBox";
import { InstansiLogo } from "@/components/InstansiLogo";
import { Reveal } from "@/components/Reveal";
import { CountUp } from "@/components/CountUp";
import { JsonLd } from "@/components/ui";
import portraitImg from "@/public/hero/portrait-cutout.webp";
import { getDataset, getMeta, dataVersion } from "@/lib/data";
import { jenjangLabel, num } from "@/lib/format";
import { getUpcomingInstansi, TOTAL_INSTANSI_TARGET } from "@/lib/instansi-catalog";
import { wildcardSlug } from "@/lib/wildcard";
import { titleCase } from "@/lib/normalize";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

const SHADES = ["#DC2626", "#0F172A", "#1E293B", "#334155", "#475569", "#64748B", "#94A3B8", "#B6C0CE", "#CBD5E1"];

const pct = (v: number, total: number) => `${((v / Math.max(1, total)) * 100).toFixed(1).replace(".", ",")}%`;

function buildFaq(releasedCount: number, totalTarget: number) {
  return [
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
    releasedCount < totalTarget
      ? {
          q: `Kenapa baru ${num(releasedCount)} dari ${num(totalTarget)} instansi yang tampil kuotanya?`,
          a: "Instansi merilis formasi secara bertahap di API SSCASN BKN. Begitu BKN mempublikasikan instansi baru, datanya otomatis muncul maksimal 1 jam kemudian.",
        }
      : {
          q: `Apakah semua ${num(totalTarget)} instansi CASN 2026 sudah tampil?`,
          a: "Ya, seluruh instansi yang merilis formasi di API SSCASN BKN sudah tampil dan terus diperbarui otomatis setiap jam jika ada perubahan kuota atau formasi baru.",
        },
  ];
}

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
  const faq = buildFaq(ds.instansi.length, TOTAL_INSTANSI_TARGET);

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

        {/* Framed Visual Stage: mesh pastel + potret dalam arch + kartu UI mengambang di sekitar potret */}
        <div className="relative mx-auto mt-10 max-w-5xl">
          <div className="relative overflow-hidden rounded-[24px] border border-line/80 shadow-[0_30px_70px_-34px_rgba(15,23,42,0.28)] sm:rounded-[32px]">
            {/* Latar mesh gradient */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(60% 70% at 8% 30%, rgba(217, 249, 157, 0.95) 0%, transparent 60%), radial-gradient(55% 65% at 95% 20%, rgba(167, 243, 208, 0.85) 0%, transparent 60%), radial-gradient(60% 60% at 90% 100%, rgba(196, 181, 253, 0.75) 0%, transparent 60%), radial-gradient(50% 60% at 50% 0%, rgba(224, 242, 254, 1) 0%, transparent 70%), linear-gradient(135deg, #f7fee7 0%, #f0f9ff 50%, #eef2ff 100%)",
              }}
            />
            {/* Garis orbit halus di belakang potret */}
            <svg aria-hidden viewBox="0 0 1000 460" preserveAspectRatio="xMidYMax slice" className="pointer-events-none absolute inset-0 h-full w-full">
              <circle cx="500" cy="470" r="250" fill="none" stroke="#ffffff" strokeOpacity="0.9" strokeWidth="1.5" />
              <circle cx="500" cy="470" r="330" fill="none" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="1.25" strokeDasharray="2 7" />
              <circle cx="500" cy="470" r="420" fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1" />
            </svg>

            {/* Arch + potret di tengah */}
            <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center">
              <div className="relative h-[320px] w-[280px] sm:h-[430px] sm:w-[380px]">
                <div className="absolute inset-x-0 bottom-0 top-8 rounded-t-full border-2 border-white bg-gradient-to-b from-white/90 via-white/60 to-white/30 shadow-[0_-20px_60px_-30px_rgba(15,23,42,0.25)] sm:top-12" />
                <Image
                  src={portraitImg}
                  alt=""
                  priority
                  className="absolute bottom-0 left-1/2 h-[320px] w-auto -translate-x-1/2 object-contain object-bottom drop-shadow-[0_20px_30px_rgba(15,23,42,0.22)] sm:h-[430px]"
                  style={{
                    maskImage: "linear-gradient(to bottom, #000 58%, transparent 80%)",
                    WebkitMaskImage: "linear-gradient(to bottom, #000 58%, transparent 80%)",
                  }}
                />
              </div>
            </div>

            {/* Lapisan putih bawah agar SearchBox duduk di permukaan bersih */}
            <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[26%] bg-gradient-to-t from-white/95 via-white/60 to-transparent" />

            {/* Meta atas: teks polos, tanpa pill */}
            <div className="relative z-10 flex items-center justify-between px-5 pt-5 text-[11px] font-medium text-ink/70 sm:px-7 sm:pt-6 sm:text-xs">
              <span className="inline-flex items-center gap-2 whitespace-nowrap">
                <span className="sm:hidden">CASN 2026</span>
                <span className="hidden sm:inline">Seleksi CASN Nasional 2026</span>
              </span>
              <span className="whitespace-nowrap">
                <span className="num font-semibold text-ink">{num(totalKuota)}</span> kuota ·{" "}
                <span className="num font-semibold text-ink">{num(ds.prodi.length)}</span> jurusan
              </span>
            </div>

            {/* Kartu kiri: menempel di bahu kiri potret */}
            <div className="float-slow pointer-events-none absolute left-[calc(50%-400px)] top-[150px] z-10 hidden w-[230px] rounded-2xl border border-white bg-white/90 p-3.5 shadow-[0_16px_36px_-16px_rgba(15,23,42,0.28)] backdrop-blur-md md:block">
              <div className="flex items-center gap-3">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white">
                  <CheckCircle2 className="size-5" />
                </span>
                <div className="min-w-0 text-left">
                  <div className="text-[13px] font-semibold leading-tight text-ink">Prodi 1-to-1 SSCASN</div>
                  <div className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-700">Anti-TMS</div>
                </div>
              </div>
              <div className="mt-3 border-t border-line/80 pt-2.5 text-[11px] text-muted">
                <span className="num font-semibold text-ink">{num(ds.prodi.length)}</span> jurusan dipisah persis sesuai ijazah
              </div>
            </div>

            {/* Kartu kanan: sejajar kepala potret */}
            <div className="float-slow-delayed pointer-events-none absolute right-[calc(50%-400px)] top-[78px] z-10 hidden w-[230px] rounded-2xl border border-white bg-white/90 p-3.5 shadow-[0_16px_36px_-16px_rgba(15,23,42,0.28)] backdrop-blur-md md:block">
              <div className="flex items-center gap-3">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-ink text-white">
                  <SlidersHorizontal className="size-[18px]" strokeWidth={2.25} />
                </span>
                <div className="min-w-0 text-left">
                  <div className="text-[13px] font-semibold leading-tight text-ink">Rekomendasi Adaptif</div>
                  <div className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#DC2626]">STR · TOEFL · IPK</div>
                </div>
              </div>
              <div className="mt-3 border-t border-line/80 pt-2.5 text-[11px] text-muted">
                <span className="num font-semibold text-ink">{num(totalKuota)}</span> kuota siap disaring
              </div>
            </div>

            {/* SearchBox + coba cepat */}
            <div className="relative z-20 flex flex-col items-center px-4 pb-7 pt-[250px] sm:px-8 sm:pb-8 sm:pt-[330px]">
              <div className="relative z-30 w-full max-w-2xl rounded-[22px] bg-white/70 p-1.5 shadow-[0_20px_44px_-20px_rgba(15,23,42,0.35)] ring-1 ring-white backdrop-blur-md">
                <SearchBox size="lg" version={dataVersion(meta)} />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-1 gap-y-2 text-xs">
                <span className="mr-1 font-medium text-muted">Coba cepat:</span>
                {chips.map((c, i) => (
                  <span key={c.href} className="inline-flex items-center">
                    {i > 0 && <span aria-hidden className="mx-1.5 text-line">/</span>}
                    <Link href={c.href} className="font-semibold text-ink underline-offset-4 transition-colors hover:text-[#DC2626] hover:underline">
                      {c.label}
                    </Link>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Marquee logo instansi: satu baris bergerak, tanpa teks, berhenti saat hover */}
        <div className="mx-auto mt-10 max-w-5xl">
          <p className="text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Instansi yang sudah merilis formasi</p>
          <div
            className="group/marquee relative mt-5 overflow-hidden"
            style={{
              maskImage: "linear-gradient(to right, transparent, #000 12%, #000 88%, transparent)",
              WebkitMaskImage: "linear-gradient(to right, transparent, #000 12%, #000 88%, transparent)",
            }}
          >
            <div className="marquee flex w-max group-hover/marquee:[animation-play-state:paused]">
              {[0, 1].map((half) => (
                <div key={half} aria-hidden={half === 1 || undefined} className="flex shrink-0 items-center">
                  {[...ds.instansi, ...ds.instansi].map((i, k) => (
                    <Link
                      key={`${i.slug}-${k}`}
                      href={`/instansi/${i.slug}`}
                      tabIndex={half === 1 || k >= ds.instansi.length ? -1 : undefined}
                      title={i.nama}
                      className="group mx-5 inline-flex size-14 shrink-0 items-center justify-center rounded-2xl transition-all duration-200 hover:-translate-y-0.5 hover:bg-surface sm:mx-7"
                    >
                      <InstansiLogo
                        nama={i.nama}
                        logo={i.logo}
                        singkatan={i.singkatan}
                        size={40}
                        className="opacity-70 grayscale transition-all duration-200 group-hover:scale-105 group-hover:opacity-100 group-hover:grayscale-0"
                      />
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. EDITORIAL STATEMENT + BENTO METRIK */}
      <section className="container-page mt-24 sm:mt-32">
        <Reveal>
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-[13px] font-semibold text-[#DC2626]">Presisi administrasi</p>
            <h2 className="mt-3 text-[28px] font-semibold leading-[1.12] tracking-[-0.035em] text-ink sm:text-[44px]">
              Hanya lowongan yang benar-benar menerima ijazahmu.{" "}
              <span className="text-[#94A3B8]">Tanpa risiko gugur karena beda ejaan prodi.</span>
            </h2>
          </div>
        </Reveal>

        <div className="mx-auto mt-12 grid max-w-5xl grid-cols-1 gap-3 sm:mt-14 sm:grid-cols-3 sm:gap-4">
          {/* Kartu utama: kuota */}
          <Reveal className="sm:col-span-2 sm:row-span-2">
            <Link
              href="/cari"
              className="group relative flex h-full min-h-[280px] flex-col justify-between overflow-hidden rounded-[28px] bg-[#0B0F19] p-7 text-white transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.01] sm:min-h-[380px] sm:p-9"
            >
              <div
                aria-hidden
                className="pointer-events-none absolute -right-24 -top-24 size-[420px] rounded-full opacity-70 blur-3xl transition-opacity duration-700 group-hover:opacity-100"
                style={{ background: "radial-gradient(circle, rgba(220,38,38,0.55) 0%, rgba(220,38,38,0) 65%)" }}
              />
              <div
                aria-hidden
                className="pointer-events-none absolute -bottom-32 -left-16 size-[360px] rounded-full opacity-50 blur-3xl"
                style={{ background: "radial-gradient(circle, rgba(99,102,241,0.35) 0%, rgba(99,102,241,0) 65%)" }}
              />
              <div className="relative flex items-start justify-between">
                <span className="text-sm font-medium text-white/60">Total kuota terbuka</span>
                <span className="inline-flex size-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition-all duration-300 group-hover:bg-white group-hover:text-ink">
                  <ArrowUpRight className="size-5" />
                </span>
              </div>
              <div className="relative">
                <CountUp
                  value={totalKuota}
                  className="block text-[64px] font-semibold leading-none tracking-[-0.05em] tabular-nums sm:text-[112px]"
                />
                <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-white/60">
                  Tersebar di <span className="font-semibold text-white">{num(totalRows)} formasi aktif</span> dari{" "}
                  {num(ds.instansi.length)} instansi. Langsung cari dari nama jurusan di ijazahmu.
                </p>
              </div>
            </Link>
          </Reveal>

          {/* Kartu jurusan 1-to-1 */}
          <Reveal delay={90}>
            <Link
              href="/jurusan"
              className="group flex h-full flex-col justify-between rounded-[28px] bg-[#F5F5F7] p-7 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.02] hover:bg-[#EFEFF2]"
            >
              <span className="text-sm font-medium text-muted">Jurusan dipisah 1-to-1</span>
              <div className="mt-6">
                <CountUp value={ds.prodi.length} className="block text-[52px] font-semibold leading-none tracking-[-0.045em] text-ink tabular-nums" />
                <div className="mt-4 space-y-1 font-mono text-[11px] text-muted">
                  <div className="flex items-center gap-2">
                    <span className="size-1.5 rounded-full bg-emerald-500" /> S-1 Informatika
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="size-1.5 rounded-full bg-[#DC2626]" /> S-1 Teknik Informatika
                  </div>
                </div>
                <p className="mt-3 text-[13px] text-muted">Persis sesuai teks resmi SSCASN.</p>
              </div>
            </Link>
          </Reveal>

          {/* Kartu instansi + segmen progres */}
          <Reveal delay={180}>
            <Link
              href="/instansi"
              className="group flex h-full flex-col justify-between rounded-[28px] bg-[#F5F5F7] p-7 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.02] hover:bg-[#EFEFF2]"
            >
              <span className="text-sm font-medium text-muted">Instansi sudah merilis</span>
              <div className="mt-6">
                <div className="flex items-baseline gap-1 text-ink">
                  <CountUp value={ds.instansi.length} className="text-[52px] font-semibold leading-none tracking-[-0.045em] tabular-nums" />
                  <span className="text-2xl font-semibold tracking-[-0.03em] text-[#94A3B8]">/{TOTAL_INSTANSI_TARGET}</span>
                </div>
                <div aria-hidden className="mt-4 flex gap-[3px]">
                  {Array.from({ length: TOTAL_INSTANSI_TARGET }, (_, k) => (
                    <span
                      key={k}
                      className={`h-5 flex-1 origin-bottom scale-y-0 rounded-full transition-transform duration-500 group-data-[shown=true]/reveal:scale-y-100 ${k < ds.instansi.length ? "bg-ink" : "bg-[#D9D9DE]"}`}
                      style={{ transitionDelay: `${300 + k * 25}ms` }}
                    />
                  ))}
                </div>
                <p className="mt-3 text-[13px] text-muted">Sinkron otomatis tiap jam dari BKN.</p>
              </div>
            </Link>
          </Reveal>
        </div>
      </section>

      {/* 3. JURUSAN TERBANYAK */}
      <section className="container-page mt-24 sm:mt-32">
        <Reveal>
          <div className="mx-auto max-w-5xl">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[13px] font-semibold text-[#DC2626]">Peringkat kuota</p>
                <h2 className="mt-2 text-[28px] font-semibold tracking-[-0.035em] text-ink sm:text-[36px]">Jurusan paling banyak dicari instansi.</h2>
              </div>
              <Link href="/jurusan" className="group inline-flex items-center gap-1 text-[15px] font-medium text-[#DC2626]">
                Semua {num(ds.prodi.length)} jurusan
                <ChevronRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
              </Link>
            </div>

            <div className="mt-8 rounded-[28px] bg-[#F5F5F7] p-2 sm:p-3">
              <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3">
                {topProdi.map((p, i) => (
                  <li key={p.slug}>
                    <Link
                      href={`/jurusan/${p.slug}`}
                      className="group grid grid-cols-[32px_1fr_auto] items-center gap-x-3 rounded-[20px] bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-16px_rgba(15,23,42,0.25)]"
                    >
                      <span
                        className={`inline-flex size-8 items-center justify-center rounded-full text-[12px] font-semibold tabular-nums ${i < 3 ? "bg-[#DC2626] text-white" : "bg-[#F5F5F7] text-muted"}`}
                      >
                        {i + 1}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[14px] font-medium text-ink">{titleCase(p.label)}</span>
                        <span aria-hidden className="mt-2 block h-1 w-full overflow-hidden rounded-full bg-[#F0F0F3]">
                          <span
                            className={`block h-full origin-left scale-x-0 rounded-full transition-transform duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[shown=true]/reveal:scale-x-100 ${i < 3 ? "bg-[#DC2626]" : "bg-ink"}`}
                            style={{ width: `${Math.max(3, (p.totalKuota / Math.max(1, topProdi[0]?.totalKuota ?? 1)) * 100)}%`, transitionDelay: `${200 + i * 60}ms` }}
                          />
                        </span>
                      </span>
                      <span className="text-[15px] font-semibold tracking-[-0.02em] text-ink tabular-nums">{num(p.totalKuota)}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </div>

            {s1Wild && (
              <Link href="/jurusan/semua-jurusan-s1" className="group mt-4 inline-flex items-center gap-1 text-[13px] text-muted transition-colors hover:text-ink">
                Plus <span className="font-semibold text-ink tabular-nums">{num(s1Wild.totalKuota)}</span> kuota terbuka untuk semua jurusan S-1
                <ChevronRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
              </Link>
            )}
          </div>
        </Reveal>
      </section>

      {/* 4. INSTANSI */}
      <section className="container-page mt-24 sm:mt-32">
        <Reveal>
          <div className="mx-auto max-w-5xl">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[13px] font-semibold text-[#DC2626]">Instansi CASN 2026</p>
                <h2 className="mt-2 text-[28px] font-semibold tracking-[-0.035em] text-ink sm:text-[36px]">
                  {num(ds.instansi.length)} dari {TOTAL_INSTANSI_TARGET} instansi sudah buka.
                </h2>
              </div>
              <Link href="/instansi" className="group inline-flex items-center gap-1 text-[15px] font-medium text-[#DC2626]">
                Direktori instansi
                <ChevronRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
              </Link>
            </div>

            <div className="mt-8 rounded-[28px] bg-[#F5F5F7] p-3 sm:p-8">
              {/* Bar komposisi kuota */}
              <div className="flex items-baseline justify-between px-2 pt-2 text-[13px] text-muted sm:px-0 sm:pt-0">
                <span>Komposisi kuota</span>
                <span>
                  <span className="font-semibold text-ink tabular-nums">{num(totalKuota)}</span> total
                </span>
              </div>
              <div className="mt-3 flex h-3 w-full gap-[3px] px-2 sm:px-0" aria-hidden>
                {ds.instansi.map((i, idx) => (
                  <div
                    key={i.slug}
                    title={`${i.nama}: ${num(i.totalKuota)}`}
                    className="h-full origin-left scale-x-0 rounded-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[shown=true]/reveal:scale-x-100"
                    style={{
                      width: `${(i.totalKuota / Math.max(1, totalKuota)) * 100}%`,
                      background: SHADES[idx % SHADES.length],
                      transitionDelay: `${200 + idx * 70}ms`,
                    }}
                  />
                ))}
              </div>

              {/* Daftar instansi */}
              <ul className="mt-6 overflow-hidden rounded-[20px] bg-white">
                {ds.instansi.map((i, idx) => (
                  <li key={i.slug} className="border-b border-[#F0F0F3] last:border-b-0">
                    <Link
                      href={`/instansi/${i.slug}`}
                      className="group grid grid-cols-[auto_1fr_auto] items-center gap-x-4 px-4 py-3.5 transition-colors duration-200 hover:bg-[#FAFAFB] sm:grid-cols-[auto_1fr_80px_80px_96px] sm:px-6"
                    >
                      <span className="relative">
                        <InstansiLogo nama={i.nama} logo={i.logo} singkatan={i.singkatan} size={36} className="transition-transform duration-300 group-hover:scale-105" />
                        <span aria-hidden className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full ring-2 ring-white" style={{ background: SHADES[idx % SHADES.length] }} />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[14px] font-medium text-ink">{i.nama}</span>
                        <span className="block text-[12px] text-muted sm:hidden">
                          {pct(i.totalKuota, totalKuota)} · {num(i.totalFormasi)} formasi
                        </span>
                      </span>
                      <span className="hidden text-right text-[13px] text-muted tabular-nums sm:block">{pct(i.totalKuota, totalKuota)}</span>
                      <span className="hidden text-right text-[13px] text-muted tabular-nums sm:block">{num(i.totalFormasi)} formasi</span>
                      <span className="inline-flex items-center justify-end gap-1 text-[15px] font-semibold tracking-[-0.02em] text-ink tabular-nums">
                        {num(i.totalKuota)}
                        <ChevronRight className="size-4 text-[#C7C7CC] transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-ink" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>

              {upcomingInstansi.length > 0 && (
                <details className="group/up mt-3 rounded-[20px] bg-white px-4 py-3.5 sm:px-6">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[14px] font-medium text-ink">
                    <span className="flex items-center gap-3">
                      <span className="flex -space-x-2">
                        {upcomingInstansi.slice(0, 4).map((u) => (
                          <span key={u.slug} className="rounded-full bg-white ring-2 ring-white">
                            <InstansiLogo nama={u.nama} logo={u.logo} singkatan={u.singkatan} size={24} className="opacity-60 grayscale" />
                          </span>
                        ))}
                      </span>
                      {num(upcomingInstansi.length)} instansi menunggu update BKN
                    </span>
                    <ChevronDown className="size-4 text-muted transition-transform duration-300 group-open/up:rotate-180" />
                  </summary>
                  <ul className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2.5 border-t border-[#F0F0F3] pt-4 sm:grid-cols-2 lg:grid-cols-3">
                    {upcomingInstansi.map((u) => (
                      <li key={u.slug} className="flex min-w-0 items-center gap-2.5">
                        <InstansiLogo nama={u.nama} logo={u.logo} singkatan={u.singkatan} size={22} className="opacity-60 grayscale" />
                        <span className="truncate text-[13px] text-muted" title={u.nama}>
                          {u.nama}
                        </span>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          </div>
        </Reveal>
      </section>

      {/* 5. FAQ BERSIH */}
      <section className="container-page mt-16 sm:mt-20">
        <Reveal>
          <div className="mx-auto max-w-3xl">
            <h2 className="text-center text-2xl font-semibold tracking-[-0.02em] text-ink">Pertanyaan umum</h2>
            <div className="mt-6 divide-y divide-line rounded-2xl border border-line/80 bg-white px-5 sm:px-7">
              {faq.map((f) => (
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
