import { OG_HOME } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ChevronRight,
  Play,
  Search,
  Target,
} from "lucide-react";
import { SearchBox } from "@/components/SearchBox";
import { InstansiLogo } from "@/components/InstansiLogo";
import { CountUp } from "@/components/CountUp";
import { HomeTestimonials } from "@/components/HomeTestimonials";
import horizonHeroImg from "@/public/hero/cpns-horizon-hero.webp";
import { getDataset, getMeta, dataVersion } from "@/lib/data";
import { jenjangLabel, num } from "@/lib/format";
import { TOTAL_INSTANSI_TARGET } from "@/lib/instansi-catalog";
import { titleCase } from "@/lib/normalize";
import { momen } from "@/lib/momen";
import { MomenBanner } from "@/components/MomenBanner";

export const revalidate = 3600;

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: {
    url: "/",
    images: [{ url: OG_HOME, width: 1200, height: 630, alt: "Portal CPNS 2026" }],
  },
};

const SHADES = ["#a6333c", "#0F172A", "#334155", "#475569", "#64748B", "#94A3B8", "#CBD5E1"];
const pct = (v: number, total: number) => `${((v / Math.max(1, total)) * 100).toFixed(1).replace(".", ",")}%`;

function buildFaq(releasedCount: number, totalTarget: number, totalRows: number) {
  return [
    {
      q: "Apakah simulasi CAT di Portal CPNS sudah mengikuti regulasi CPNS 2026?",
      a: "Ya. Format 110 soal SKD (30 TWK, 35 TIU, 45 TKP) dalam 100 menit (plus opsi 130 menit aksesibilitas netra), ambang batas Passing Grade per jalur, dan urutan tie-breaker ranking mengacu pada PermenPANRB No. 18/2026 & KepmenPANRB No. 674/2026.",
    },
    {
      q: "Apa keunggulan Portal CPNS dibanding platform tryout CPNS lainnya?",
      a: `Portal CPNS menggabungkan simulasi CAT SKD & SKB langsung dengan ${num(totalRows)} data formasi dan statistik pelamar dari publikasi SSCASN BKN. Kamu tidak hanya mendapat skor, tetapi juga estimasi Zona Aman Top 3× kuota SKB untuk instansi targetmu.`,
    },
    {
      q: "Apakah saya bisa mencoba gratis tanpa syarat share ke grup WhatsApp?",
      a: "Bisa. Setelah daftar akun gratis, kamu langsung mendapat Tryout SKD & SKB Diagnostik, Buku Salah, jadwal & edaran 23 instansi, serta pencarian formasi penuh tanpa syarat share.",
    },
    {
      q: "Kenapa prodi seperti S-1 Informatika dan S-1 Teknik Informatika dipisah?",
      a: "Di seleksi administrasi CASN, nama prodi pada ijazah harus sama persis dengan kualifikasi SSCASN. Kami memisahkan 1-to-1 setiap nama prodi agar pelamar tidak salah pilih dan terhindar dari gugur administrasi (TMS).",
    },
    {
      q: "Seberapa sering data formasi dan pelamar diperbarui?",
      a: `Data formasi disinkronkan otomatis setiap jam dari sumber publik SSCASN (${num(releasedCount)} dari ${num(totalTarget)} instansi target sudah tampil). Statistik pelamar diperbarui mengikuti publikasi data BKN.`,
    },
    {
      q: "Apakah Portal CPNS situs resmi BKN atau SSCASN?",
      a: "Bukan. Portal CPNS (portalcpns.com) adalah platform belajar dan katalog formasi independen, tidak berafiliasi dengan BKN atau instansi pemerintah. Pendaftaran CPNS hanya dilakukan melalui sscasn.bkn.go.id.",
    },
  ];
}

