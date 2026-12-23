import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Check,
  Compass,
  ExternalLink,
  FileCheck2,
  FileText,
  Lock,
  Mail,
  Play,
} from "lucide-react";
import { Breadcrumbs } from "@/components/ui";
import { CONTACT_URL, SSCASN_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Tentang Portal CPNS — Platform Belajar & Data Formasi CPNS 2026",
  description:
    "Mengenal Portal CPNS (portalcpns.com): platform independen untuk pencarian formasi, rangkuman 23 edaran instansi, statistik pelamar, dan simulasi CAT SKD & SKB 2026.",
  alternates: { canonical: "/tentang" },
};

const HIGHLIGHTS = [
  { value: "28.683+", label: "Data Formasi 2026", sub: "Tersinkronisasi berkala" },
  { value: "23", label: "Edaran Instansi", sub: "Rangkuman & PDF resmi" },
  { value: "1.270+", label: "Bank Soal CAT", sub: "TWK, TIU, TKP & SKB" },
  { value: "18", label: "Paket Tryout", sub: "Format 110 soal · 100 mnt" },
];

const PILLARS = [
  {
    icon: Compass,
    title: "Katalog Formasi Presisi 1-to-1",
    desc: "Kualifikasi pendidikan dipisah secara akurat sesuai ijazah resmi agar prodi serupa (mis. S-1 Informatika vs S-1 Teknik Informatika) tidak tertukar dan aman dari TMS.",
  },
  {
    icon: FileText,
    title: "Pusat Informasi & 23 Edaran PDF",
    desc: "Jadwal 27 tahapan seleksi BKN lengkap dengan rangkuman syarat usia, akreditasi, TOEFL, serta dokumen surat edaran resmi tiap instansi.",
  },
  {
    icon: FileCheck2,
    title: "Simulasi CAT 110 Soal & Evaluasi",
    desc: "Ruang ujian CAT berstandar BKN dengan timer 100 menit, pembahasan TKP 5→1, Radar Kelemahan, Prediktor Zona Aman Top 3×, serta Rapor & Sertifikat.",
  },
  {
    icon: BarChart3,
    title: "Statistik Keketatan & Tren Pelamar",
    desc: "Pemetaan jumlah pelamar, submit, rasio persaingan, dan pergerakan peringkat instansi secara berkala sebelum menentukan pilihan formasi final.",
  },
];

