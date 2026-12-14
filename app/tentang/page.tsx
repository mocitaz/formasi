import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Compass,
  FileCheck2,
  FileText,
  Lock,
  Mail,
  Play,
  ShieldCheck,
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
  { value: "23", label: "Edaran Instansi", sub: "Rangkuman + PDF asli" },
  { value: "1.270+", label: "Bank Soal CAT", sub: "TWK, TIU, TKP & SKB" },
  { value: "18", label: "Paket Tryout", sub: "Standar 110 soal / 100 mnt" },
];

const PILLARS = [
  {
    icon: Compass,
    title: "Katalog Formasi Presisi 1-to-1",
    desc: "Kualifikasi pendidikan dipecah secara akurat sehingga prodi seperti S-1 Informatika dan S-1 Teknik Informatika tetap akurat untuk mencegah risiko TMS.",
  },
  {
    icon: FileText,
    title: "Pusat Informasi & 23 Edaran PDF",
    desc: "Jadwal seleksi kronologis lengkap dengan rangkuman syarat usia, akreditasi, TOEFL, dan tautan unduh PDF pengumuman tiap instansi.",
  },
  {
    icon: FileCheck2,
    title: "Simulasi CAT 110 Soal & Sertifikat",
    desc: "Ruang ujian CAT dengan timer 100 menit, pembahasan 5→1, Radar Kelemahan, Prediktor Zona Aman Top 3×, serta Sertifikat & Rapor A4.",
  },
  {
    icon: BarChart3,
    title: "Statistik Keketatan Pelamar",
    desc: "Visualisasi publikasi jumlah daftar vs submit per instansi agar peserta bisa memetakan daya saing sebelum menentukan formasi final.",
  },
];

