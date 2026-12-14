import type { Metadata } from "next";
import Link from "next/link";
import { AlertCircle, CheckCircle2, ExternalLink, FileText, XCircle } from "lucide-react";
import { PageFaq, type FaqItem } from "@/components/PageFaq";
import { SanggahAssistant } from "@/components/SanggahAssistant";
import { Breadcrumbs } from "@/components/ui";
import { TIMELINE_STAGES } from "@/data/timeline-cpns-2026";
import { SSCASN_URL } from "@/lib/site";

const tahap = (no: number) => TIMELINE_STAGES.find((s) => s.no === no)?.jadwalText ?? "";
const PENGUMUMAN = tahap(4);
const SANGGAH = tahap(5);
const JAWAB = tahap(6);
const PASCA = tahap(7);

export const metadata: Metadata = {
  title: "Bantuan Sanggah CPNS 2026: Jadwal, Syarat & Penyusun Draf Resmi",
  description: `Masa sanggah administrasi CPNS 2026 berlangsung ${SANGGAH}. Cek kelayakan sanggahmu dan susun draf kalimat sanggah formal berdasarkan berkas yang sudah diunggah.`,
  alternates: { canonical: "/sanggah" },
};

const FAQ: FaqItem[] = [
  {
    q: "Kapan masa sanggah seleksi administrasi CPNS 2026 berlangsung?",
    a: `Masa sanggah dijadwalkan pada ${SANGGAH} setelah pengumuman hasil seleksi administrasi (${PENGUMUMAN}). Jawaban panitia instansi diumumkan pada ${JAWAB}, dilanjutkan pengumuman pasca-sanggah pada ${PASCA}.`,
  },
  {
    q: "Apakah saya bisa memperbaiki atau mengunggah ulang dokumen saat masa sanggah?",
    a: "Tidak. Sesuai ketentuan BKN, masa sanggah bukan kesempatan untuk memperbaiki kesalahan pelamar atau mengunggah ulang berkas baru. Verifikator hanya meninjau ulang dokumen yang sudah Anda unggah sebelum pendaftaran ditutup.",
  },
  {
    q: "Kapan pengajuan sanggah layak diajukan dan berpeluang diterima?",
    a: "Sanggah layak diajukan apabila dokumen yang Anda unggah sejak awal sudah lengkap, terbaca jelas, dan memenuhi seluruh ketentuan pengumuman instansi, namun dinilai Tidak Memenuhi Syarat (TMS) akibat kekeliruan verifikasi panitia.",
  },
  {
    q: "Apakah draf sanggah yang saya ketik di halaman ini tersimpan di server Portal CPNS?",
    a: "Tidak. Seluruh isian di Asisten Sanggah diproses sepenuhnya secara lokal di browser perangkat Anda dan tidak dikirim maupun disimpan di server mana pun.",
  },
];