export default async function Home() {
  const meta = await getMeta();
  const ds = await getDataset(meta);
  const totalKuota = meta?.totalKuota ?? 0;
  const totalRows = meta?.rows ?? ds.list.length;
  const topProdi = [...ds.prodi].sort((a, b) => b.totalKuota - a.totalKuota).slice(0, 6);
  const topInstansi = ds.instansi.slice(0, 5);
  const maxInstKuota = Math.max(1, topInstansi[0]?.totalKuota ?? 1);
  const maxProdiKuota = Math.max(1, topProdi[0]?.totalKuota ?? 1);

  const jenjangSet = new Set(ds.prodi.map((p) => p.jenjang));
  // Satu tujuan satu chip: jenjang yang sudah diwakili chip "Semua Jurusan" tidak diulang.
  const prodiPopuler = [...ds.prodi].filter((p) => p.jenjang === "S-1").sort((a, b) => b.totalKuota - a.totalKuota)[0];
  const semuaJurusan = new Set<string>(ds.wildcard.slice(0, 2).map((w) => w.jenjang));
  const chips = [
    ...ds.wildcard.slice(0, 2).map((w) => ({
      href: `/cari?jenjang=${encodeURIComponent(w.jenjang)}`,
      label: `Semua Jurusan ${jenjangLabel(w.jenjang)}`,
    })),
    ...(["S-1", "D-III", "SLTA"] as const)
      .filter((j) => jenjangSet.has(j) && !semuaJurusan.has(j))
      .map((j) => ({ href: `/cari?jenjang=${j}`, label: jenjangLabel(j) })),
    ...(prodiPopuler ? [{ href: `/cari?q=${encodeURIComponent(prodiPopuler.label)}`, label: titleCase(prodiPopuler.label) }] : []),
  ].slice(0, 5);

  // Beranda dibangun ulang tiap jam, jadi pergantian fase paling lambat terlihat satu jam kemudian
  const moment = momen();
  const faq = buildFaq(ds.instansi.length, TOTAL_INSTANSI_TARGET, totalRows);

  return (
    <div className="bg-white">
      {/* 1. FRAMED CINEMATIC HERO — KONTEN PERSIS CENTER TENGAH, SUBJEK UTUH DI KIRI-KANAN BAWAH */}
      <div className="container-page pt-2">
        {moment && (
          <div className="mb-2">
            <MomenBanner momen={moment} />
          </div>
        )}
        <section className="relative z-20 flex min-h-[420px] flex-col items-center justify-center rounded-[24px] bg-[#0B2A5B] shadow-[0_24px_60px_-30px_rgba(15,23,42,0.32)] sm:min-h-[510px] sm:rounded-[28px] lg:min-h-[550px]">
          {/* Wrapper latar ter-clip rounded-[28px] agar dropdown SearchBox tidak terpotong */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[24px] sm:rounded-[28px]">
            {/* Latar Mobile: fokus tengah (langit + gedung Jakarta) dengan blur lembut agar bersih tanpa potongan wajah di pinggir */}
            <Image
              src={horizonHeroImg}
              alt=""
              aria-hidden
              fill
              priority
              unoptimized
              sizes="100vw"
              className="scale-[1.35] select-none object-cover object-center blur-[2px] brightness-[0.88] contrast-[1.04] sm:hidden"
            />
            <div
              aria-hidden
              className="absolute inset-0 sm:hidden"
              style={{
                background:
                  "linear-gradient(180deg, rgba(15, 42, 86, 0.56) 0%, rgba(22, 54, 102, 0.44) 52%, rgba(15, 23, 42, 0.50) 100%)",
              }}
            />

            {/* Latar Desktop/Tablet: foto widescreen penuh */}
            <Image
              src={horizonHeroImg}
              alt="Peserta seleksi CPNS 2026 siap menghadapi ujian CAT"
              fill
              priority
              unoptimized
              sizes="(max-width: 1440px) 100vw, 1344px"
              className="hidden select-none object-cover object-bottom brightness-[0.94] contrast-[1.03] sm:block"
            />

            {/* Scrim lembut agar teks putih tajam tanpa menggelapkan wajah di bawah */}
            <div
              aria-hidden
              className="absolute inset-0 hidden sm:block"
              style={{
                background:
                  "linear-gradient(180deg, rgba(10, 48, 108, 0.44) 0%, rgba(12, 56, 122, 0.30) 50%, rgba(11, 15, 25, 0.14) 82%, rgba(11, 15, 25, 0.24) 100%)",
              }}
            />
          </div>

          {/* Layout Hero: Judul & Subjudul Presisi di Atas, CTA + Search Seimbang di Bawah-Tengah */}
          <div className="relative z-30 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center px-4 pb-6 pt-9 text-center sm:px-8 sm:pb-10 sm:pt-10 lg:pt-12">
            {/* Blok Atas: Judul & Subjudul */}
            <div>
              <h1 className="text-[24px] font-medium leading-[1.12] tracking-[-0.03em] text-white drop-shadow-[0_2px_14px_rgba(11,15,25,0.22)] sm:text-[36px] sm:leading-[1.1] lg:text-[40px]">
                Wujudkan Langkahmu Jadi ASN.
                <br />
                Semua di Satu Tempat.
              </h1>

              <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-white/92 sm:mt-2.5 sm:text-[15px]">
                Simulasi CAT, jadwal resmi, dan data BKN untuk persiapan CPNS 2026.
              </p>
            </div>

            {/* Blok Bawah-Tengah Seimbang: CTA + SearchBox + Coba Cepat */}
            <div className="mb-5 mt-auto flex w-full flex-col items-center pt-4 sm:mb-10 lg:mb-12">
              <div className="grid w-full max-w-md grid-cols-2 gap-2 sm:flex sm:w-auto sm:max-w-none sm:flex-wrap sm:items-center sm:justify-center sm:gap-2.5">
                <Link
                  href="/tryout"
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-maroon-600 px-1.5 text-xs font-semibold text-white shadow-[0_14px_30px_-10px_rgba(166,51,60,0.65)] transition-all hover:bg-maroon-700 sm:min-w-[184px] sm:gap-2 sm:px-5 sm:text-[13px]"
                >
                  <Play aria-hidden className="size-3.5 shrink-0 fill-current" />
                  <span>Tryout Gratis</span>
                </Link>
                <Link
                  href="/cari"
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-white/94 px-1.5 text-xs font-medium text-ink backdrop-blur-md transition-colors hover:bg-white sm:min-w-[184px] sm:px-5 sm:text-[13px]"
                >
                  <span>Cari Formasi</span> <ArrowRight aria-hidden className="size-3.5 shrink-0" />
                </Link>
              </div>

              {/* SearchBox ringkas mengikuti tepat di bawah CTA */}
              <div className="relative z-40 mt-4 w-full max-w-md rounded-2xl bg-white/95 p-1 shadow-[0_18px_40px_-18px_rgba(11,15,25,0.38)] ring-1 ring-white/70 backdrop-blur-md">
                <SearchBox size="md" version={dataVersion(meta)} />
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[12px] text-white/90 drop-shadow-[0_1px_6px_rgba(11,15,25,0.3)]">
                <span className="text-white/80">Coba cepat:</span>
                {chips.map((c, i) => (
                  <span key={c.href} className="inline-flex items-center">
                    {i > 0 && <span aria-hidden className="mx-1 text-white/40">/</span>}
                    <Link href={c.href} prefetch={false} className="font-medium text-white transition-colors hover:underline">
                      {c.label}
                    </Link>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* 2. FULL-WIDTH RUNNING LOGO 23 INSTANSI DI BAWAH HERO */}
      <section aria-label="23 Instansi Resmi SSCASN 2026" className="w-full pt-8 sm:pt-10">
        <p className="relative z-10 text-center font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
          {num(ds.instansi.length)} Instansi Resmi SSCASN 2026
        </p>

        <div
          className="group/marquee relative -mt-8 w-full overflow-x-hidden pb-3 pt-16"
          style={{
            maskImage: "linear-gradient(to right, transparent, #000 7%, #000 93%, transparent)",
            WebkitMaskImage: "linear-gradient(to right, transparent, #000 7%, #000 93%, transparent)",
          }}
        >
          <div className="marquee flex w-max group-hover/marquee:[animation-play-state:paused]">
            {[0, 1].map((half) => (
              <div
                key={half}
                aria-hidden={half === 1 || undefined}
                className="flex shrink-0 items-center gap-10 pr-10 sm:gap-14 sm:pr-14"
              >
                {ds.instansi.map((i) => (
                  <Link
                    key={`${i.slug}-${half}`}
                    href={`/instansi/${i.slug}`}
                    prefetch={false}
                    tabIndex={half === 1 ? -1 : undefined}
                    aria-label={`${i.nama} (${num(i.totalKuota)} kuota)`}
                    className="group relative inline-flex shrink-0 items-center justify-center transition-transform duration-200 hover:-translate-y-1 hover:scale-110"
                  >
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute -top-10 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-lg bg-white px-2.5 py-1 text-[11.5px] font-medium text-ink opacity-0 shadow-md ring-1 ring-slate-200/80 transition-all duration-150 group-hover:-top-11 group-hover:opacity-100"
                    >
                      {i.nama}
                    </span>
                    <InstansiLogo
                      nama={i.nama}
                      logo={i.logo}
                      singkatan={i.singkatan}
                      size={40}
                      className="opacity-65 grayscale transition-opacity duration-200 group-hover:opacity-100"
                    />
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="container-page space-y-16 pb-20 pt-10 sm:space-y-20 sm:pt-14 lg:space-y-24 lg:pb-24">

        {/* 3. EKOSISTEM BELAJAR — ASYMMETRIC BOLD GEOMETRIC BENTO (TANPA GARIS PEMBATAS ATAS) */}
        <section>
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[20px] font-semibold tracking-[-0.025em] text-ink sm:text-[22px]">
              Satu platform menuju CAT 2026
            </h2>
            <Link href="/tryout" className="inline-flex items-center gap-1 text-[13px] font-semibold text-maroon-600 hover:underline">
              Lihat semua tryout <ChevronRight aria-hidden className="size-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-[1.65fr_1fr_1fr]">
            {/* Kartu 1 (Lebar): Deep Navy — Simulasi Tryout CAT SKD & SKB */}
            <Link
              href="/tryout"
              className="group relative flex min-h-[250px] flex-col justify-end overflow-hidden rounded-[22px] bg-maroon-950 p-6 text-white shadow-[0_20px_44px_-28px_rgba(66,21,28,0.65)] transition-transform duration-200 hover:-translate-y-1 sm:min-h-[280px]"
            >
              {/* Aksen geometris kotak lembut di kanan */}
              <svg
                aria-hidden
                viewBox="0 0 360 320"
                className="pointer-events-none absolute right-0 top-0 h-full w-auto opacity-95 transition-transform duration-500 ease-out group-hover:scale-105"
              >
                <rect x="130" y="0" width="76" height="76" fill="#FFFFFF" fillOpacity="0.045" />
                <rect x="206" y="76" width="76" height="76" fill="#FFFFFF" fillOpacity="0.06" />
                <rect x="282" y="0" width="78" height="76" fill="#FFFFFF" fillOpacity="0.03" />
                <rect x="282" y="152" width="78" height="76" fill="#FFFFFF" fillOpacity="0.11" />
                <rect x="206" y="228" width="76" height="92" fill="#FFFFFF" fillOpacity="0.05" />
                <rect x="282" y="228" width="78" height="92" fill="#FFFFFF" fillOpacity="0.16" />
              </svg>

              <div className="relative z-10 max-w-md">
                <h3 className="text-[22px] font-semibold leading-[1.2] tracking-[-0.025em] text-white sm:text-[26px]">
                  Simulasi CAT SKD &amp; SKB sesuai standar BKN
                </h3>
                <p className="mt-2.5 text-[13.5px] leading-relaxed text-white/70">
                  110 soal 100 menit, tie-breaker resmi, hingga buku salah otomatis.
                </p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-white">
                  Mulai tryout gratis
                  <ArrowRight aria-hidden className="size-4 transition-transform duration-150 group-hover:translate-x-1" />
                </span>
              </div>
            </Link>

            {/* Kartu 2: Statistik Pelamar & Tren BKN */}
            <Link
              href="/statistik"
              className="group relative flex min-h-[250px] flex-col justify-end overflow-hidden rounded-[22px] bg-maroon-600 p-6 text-white shadow-[0_20px_44px_-28px_rgba(166,51,60,0.55)] transition-transform duration-200 hover:-translate-y-1 sm:min-h-[280px]"
            >
              {/* Aksen geometris lingkaran & segitiga di bagian atas */}
              <svg
                aria-hidden
                viewBox="0 0 280 150"
                className="pointer-events-none absolute inset-x-0 top-0 h-[135px] w-full transition-transform duration-500 ease-out group-hover:scale-105"
                preserveAspectRatio="xMidYMin slice"
              >
                <circle cx="14" cy="48" r="54" fill="none" stroke="#76232b" strokeWidth="14" />
                <circle cx="14" cy="48" r="24" fill="none" stroke="#76232b" strokeWidth="10" />
                <circle cx="136" cy="42" r="56" fill="#902a33" />
                <g stroke="#a6333c" strokeWidth="4">
                  <line x1="112" y1="-10" x2="112" y2="98" />
                  <line x1="124" y1="-10" x2="124" y2="98" />
                  <line x1="136" y1="-10" x2="136" y2="98" />
                  <line x1="148" y1="-10" x2="148" y2="98" />
                  <line x1="160" y1="-10" x2="160" y2="98" />
                </g>
                <polygon points="212,0 280,52 212,104" fill="#efcaca" fillOpacity="0.65" />
                <polygon points="280,52 280,124 224,88" fill="#76232b" />
              </svg>

              <div className="relative z-10">
                <h3 className="text-[20px] font-semibold leading-[1.22] tracking-[-0.025em] text-white sm:text-[22px]">
                  Statistik pelamar &amp; peta persaingan BKN
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-white/80">
                  Rasio ketat vs longgar dan kurva peringkat 23 instansi.
                </p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-white">
                  Cek statistik
                  <ArrowRight aria-hidden className="size-4 transition-transform duration-150 group-hover:translate-x-1" />
                </span>
              </div>
            </Link>

            {/* Kartu 3: Warm Amber — Jadwal & 23 Edaran Resmi */}
            <Link
              href="/informasi"
              className="group relative flex min-h-[250px] flex-col justify-end overflow-hidden rounded-[22px] bg-[#FBB03B] p-6 text-white shadow-[0_20px_44px_-28px_rgba(245,158,11,0.5)] transition-transform duration-200 hover:-translate-y-1 sm:min-h-[280px] md:col-span-2 lg:col-span-1"
            >
              {/* Aksen geometris bulat & diagonal hangat di bagian atas */}
              <svg
                aria-hidden
                viewBox="0 0 280 150"
                className="pointer-events-none absolute inset-x-0 top-0 h-[135px] w-full transition-transform duration-500 ease-out group-hover:scale-105"
                preserveAspectRatio="xMidYMin slice"
              >
                <circle cx="32" cy="8" r="44" fill="#EA580C" fillOpacity="0.82" />
                <polygon points="56,96 122,36 122,96" fill="#F97316" fillOpacity="0.72" />
                <polygon points="122,96 188,36 188,96" fill="#F97316" fillOpacity="0.72" />
                <circle cx="242" cy="72" r="38" fill="#F97316" fillOpacity="0.88" />
                <path d="M 204 72 A 38 38 0 0 0 280 72 Z" fill="#EA580C" fillOpacity="0.9" />
              </svg>

              <div className="relative z-10">
                <h3 className="text-[20px] font-semibold leading-[1.22] tracking-[-0.025em] text-white drop-shadow-[0_1px_8px_rgba(180,83,9,0.2)] sm:text-[22px]">
                  Jadwal 27 tahapan &amp; 23 edaran resmi
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-white/90">
                  Syarat khusus, batas usia, dan PDF pengumuman instansi.
                </p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-white">
                  Buka informasi
                  <ArrowRight aria-hidden className="size-4 transition-transform duration-150 group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          </div>
        </section>

        {/* 3B. ALUR 3 LANGKAH PERSIAPAN (01 -> 02 -> 03) — EDITORIAL HAIRLINE */}
        <section aria-label="Alur persiapan CPNS 2026">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
                Alur Persiapan
              </p>
              <h2 className="mt-1 text-[22px] font-medium tracking-[-0.025em] text-ink sm:text-[26px]">
                Tiga langkah ringkas sebelum daftar dan ujian
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-8">
            {[
              {
                step: "01",
                title: "Cek Formasi & Syarat",
                desc: "Cocokkan jurusan 1-to-1 sesuai ijazah dan cek rangkuman 23 surat edaran resmi.",
                href: "/cari",
                cta: "Cari formasi",
              },
              {
                step: "02",
                title: "Pantau Rasio BKN",
                desc: "Lihat perbandingan pelamar, kuota, dan kurva pergerakan peringkat tiap instansi.",
                href: "/statistik",
                cta: "Buka statistik",
              },
              {
                step: "03",
                title: "Latihan CAT & Evaluasi",
                desc: "Uji kesiapan lewat 2 Tryout SKD 110 soal gratis dan buku salah.",
                href: "/tryout",
                cta: "Mulai tryout",
              },
            ].map((s) => (
              <Link
                key={s.step}
                href={s.href}
                prefetch={false}
                className="group flex flex-col justify-between border-t border-slate-200/90 pt-5 transition-colors hover:border-maroon-600/60"
              >
                <div>
                  <span className="font-mono text-[13px] font-bold tracking-[0.06em] text-maroon-600">
                    {s.step}
                  </span>
                  <h3 className="mt-2.5 text-[17px] font-semibold tracking-[-0.02em] text-ink transition-colors group-hover:text-maroon-600">
                    {s.title}
                  </h3>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{s.desc}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-[12.5px] font-semibold text-ink">
                  {s.cta}
                  <ArrowRight aria-hidden className="size-3.5 transition-transform duration-150 group-hover:translate-x-1" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* 4. DATA FORMASI & KUOTA SSCASN 2026 (3 KPI + Bar Komposisi + Top 6 Jurusan & Instansi) */}
        <section className="rounded-[26px] bg-[#F5F5F7] p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/bkn-logo.svg"
                alt="Logo BKN"
                className="size-10 shrink-0 rounded-xl bg-white p-1 shadow-2xs"
              />
              <div>
                <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-ink">
                  Data Formasi &amp; Kuota SSCASN 2026
                </h2>
                <p className="text-[12.5px] text-muted">
                  Dipisah 1-to-1 sesuai ijazah resmi agar aman dari TMS · Sinkron otomatis tiap jam.
                </p>
              </div>
            </div>
            <Link
              href="/cari"
              className="inline-flex h-8 items-center gap-1 rounded-xl bg-white px-3.5 text-[12px] font-semibold text-ink transition-colors hover:bg-[#EDEDF0]"
            >
              Cari Formasi <ArrowRight aria-hidden className="size-3.5" />
            </Link>
          </div>

          {/* 3 KPI Visual Cards */}
          <div className="mb-4 grid grid-cols-1 gap-3.5 md:grid-cols-3">
            <Link href="/cari?sort=kuota" className="group rounded-2xl bg-white p-5 transition-colors hover:bg-[#FAFAFB]">
              <p className="text-[12px] font-medium text-muted">Total kuota terbuka</p>
              <CountUp
                value={totalKuota}
                className="mt-1.5 block text-[28px] font-semibold leading-none tracking-[-0.04em] text-maroon-600 tabular-nums"
              />
              <p className="mt-2 text-[12px] text-muted">
                Tersebar di <strong className="font-semibold text-ink tabular-nums">{num(totalRows)}</strong> formasi aktif
              </p>
            </Link>

            <Link href="/cari" className="group rounded-2xl bg-white p-5 transition-colors hover:bg-[#FAFAFB]">
              <p className="text-[12px] font-medium text-muted">Jurusan kanonik 1-to-1</p>
              <CountUp
                value={ds.prodi.length}
                className="mt-1.5 block text-[28px] font-semibold leading-none tracking-[-0.04em] text-ink tabular-nums"
              />
              <p className="mt-2 text-[12px] text-muted">Persis sesuai teks kualifikasi SSCASN</p>
            </Link>

            <Link href="/instansi" className="group rounded-2xl bg-white p-5 transition-colors hover:bg-[#FAFAFB]">
              <div className="flex items-baseline justify-between">
                <p className="text-[12px] font-medium text-muted">Instansi sudah merilis</p>
                <span className="text-[11.5px] font-semibold text-ink tabular-nums">
                  {num(ds.instansi.length)}/{TOTAL_INSTANSI_TARGET}
                </span>
              </div>
              <div aria-hidden className="mt-3 flex gap-[3px]">
                {Array.from({ length: TOTAL_INSTANSI_TARGET }, (_, k) => (
                  <span
                    key={k}
                    className={`h-5 flex-1 rounded-full ${k < ds.instansi.length ? "bg-ink" : "bg-[#E5E7EB]"}`}
                  />
                ))}
              </div>
              <p className="mt-2.5 text-[12px] text-muted">Update otomatis dari API SSCASN BKN</p>
            </Link>
          </div>

          {/* Bar Komposisi Kuota Instansi */}
          <div className="mb-4 rounded-2xl bg-white px-5 py-4">
            <div className="flex items-baseline justify-between text-[12px] text-muted">
              <span className="font-medium text-ink">Komposisi kuota antar instansi</span>
              <span className="tabular-nums">
                <strong className="font-semibold text-ink">{num(totalKuota)}</strong> total kuota
              </span>
            </div>
            <div className="mt-2.5 flex h-2.5 w-full gap-[3px]" aria-hidden>
              {ds.instansi.map((i, idx) => (
                <div
                  key={i.slug}
                  title={`${i.nama}: ${num(i.totalKuota)} (${pct(i.totalKuota, totalKuota)})`}
                  className="h-full rounded-full"
                  style={{
                    width: `${(i.totalKuota / Math.max(1, totalKuota)) * 100}%`,
                    background: SHADES[idx % SHADES.length],
                  }}
                />
              ))}
            </div>
          </div>

          {/* Grid Top 6 Jurusan & Top 6 Instansi */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="flex flex-col justify-between rounded-2xl bg-white p-5">
              <div>
                <div className="flex items-center justify-between pb-3">
                  <h3 className="flex items-center gap-2 text-[14.5px] font-semibold text-ink">
                    <Search aria-hidden className="size-4 text-muted" /> Jurusan Kuota Terbanyak
                  </h3>
                  <Link href="/cari" className="text-[12px] font-semibold text-maroon-600 hover:underline">
                    Semua {num(ds.prodi.length)} →
                  </Link>
                </div>
                <ol className="divide-y divide-[#F0F0F3]">
                  {topProdi.map((p, i) => (
                    <li key={p.slug}>
                      <Link
                        href={`/cari?jurusan=${p.slug}`}
                        prefetch={false}
                        className="group grid grid-cols-[24px_1fr_auto] items-center gap-x-3 py-2.5 transition-colors hover:text-maroon-600"
                      >
                        <span className={`font-mono text-[12px] font-bold tabular-nums ${i < 3 ? "text-maroon-600" : "text-muted"}`}>
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[13.5px] font-medium text-ink group-hover:text-maroon-600">
                            {titleCase(p.label)}
                          </span>
                          <span aria-hidden className="mt-1.5 block h-1 w-full overflow-hidden rounded-full bg-[#F0F0F3]">
                            <span
                              className={`block h-full rounded-full ${i < 3 ? "bg-maroon-600" : "bg-slate-600"}`}
                              style={{ width: `${Math.max(4, (p.totalKuota / maxProdiKuota) * 100)}%` }}
                            />
                          </span>
                        </span>
                        <span className="text-[13.5px] font-semibold text-ink tabular-nums">{num(p.totalKuota)}</span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl bg-white p-5">
              <div>
                <div className="flex items-center justify-between pb-3">
                  <h3 className="flex items-center gap-2 text-[14.5px] font-semibold text-ink">
                    <Target aria-hidden className="size-4 text-muted" /> Instansi Kuota Terbanyak
                  </h3>
                  <Link href="/instansi" className="text-[12px] font-semibold text-maroon-600 hover:underline">
                    Semua {num(ds.instansi.length)} →
                  </Link>
                </div>
                <ol className="divide-y divide-[#F0F0F3]">
                  {topInstansi.map((inst, i) => (
                    <li key={inst.slug}>
                      <Link
                        href={`/instansi/${inst.slug}`}
                        prefetch={false}
                        className="group grid grid-cols-[36px_1fr_auto] items-center gap-x-3 py-2.5"
                      >
                        <span className="inline-flex size-9 items-center justify-center rounded-xl bg-[#F5F5F7]">
                          <InstansiLogo nama={inst.nama} logo={inst.logo} singkatan={inst.singkatan} size={24} />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[13.5px] font-medium text-ink group-hover:text-maroon-600">
                            {inst.nama}
                          </span>
                          <span aria-hidden className="mt-1.5 block h-1 w-full overflow-hidden rounded-full bg-[#F0F0F3]">
                            <span
                              className={`block h-full rounded-full ${i < 3 ? "bg-maroon-600" : "bg-ink"}`}
                              style={{ width: `${Math.max(4, (inst.totalKuota / maxInstKuota) * 100)}%` }}
                            />
                          </span>
                        </span>
                        <span className="text-right">
                          <span className="block text-[13.5px] font-semibold leading-tight text-ink tabular-nums">
                            {num(inst.totalKuota)}
                          </span>
                          <span className="text-[11px] text-muted tabular-nums">
                            {pct(inst.totalKuota, totalKuota)} · {num(inst.totalFormasi)} formasi
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </section>

        {/* 5. TESTIMONI PENGGUNA (Carousel 6 Kartu Editorial — 3 Foto + 3 Mesh) */}
        <HomeTestimonials />

        {/* 6. PERTANYAAN UMUM (Desain bersih sebelumnya — kartu tunggal terpusat) */}
        <section>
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
        </section>

        {/* 7. FINAL CLOSING CTA BANNER — LIGHT ARCHITECTURAL SPLIT */}
        <section
          aria-label="Mulai persiapan CPNS 2026"
          className="grid grid-cols-1 overflow-hidden rounded-[26px] border border-maroon-100 bg-gradient-to-br from-[#F6FAFF] via-maroon-50 to-[#E5EFFB] text-ink shadow-[0_20px_50px_-34px_rgba(166,51,60,0.22)] md:grid-cols-[0.36fr_0.64fr]"
        >
          {/* Kiri: Blok Geometris Arsitektural */}
          <div className="relative hidden min-h-[260px] overflow-hidden bg-maroon-700 md:block">
            <svg
              aria-hidden
              viewBox="0 0 360 320"
              preserveAspectRatio="xMidYMid slice"
              className="h-full w-full"
            >
              {/* Latar marun */}
              <rect width="360" height="320" fill="#bb5057" />
              {/* Kolom kanan gelap */}
              <rect x="240" y="0" width="120" height="210" fill="#42151c" />
              <rect x="240" y="210" width="120" height="55" fill="#efcaca" fillOpacity="0.45" />
              <rect x="240" y="265" width="120" height="55" fill="#76232b" />
              {/* Tangga blok tengah */}
              <rect x="120" y="105" width="60" height="105" fill="#42151c" />
              <rect x="180" y="210" width="60" height="55" fill="#42151c" />
              <rect x="120" y="265" width="60" height="55" fill="#efcaca" fillOpacity="0.55" />
              <rect x="180" y="265" width="60" height="55" fill="#42151c" />
              {/* Blok kiri bawah */}
              <rect x="36" y="210" width="84" height="55" fill="#42151c" />
              <rect x="0" y="265" width="120" height="55" fill="#42151c" />
              {/* Aksen kotak halus */}
              <rect x="120" y="210" width="60" height="55" fill="#efcaca" fillOpacity="0.5" />
              <rect x="0" y="0" width="120" height="105" fill="#cf7479" fillOpacity="0.35" />
            </svg>
          </div>

          {/* Kanan: Copy Editorial Terang & Tombol Profesional */}
          <div className="flex flex-col justify-center px-5 py-8 sm:px-8 sm:py-10 lg:px-10">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              Portal CPNS 2026
            </p>
            <h2 className="mt-2.5 text-[22px] font-bold leading-[1.15] tracking-[-0.03em] text-ink sm:text-[30px]">
              Siap hadapi CPNS 2026 lebih tenang?
            </h2>
            <p className="mt-3 max-w-lg text-[14px] leading-relaxed text-slate-600">
              Cek formasi sesuai ijazah, pantau rasio BKN, dan coba 2 Tryout SKD 110 soal gratis.{" "}
              <strong className="font-semibold text-ink">Tanpa syarat share, langsung mulai.</strong>
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <Link
                href="/tryout"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-maroon-600 px-6 text-[13.5px] font-semibold text-white shadow-[0_12px_26px_-12px_rgba(166,51,60,0.65)] transition-colors hover:bg-maroon-700"
              >
                <Play aria-hidden className="size-3.5 fill-current" />
                Mulai Tryout Gratis
              </Link>
              <Link
                href="/cari"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-line bg-white px-5 text-[13.5px] font-semibold text-ink shadow-2xs transition-colors hover:bg-slate-50"
              >
                Cek Formasi Jurusanmu
                <ArrowRight aria-hidden className="size-4 text-slate-500" />
              </Link>
            </div>

            <p className="mt-5 text-[11.5px] text-slate-500">
              Akses gratis untuk seluruh pelamar CPNS 2026 · Data tersinkronisasi dari SSCASN BKN.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
