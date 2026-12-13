import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  ChevronRight,
  FileCheck2,
  Flame,
  Play,
  Search,
  Target,
} from "lucide-react";
import { SearchBox } from "@/components/SearchBox";
import { InstansiLogo } from "@/components/InstansiLogo";
import { CountUp } from "@/components/CountUp";
import { JsonLd } from "@/components/ui";
import trioImg from "@/public/hero/cpns-trio-cutout.webp";
import { getDataset, getMeta, dataVersion } from "@/lib/data";
import { jenjangLabel, num } from "@/lib/format";
import { TOTAL_INSTANSI_TARGET } from "@/lib/instansi-catalog";
import { wildcardSlug } from "@/lib/wildcard";
import { titleCase } from "@/lib/normalize";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export const metadata: Metadata = { alternates: { canonical: "/" } };

const SHADES = ["#DC2626", "#0F172A", "#334155", "#475569", "#64748B", "#94A3B8", "#CBD5E1"];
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
      a: "Bisa. Setelah daftar akun gratis, kamu langsung mendapat Tryout SKD & SKB Diagnostik, Latihan Harian, Buku Salah, jadwal & edaran 23 instansi, serta pencarian formasi penuh tanpa syarat share.",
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
  const [ds, meta] = await Promise.all([getDataset(), getMeta()]);
  const totalKuota = meta?.totalKuota ?? 0;
  const totalRows = meta?.rows ?? ds.list.length;
  const topProdi = [...ds.prodi].sort((a, b) => b.totalKuota - a.totalKuota).slice(0, 6);
  const topInstansi = ds.instansi.slice(0, 5);
  const maxInstKuota = Math.max(1, topInstansi[0]?.totalKuota ?? 1);
  const maxProdiKuota = Math.max(1, topProdi[0]?.totalKuota ?? 1);

  const jenjangSet = new Set(ds.prodi.map((p) => p.jenjang));
  const chips = [
    ...ds.wildcard.slice(0, 2).map((w) => ({
      href: `/jurusan/${wildcardSlug(w.jenjang)}`,
      label: `Semua Jurusan ${jenjangLabel(w.jenjang)}`,
    })),
    ...(["S-1", "D-III", "SLTA"] as const)
      .filter((j) => jenjangSet.has(j))
      .map((j) => ({ href: `/cari?jenjang=${j}`, label: j })),
  ].slice(0, 5);

  const faq = buildFaq(ds.instansi.length, TOTAL_INSTANSI_TARGET, totalRows);

  return (
    <div className="bg-white">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: SITE_NAME,
          alternateName: "portalcpns.com",
          url: SITE_URL,
          potentialAction: {
            "@type": "SearchAction",
            target: `${SITE_URL}/cari?q={search_term_string}`,
            "query-input": "required name=search_term_string",
          },
        }}
      />

      {/* 1. HERO FULL-BLEED MEMANJANG SELEBAR LAYAR ALA PORTAL CASN */}
      <section className="relative w-full overflow-hidden border-b border-line/70">
        {/* Latar mesh pastel full-width */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(55% 80% at 6% 24%, rgba(217, 249, 157, 0.85) 0%, transparent 62%), radial-gradient(48% 75% at 96% 14%, rgba(167, 243, 208, 0.85) 0%, transparent 60%), radial-gradient(50% 70% at 86% 105%, rgba(196, 181, 253, 0.7) 0%, transparent 60%), radial-gradient(48% 60% at 50% 0%, rgba(224, 242, 254, 0.96) 0%, transparent 70%), linear-gradient(135deg, #f7fee7 0%, #f0f9ff 50%, #eef2ff 100%)",
          }}
        />

        {/* Garis orbit halus di sisi kanan */}
        <svg
          aria-hidden
          viewBox="0 0 1440 480"
          preserveAspectRatio="xMaxYMax slice"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <circle cx="1060" cy="480" r="260" fill="none" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="1.5" />
          <circle cx="1060" cy="480" r="360" fill="none" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.25" strokeDasharray="2 7" />
          <circle cx="1060" cy="480" r="460" fill="none" stroke="#ffffff" strokeOpacity="0.38" strokeWidth="1" />
        </svg>

        <div className="container-page relative z-10 grid grid-cols-1 lg:grid-cols-[1.02fr_0.98fr] lg:items-center">
          {/* Kiri: Copy, CTA & SearchBox */}
          <div className="pb-8 pt-8 sm:pb-12 sm:pt-12 lg:pr-8">
            <h1 className="text-[28px] font-semibold leading-[1.12] tracking-[-0.035em] text-ink sm:text-[46px] sm:leading-[1.08] sm:tracking-[-0.04em]">
              Cari formasi &amp; tembus CAT 2026.
            </h1>

            <p className="mt-3 max-w-lg text-[14px] leading-relaxed text-ink/70 sm:mt-3.5 sm:text-[15px]">
              Simulasi Tryout SKD &amp; SKB mengacu format CAT 2026 yang terhubung langsung dengan{" "}
              <strong className="font-semibold text-ink">{num(totalRows)} formasi</strong> dan data pelamar publik.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Link
                href="/tryout"
                className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#DC2626] px-4.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#B91C1C] sm:w-auto"
              >
                <Play aria-hidden className="size-3.5 fill-current" />
                Mulai Tryout Gratis
              </Link>
              <Link
                href="/cari"
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-[13.5px] font-medium text-ink shadow-xs ring-1 ring-ink/10 transition-colors hover:bg-[#F5F5F7] sm:flex-none"
              >
                Jelajahi Formasi <ArrowRight aria-hidden className="size-3.5" />
              </Link>
              <Link
                href="/paket"
                className="inline-flex h-10 flex-1 items-center justify-center rounded-xl bg-white/75 px-3.5 text-[13px] font-medium text-ink ring-1 ring-white transition-colors hover:bg-white sm:flex-none"
              >
                Paket Belajar
              </Link>
            </div>

            {/* SearchBox langsung di dalam hero portal */}
            <div className="relative z-30 mt-5 max-w-xl rounded-[18px] bg-white/85 p-1.5 shadow-[0_14px_34px_-18px_rgba(15,23,42,0.26)] ring-1 ring-white backdrop-blur-md">
              <SearchBox size="lg" version={dataVersion(meta)} />
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[12px]">
              <span className="font-medium text-ink/60">Coba cepat:</span>
              {chips.map((c, i) => (
                <span key={c.href} className="inline-flex items-center">
                  {i > 0 && <span aria-hidden className="mx-1 text-ink/25">/</span>}
                  <Link href={c.href} className="font-semibold text-ink transition-colors hover:text-[#DC2626] hover:underline">
                    {c.label}
                  </Link>
                </span>
              ))}
            </div>
          </div>

          {/* Kanan: Trio Kandidat CPNS Indonesia — posisi rapi sejajar kanan, tone natural tidak overexposed */}
          <div className="relative flex items-end justify-center pt-2 lg:h-full lg:justify-end lg:self-end lg:pt-4">
            <Image
              src={trioImg}
              alt="Peserta ujian CAT CPNS 2026 siap menghadapi seleksi"
              priority
              draggable={false}
              className="pointer-events-none relative z-10 h-auto w-full max-w-[300px] select-none object-contain object-bottom brightness-[0.87] contrast-[1.12] saturate-[1.08] drop-shadow-[0_14px_24px_rgba(15,23,42,0.16)] sm:max-w-[460px] lg:max-w-[580px]"
            />
          </div>
        </div>
      </section>

      <div className="container-page space-y-10 pb-24 pt-10">

        {/* 2. MARQUEE LOGO INSTANSI (Pause & tooltip nama instansi saat hover) */}
        <section aria-label="Instansi pembuka formasi">
          <p className="text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            {num(ds.instansi.length)} Instansi sudah merilis formasi di SSCASN 2026
          </p>
          <div
            className="group/marquee relative mt-1 overflow-x-hidden pb-3 pt-14"
            style={{
              maskImage: "linear-gradient(to right, transparent, #000 10%, #000 90%, transparent)",
              WebkitMaskImage: "linear-gradient(to right, transparent, #000 10%, #000 90%, transparent)",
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
                      aria-label={`${i.nama} (${num(i.totalKuota)} kuota)`}
                      className="group relative mx-5 inline-flex size-12 shrink-0 items-center justify-center rounded-2xl transition-all duration-200 hover:-translate-y-0.5 hover:bg-surface sm:mx-6"
                    >
                      <span
                        role="tooltip"
                        className="pointer-events-none absolute -top-9 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1 text-[11px] font-medium text-white opacity-0 shadow-md transition-all duration-150 group-hover:-top-10 group-hover:opacity-100"
                      >
                        {i.nama} · <span className="text-white/75 tabular-nums">{num(i.totalKuota)}</span>
                      </span>
                      <InstansiLogo
                        nama={i.nama}
                        logo={i.logo}
                        singkatan={i.singkatan}
                        size={36}
                        className="opacity-70 grayscale transition-all duration-200 group-hover:scale-105 group-hover:opacity-100 group-hover:grayscale-0"
                      />
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. EKOSISTEM BELAJAR & DATA FORMASI (4 Kartu Ringkas dalam Tray #F5F5F7) */}
        <section className="rounded-[26px] bg-[#F5F5F7] p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-ink">
                Satu platform dari cari formasi sampai tembus CAT
              </h2>
              <p className="mt-0.5 text-[12.5px] text-muted">
                Terintegrasi penuh — pilih target instansi, pelajari kisi-kisi, latih kelemahan, lalu simulasi CAT.
              </p>
            </div>
            <Link href="/tryout" className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#DC2626] hover:underline">
              Lihat semua tryout <ChevronRight aria-hidden className="size-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                href: "/tryout",
                icon: FileCheck2,
                iconCls: "bg-red-50 text-[#DC2626]",
                title: "Tryout CAT SKD & SKB",
                desc: "110 soal 100 menit, mode fullscreen, tie-breaker BKN, dan sertifikat formal.",
                cta: "Mulai Tryout",
              },
              {
                href: "/informasi",
                icon: BookOpen,
                iconCls: "bg-[#F5F5F7] text-ink",
                title: "Jadwal & Edaran BKN",
                desc: "Timeline 27 tahapan resmi BKN dan rangkuman 23 PDF pengumuman instansi.",
                cta: "Buka Informasi",
              },
              {
                href: "/latihan",
                icon: Flame,
                iconCls: "bg-[#F5F5F7] text-[#475569]",
                title: "Mini-Drill & Buku Salah",
                desc: "Latihan 10 soal harian dengan pembahasan instan & kumpulkan soal sulit.",
                cta: "Latihan Cepat",
              },
              {
                href: "/statistik",
                icon: BarChart3,
                iconCls: "bg-[#F5F5F7] text-ink",
                title: "Pelamar & Kuota BKN",
                desc: "Pantau rasio persaingan pelamar vs kuota dan prediksi zona aman Top 3×.",
                cta: "Cek Statistik",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex flex-col justify-between rounded-2xl bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-20px_rgba(15,23,42,0.18)]"
                >
                  <div>
                    <span className={`inline-flex size-9 items-center justify-center rounded-xl ${item.iconCls}`}>
                      <Icon aria-hidden className="size-4" />
                    </span>
                    <h3 className="mt-3.5 text-[15px] font-semibold tracking-[-0.02em] text-ink transition-colors group-hover:text-[#DC2626]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{item.desc}</p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-[12px] font-semibold text-ink">
                    {item.cta} <ArrowRight aria-hidden className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              );
            })}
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
                className="mt-1.5 block text-[32px] font-semibold leading-none tracking-[-0.04em] text-[#DC2626] tabular-nums"
              />
              <p className="mt-2 text-[12px] text-muted">
                Tersebar di <strong className="font-semibold text-ink tabular-nums">{num(totalRows)}</strong> formasi aktif
              </p>
            </Link>

            <Link href="/jurusan" className="group rounded-2xl bg-white p-5 transition-colors hover:bg-[#FAFAFB]">
              <p className="text-[12px] font-medium text-muted">Jurusan kanonik 1-to-1</p>
              <CountUp
                value={ds.prodi.length}
                className="mt-1.5 block text-[32px] font-semibold leading-none tracking-[-0.04em] text-ink tabular-nums"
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
                  <Link href="/jurusan" className="text-[12px] font-semibold text-[#DC2626] hover:underline">
                    Semua {num(ds.prodi.length)} →
                  </Link>
                </div>
                <ol className="divide-y divide-[#F0F0F3]">
                  {topProdi.map((p, i) => (
                    <li key={p.slug}>
                      <Link
                        href={`/jurusan/${p.slug}`}
                        className="group grid grid-cols-[24px_1fr_auto] items-center gap-x-3 py-2.5 transition-colors hover:text-[#DC2626]"
                      >
                        <span className={`font-mono text-[12px] font-bold tabular-nums ${i < 3 ? "text-[#DC2626]" : "text-muted"}`}>
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[13.5px] font-medium text-ink group-hover:text-[#DC2626]">
                            {titleCase(p.label)}
                          </span>
                          <span aria-hidden className="mt-1.5 block h-1 w-full overflow-hidden rounded-full bg-[#F0F0F3]">
                            <span
                              className={`block h-full rounded-full ${i < 3 ? "bg-[#DC2626]" : "bg-[#475569]"}`}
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
                  <Link href="/instansi" className="text-[12px] font-semibold text-[#DC2626] hover:underline">
                    Semua {num(ds.instansi.length)} →
                  </Link>
                </div>
                <ol className="divide-y divide-[#F0F0F3]">
                  {topInstansi.map((inst, i) => (
                    <li key={inst.slug}>
                      <Link
                        href={`/instansi/${inst.slug}`}
                        className="group grid grid-cols-[36px_1fr_auto] items-center gap-x-3 py-2.5"
                      >
                        <span className="inline-flex size-9 items-center justify-center rounded-xl bg-[#F5F5F7]">
                          <InstansiLogo nama={inst.nama} logo={inst.logo} singkatan={inst.singkatan} size={24} />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[13.5px] font-medium text-ink group-hover:text-[#DC2626]">
                            {inst.nama}
                          </span>
                          <span aria-hidden className="mt-1.5 block h-1 w-full overflow-hidden rounded-full bg-[#F0F0F3]">
                            <span
                              className={`block h-full rounded-full ${i < 3 ? "bg-[#DC2626]" : "bg-ink"}`}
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

        {/* 5. PERTANYAAN UMUM (Desain bersih sebelumnya — kartu tunggal terpusat) */}
        <section className="pt-4">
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
            <p className="mt-4 text-center text-[13px] text-muted">
              Butuh info pembayaran &amp; sertifikat?{" "}
              <Link href="/faq" className="font-semibold text-[#DC2626] hover:underline">
                Lihat FAQ lengkap →
              </Link>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