export default function TentangPage() {
  return (
    <div className="pb-24">
      {/* Header Editorial Terang */}
      <section
        className="border-b border-slate-200/80 bg-[#F8FAFC]"
        style={{
          backgroundImage:
            "radial-gradient(45% 95% at 10% 10%, rgba(217, 249, 157, 0.35) 0%, transparent 70%), radial-gradient(45% 95% at 92% 15%, rgba(224, 242, 254, 0.55) 0%, transparent 70%)",
        }}
      >
        <div className="container-page py-7 sm:py-9">
          <Breadcrumbs items={[{ label: "Beranda", href: "/" }, { label: "Tentang Portal CPNS" }]} />
          <div className="mt-4 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11.5px] font-semibold text-slate-600 ring-1 ring-slate-200/90">
                <ShieldCheck aria-hidden className="size-3.5 text-[#DC2626]" />
                Platform Edukasi Digital Independen · portalcpns.com
              </span>
              <h1 className="mt-3 text-[25px] font-semibold tracking-[-0.03em] text-ink sm:text-[32px]">
                Tentang Portal CPNS
              </h1>
              <p className="mt-2 text-[14px] leading-relaxed text-slate-600">
                Portal CPNS dibangun untuk membantu pelamar CPNS 2026 mengambil keputusan berbasis data — mulai dari mencari formasi yang tepat, memahami syarat 23 edaran instansi, hingga berlatih simulasi CAT berstandar tinggi dalam satu platform.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/tryout"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
              >
                <Play aria-hidden className="size-3.5 fill-current" />
                Mulai Tryout Gratis
              </Link>
              <Link
                href="/informasi"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-white px-4 text-[13px] font-semibold text-ink ring-1 ring-slate-200/90 transition-colors hover:bg-slate-50"
              >
                <BookOpen aria-hidden className="size-3.5 text-slate-500" />
                Jadwal &amp; Edaran
              </Link>
            </div>
          </div>

          {/* 4 Metric Cards Ringkas */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {HIGHLIGHTS.map((h) => (
              <div key={h.label} className="rounded-2xl border border-slate-200/80 bg-white/95 px-4 py-3.5">
                <p className="text-[22px] font-bold tracking-[-0.03em] text-ink tabular-nums sm:text-[24px]">{h.value}</p>
                <p className="mt-0.5 text-[12.5px] font-semibold text-ink">{h.label}</p>
                <p className="text-[11px] text-slate-500">{h.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="container-page space-y-6 pt-8">
        {/* 4 Pilar Layanan */}
        <section className="rounded-[24px] bg-[#F5F5F7] p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-ink">Apa yang Kami Bangun</h2>
            <p className="text-[13px] text-slate-500">
              Empat layanan inti untuk mendampingi persiapan seleksi dari tahap pencarian formasi hingga SKB.
            </p>
          </div>
          <div className="grid gap-3.5 sm:grid-cols-2">
            {PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-2xl border border-slate-200/80 bg-white p-5">
                  <span className="inline-flex size-9 items-center justify-center rounded-xl bg-[#F5F5F7] text-[#DC2626]">
                    <Icon aria-hidden className="size-4.5" />
                  </span>
                  <h3 className="mt-3 text-[15px] font-semibold text-ink">{item.title}</h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-slate-600">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Metodologi & Independensi (2 Kolom Compact) */}
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="rounded-[22px] border border-slate-200/80 bg-white p-5 sm:p-6">
            <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-ink">Cara Kami Mengolah Data Publik</h2>
            <ul className="mt-3.5 space-y-2.5">
              {[
                "Data daftar formasi disinkronkan secara berkala dari publikasi SSCASN BKN agar kuota dan syarat selalu terpantau.",
                "Kualifikasi pendidikan dipecah dengan pemisah akurat sehingga nama seperti SLTA/SMA Sederajat tetap utuh dan tidak rancu.",
                "Formasi terbuka (Semua Jurusan) otomatis tetap muncul ketika pengguna mencari prodi pada jenjang pendidikan yang sama.",
                "Logo instansi ditampilkan semata-mata sebagai identitas visual referensi tanpa modifikasi.",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2.5 text-[13px] leading-relaxed text-slate-600">
                  <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="flex flex-col justify-between rounded-[22px] border border-slate-200/80 bg-white p-5 sm:p-6">
            <div>
              <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-ink">Independensi &amp; Koreksi Konten</h2>
              <p className="mt-2.5 text-[13.5px] leading-relaxed text-slate-600">
                Portal CPNS (<strong className="text-ink">portalcpns.com</strong>) adalah platform independen dan{" "}
                <strong className="text-ink">bukan situs resmi BKN atau instansi pemerintah</strong>. Pendaftaran seleksi CPNS hanya dilakukan melalui{" "}
                <a
                  href={SSCASN_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#DC2626] underline decoration-red-200 underline-offset-4 hover:decoration-[#DC2626]"
                >
                  sscasn.bkn.go.id
                </a>
                .
              </p>
              <p className="mt-2.5 text-[13px] leading-relaxed text-slate-600">
                Apabila instansi, pengelola data, atau pengguna menemukan kekeliruan informasi maupun ingin mengajukan permintaan koreksi/penurunan konten, silakan hubungi tim kami.
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-4">
              {CONTACT_URL ? (
                <a
                  href={CONTACT_URL}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#1E293B]"
                >
                  <Mail aria-hidden className="size-3.5" />
                  Hubungi Pengelola
                </a>
              ) : (
                <a
                  href="mailto:halo@portalcpns.com"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#1E293B]"
                >
                  <Mail aria-hidden className="size-3.5" />
                  halo@portalcpns.com
                </a>
              )}
              <Link
                href="/syarat-ketentuan"
                className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#F5F5F7] px-3.5 text-[12.5px] font-semibold text-ink transition-colors hover:bg-[#EAEAEF]"
              >
                Syarat &amp; Ketentuan <ArrowRight aria-hidden className="size-3.5" />
              </Link>
              <Link
                href="/privasi"
                className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#F5F5F7] px-3.5 text-[12.5px] font-semibold text-ink transition-colors hover:bg-[#EAEAEF]"
              >
                <Lock aria-hidden className="size-3.5 text-slate-500" />
                Privasi
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