export default function TentangPage() {
  return (
    <div className="bg-white pb-24">
      <div className="container-page pt-8 sm:pt-12">
        {/* Formal Institutional Header (No Banner) */}
        <header className="border-b border-[#E5E9F0] pb-8">
          <Breadcrumbs items={[{ label: "Beranda", href: "/" }, { label: "Tentang Portal CPNS" }]} />

          <div className="mt-5 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                Profil Platform Independen · portalcpns.com
              </p>
              <h1 className="mt-2 text-[28px] font-bold leading-[1.15] tracking-[-0.03em] text-ink sm:text-[36px]">
                Tentang Portal CPNS
              </h1>
              <p className="mt-3 text-[14.5px] leading-relaxed text-slate-600">
                Portal CPNS dibangun untuk membantu pelamar CPNS 2026 mengambil keputusan berbasis data resmi — mulai
                dari mencocokkan formasi sesuai ijazah, membaca 23 surat edaran instansi, memantau statistik BKN, hingga
                berlatih simulasi CAT dalam satu tempat.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/tryout"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-maroon-600 px-4 text-[13px] font-semibold text-white transition-colors hover:bg-maroon-700"
              >
                <Play aria-hidden className="size-3.5 fill-current" />
                Mulai Tryout Gratis
              </Link>
              <Link
                href="/informasi"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-[13px] font-semibold text-ink transition-colors hover:bg-slate-50"
              >
                <BookOpen aria-hidden className="size-3.5 text-slate-500" />
                Jadwal &amp; Edaran
              </Link>
            </div>
          </div>

          {/* 4 Metric Strip Clean Hairline */}
          <div className="mt-8 grid grid-cols-2 divide-y divide-[#EDF1F7] overflow-hidden rounded-2xl border border-[#E5E9F0] bg-slate-50 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            {HIGHLIGHTS.map((h) => (
              <div key={h.label} className="px-5 py-4">
                <p className="text-[24px] font-bold tracking-[-0.03em] text-ink tabular-nums sm:text-[26px]">
                  {h.value}
                </p>
                <p className="mt-0.5 text-[13px] font-semibold text-ink">{h.label}</p>
                <p className="text-[11.5px] text-slate-500">{h.sub}</p>
              </div>
            ))}
          </div>
        </header>

        <div className="mt-10 space-y-8">
          {/* 4 Pilar Layanan */}
          <section>
            <div className="mb-5">
              <h2 className="text-[20px] font-bold tracking-[-0.025em] text-ink">Empat Pilar Layanan</h2>
              <p className="mt-1 text-[13.5px] text-slate-500">
                Ekosistem persiapan menyeluruh dari riset formasi hingga evaluasi CAT SKD dan SKB.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {PILLARS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-[22px] border border-[#E5E9F0] bg-white p-6 transition-colors hover:border-slate-300"
                  >
                    <span className="inline-flex size-10 items-center justify-center rounded-xl bg-slate-50 text-ink ring-1 ring-[#E5E9F0]">
                      <Icon aria-hidden className="size-4.5" />
                    </span>
                    <h3 className="mt-4 text-[16px] font-bold tracking-[-0.015em] text-ink">{item.title}</h3>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-600">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Metodologi & Independensi (2 Kolom Formal) */}
          <div className="grid gap-5 lg:grid-cols-2">
            <section className="rounded-[22px] border border-[#E5E9F0] bg-slate-50 p-6">
              <h2 className="text-[17px] font-bold tracking-[-0.02em] text-ink">Metodologi Pengolahan Data</h2>
              <p className="mt-1 text-[13px] text-slate-500">
                Standar kurasi data publik yang kami terapkan untuk meminimalkan kesalahan informasi.
              </p>
              <ul className="mt-4 space-y-3">
                {[
                  "Data daftar formasi disinkronkan secara berkala dari publikasi SSCASN BKN agar kuota dan syarat selalu terpantau.",
                  "Kualifikasi pendidikan dipecah dengan pemisah akurat sehingga nama seperti SLTA/SMA Sederajat tetap utuh dan tidak rancu.",
                  "Formasi terbuka (Semua Jurusan) otomatis tetap muncul ketika pengguna mencari prodi pada jenjang pendidikan yang sama.",
                  "Logo instansi ditampilkan semata-mata sebagai identitas visual referensi resmi tanpa modifikasi.",
                ].map((t) => (
                  <li key={t} className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-slate-700">
                    <Check aria-hidden className="mt-1 size-3.5 shrink-0 text-ink" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="flex flex-col justify-between rounded-[22px] border border-[#E5E9F0] bg-white p-6">
              <div>
                <h2 className="text-[17px] font-bold tracking-[-0.02em] text-ink">
                  Independensi &amp; Koreksi Konten
                </h2>
                <p className="mt-3 text-[13.5px] leading-[1.75] text-slate-600">
                  Portal CPNS (<strong className="text-ink">portalcpns.com</strong>) adalah platform edukasi independen
                  dan <strong className="text-ink">bukan situs resmi BKN atau instansi pemerintah</strong>. Pendaftaran
                  seleksi CPNS hanya dilakukan melalui{" "}
                  <a
                    href={SSCASN_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 font-semibold text-ink underline decoration-slate-300 underline-offset-4 hover:decoration-ink"
                  >
                    sscasn.bkn.go.id
                    <ExternalLink aria-hidden className="size-3" />
                  </a>
                  .
                </p>
                <p className="mt-3 text-[13.5px] leading-[1.75] text-slate-600">
                  Apabila instansi, pengelola data, atau pengguna menemukan kekeliruan informasi maupun ingin mengajukan
                  permintaan koreksi konten, silakan hubungi tim pengelola melalui jalur resmi di bawah ini.
                </p>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-[#EDF1F7] pt-5">
                {CONTACT_URL ? (
                  <a
                    href={CONTACT_URL}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-maroon-600 px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-maroon-700"
                  >
                    <Mail aria-hidden className="size-3.5" />
                    Hubungi Pengelola
                  </a>
                ) : (
                  <a
                    href="mailto:halo@portalcpns.com"
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-maroon-600 px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-maroon-700"
                  >
                    <Mail aria-hidden className="size-3.5" />
                    halo@portalcpns.com
                  </a>
                )}
                <Link
                  href="/syarat-ketentuan"
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 text-[12.5px] font-semibold text-ink transition-colors hover:bg-slate-50"
                >
                  Syarat &amp; Ketentuan <ArrowRight aria-hidden className="size-3.5 text-slate-400" />
                </Link>
                <Link
                  href="/privasi"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-[12.5px] font-semibold text-ink transition-colors hover:bg-slate-50"
                >
                  <Lock aria-hidden className="size-3.5 text-slate-400" />
                  Privasi
                </Link>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
