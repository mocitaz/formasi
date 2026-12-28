import type { Metadata } from "next";
import Link from "next/link";
import { PlainHeader } from "@/components/PlainHeader";
import { PageFaq, type FaqItem } from "@/components/PageFaq";
import { SanggahAssistant } from "@/components/SanggahAssistant";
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
    a: "Tidak. Sesuai ketentuan BKN, masa sanggah bukan kesempatan untuk memperbaiki kesalahan pelamar atau mengunggah ulang berkas baru. Verifikator hanya meninjau ulang dokumen yang sudah kamu unggah sebelum pendaftaran ditutup.",
  },
  {
    q: "Kapan pengajuan sanggah layak diajukan dan berpeluang diterima?",
    a: "Sanggah layak diajukan apabila dokumen yang kamu unggah sejak awal sudah lengkap, terbaca jelas, dan memenuhi seluruh ketentuan pengumuman instansi, namun dinilai Tidak Memenuhi Syarat (TMS) akibat kekeliruan verifikasi panitia.",
  },
  {
    q: "Apakah draf sanggah yang saya ketik di halaman ini tersimpan di server Portal CPNS?",
    a: "Tidak. Seluruh isian di Asisten Sanggah diproses sepenuhnya secara lokal di browser perangkatmu dan tidak dikirim maupun disimpan di server mana pun.",
  },
];

const JADWAL = [
  { label: "Pengumuman administrasi", date: PENGUMUMAN },
  { label: "Masa sanggah", date: SANGGAH, utama: true },
  { label: "Jawaban panitia", date: JAWAB },
  { label: "Pengumuman pasca-sanggah", date: PASCA },
];

const KELAYAKAN = [
  {
    title: "Layak disanggah",
    items: [
      "Berkas yang diunggah sudah lengkap, terbaca jelas, dan sesuai format sejak awal.",
      "Pendidikan, akreditasi, atau IPK di ijazah memenuhi syarat edaran instansi.",
      "Status TMS muncul karena verifikator keliru membaca atau menilai.",
    ],
  },
  {
    title: "Tidak akan mengubah hasil",
    items: [
      "Berkas wajib lupa diunggah, salah file, buram, atau terpotong.",
      "Nama salah tulis, meterai tidak sesuai, atau format surat lamaran keliru.",
      "Ingin mengganti berkas, karena SSCASN tidak membuka unggah ulang.",
    ],
  },
];

export default function SanggahPage() {
  return (
    <div className="bg-white">
      <div className="container-page pt-6 pb-16 sm:pt-10">
        <PlainHeader
          crumb="Bantuan sanggah"
          title="Bantuan sanggah administrasi"
          desc="Dinyatakan Tidak Memenuhi Syarat (TMS)? Cek dulu apakah sanggahmu punya dasar yang kuat, lalu susun kalimatnya di sini."
        />
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium">
          <a href="#susun" className="inline-flex h-11 items-center rounded-full bg-maroon-600 px-5 text-white hover:bg-maroon-700">TMS, cek kelayakan sanggah</a>
          <Link href="/tryout" className="inline-flex min-h-11 items-center text-maroon-700 hover:underline">Lolos, lanjut latihan SKD</Link>
        </div>

        <dl className="mt-8 border-y border-slate-200 max-md:divide-y max-md:divide-slate-100 sm:mt-10 md:grid md:grid-cols-4 md:gap-x-8 md:py-6">
          {JADWAL.map((j) => (
            <div key={j.label} className="max-md:flex max-md:items-baseline max-md:justify-between max-md:gap-6 max-md:py-3.5">
              <dt className={`text-[12.5px] ${j.utama ? "font-semibold text-maroon-700" : "text-slate-500"}`}>{j.label}</dt>
              <dd className="text-[13.5px] font-semibold text-ink max-md:text-right md:mt-1 md:text-[14px]">{j.date || "Menunggu jadwal"}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-10 grid gap-x-16 gap-y-8 md:grid-cols-2">
          {KELAYAKAN.map((k) => (
            <section key={k.title}>
              <h2 className="text-[16px] font-semibold tracking-tight text-ink">{k.title}</h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-[14px] leading-relaxed text-slate-600 marker:text-slate-300">
                {k.items.map((t) => <li key={t} className="pl-1">{t}</li>)}
              </ul>
            </section>
          ))}
        </div>

        <div id="susun" className="mt-12 scroll-mt-24">
          <SanggahAssistant />
          <p className="mt-4 text-[13px] leading-relaxed text-slate-500">
            Sanggah resmi hanya diajukan lewat akunmu di{" "}
            <a href={SSCASN_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-maroon-700 hover:underline">sscasn.bkn.go.id</a>.
            Cocokkan juga dengan <Link href="/informasi?tab=edaran" className="font-medium text-maroon-700 hover:underline">surat edaran instansimu</Link>.
          </p>
        </div>

        <div className="mt-14">
          <PageFaq plain title="Pertanyaan umum" items={FAQ} />
        </div>
      </div>
    </div>
  );
}