export default function SanggahPage() {
  return (
    <div className="bg-white pb-24">
      <div className="container-page pt-8 sm:pt-12">
        {/* Formal Header (No Banner) */}
        <header className="border-b border-[#E5E9F0] pb-8">
          <Breadcrumbs items={[{ label: "Beranda", href: "/" }, { label: "Bantuan Sanggah" }]} />

          <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                Panduan Administrasi CPNS 2026
              </p>
              <h1 className="mt-2 text-[28px] font-bold leading-[1.15] tracking-[-0.03em] text-ink sm:text-[36px]">
                Bantuan Sanggah Administrasi
              </h1>
              <p className="mt-3 text-[14.5px] leading-relaxed text-slate-600">
                Dinyatakan Tidak Memenuhi Syarat (TMS)? Evaluasi dulu apakah sanggahmu memiliki dasar verifikasi yang
                kuat, lalu susun draf kalimat sanggah formal sesuai berkas yang sudah diunggah di SSCASN.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href="/informasi"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-[12.5px] font-semibold text-ink transition-colors hover:bg-[#F8FAFC]"
              >
                <FileText aria-hidden className="size-3.5 text-slate-500" />
                Cek 23 Edaran Instansi
              </Link>
              <a
                href={SSCASN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#1E293B]"
              >
                Portal SSCASN <ExternalLink aria-hidden className="size-3.5" />
              </a>
            </div>
          </div>

          {/* 4-Step Official Timeline Strip */}
          <div className="mt-8 grid grid-cols-1 divide-y divide-[#EDF1F7] overflow-hidden rounded-2xl border border-[#E5E9F0] bg-[#F8FAFC] sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
            {[
              { step: "01", label: "Pengumuman Administrasi", date: PENGUMUMAN },
              { step: "02", label: "Masa Sanggah", date: SANGGAH, highlight: true },
              { step: "03", label: "Jawaban Panitia", date: JAWAB },
              { step: "04", label: "Pengumuman Pasca-Sanggah", date: PASCA },
            ].map((item) => (
              <div key={item.step} className="px-5 py-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-bold text-slate-400">TAHAP {item.step}</span>
                  {item.highlight && (
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#DC2626]">
                      Waktu Sanggah
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-[13px] font-semibold text-ink">{item.label}</p>
                <p className="mt-0.5 text-[12.5px] text-slate-600">{item.date || "Menunggu jadwal resmi"}</p>
              </div>
            ))}
          </div>
        </header>

        <div className="mt-8 space-y-8">
          {/* Panduan Kelayakan Sanggah (Layak vs Tidak Layak) */}
          <section className="grid gap-4 md:grid-cols-2">
            <div className="rounded-[22px] border border-[#E5E9F0] bg-white p-5 sm:p-6">
              <div className="flex items-center gap-2 text-[14px] font-bold text-ink">
                <CheckCircle2 aria-hidden className="size-4.5 text-emerald-600" />
                Kapan Sanggah Layak Diajukan
              </div>
              <ul className="mt-3 space-y-2 text-[13.5px] leading-relaxed text-slate-600">
                <li>• Dokumen yang diunggah sudah sesuai format, terbaca jelas, dan lengkap sejak awal.</li>
                <li>• Kualifikasi pendidikan, akreditasi, atau IPK pada ijazah memenuhi syarat di edaran instansi.</li>
                <li>• Status TMS murni disebabkan kekeliruan pembacaan atau penilaian verifikator.</li>
              </ul>
            </div>

            <div className="rounded-[22px] border border-[#E5E9F0] bg-[#F8FAFC] p-5 sm:p-6">
              <div className="flex items-center gap-2 text-[14px] font-bold text-ink">
                <XCircle aria-hidden className="size-4.5 text-slate-500" />
                Kapan Sanggah Tidak Mengubah Hasil
              </div>
              <ul className="mt-3 space-y-2 text-[13.5px] leading-relaxed text-slate-600">
                <li>• Pelamar lupa mengunggah berkas wajib, salah unggah file, atau dokumen buram/terpotong.</li>
                <li>• Kesalahan penulisan nama, meterai tidak sesuai ketentuan, atau format surat lamaran keliru.</li>
                <li>• Ingin mengganti/memperbaiki berkas baru (sistem SSCASN tidak membuka unggah ulang).</li>
              </ul>
            </div>
          </section>

          {/* Asisten Penyusun Draf Sanggah */}
          <SanggahAssistant />

          {/* Catatan Resmi */}
          <div className="flex items-start gap-3 rounded-2xl border border-[#E5E9F0] bg-[#F8FAFC] px-5 py-4 text-[13px] leading-relaxed text-slate-600">
            <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-slate-500" />
            <p>
              Pengajuan sanggah resmi hanya dilakukan melalui akun masing-masing di{" "}
              <a
                href={SSCASN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-ink underline decoration-slate-300 underline-offset-4 hover:decoration-ink"
              >
                sscasn.bkn.go.id
              </a>
              . Portal CPNS bukan situs resmi BKN; pastikan selalu merujuk pada dokumen pengumuman resmi instansi di{" "}
              <Link
                href="/informasi"
                className="font-semibold text-ink underline decoration-slate-300 underline-offset-4 hover:decoration-ink"
              >
                halaman Informasi
              </Link>
              .
            </p>
          </div>

          {/* FAQ Masa Sanggah */}
          <div className="pt-4">
            <PageFaq
              title="Pertanyaan seputar masa sanggah"
              subtitle="Ketentuan umum pengajuan sanggah seleksi administrasi CPNS 2026."
              items={FAQ}
              withJsonLd
            />
          </div>
        </div>
      </div>
    </div>
  );
}
