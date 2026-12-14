import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, FileText, Lock, ShieldCheck } from "lucide-react";
import { Breadcrumbs } from "@/components/ui";
import { SSCASN_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan Penggunaan — Portal CPNS",
  description:
    "Syarat dan ketentuan resmi penggunaan platform belajar, katalog formasi, simulasi CAT CPNS 2026, serta pembelian paket akses di Portal CPNS (portalcpns.com).",
  alternates: { canonical: "/syarat-ketentuan" },
};

const SECTIONS = [
  {
    id: "ruang-lingkup",
    title: "Ruang Lingkup & Status Independen",
    paragraphs: [
      "Portal CPNS (portalcpns.com) adalah platform edukasi digital independen yang menyediakan katalog pencarian formasi CASN, statistik pelamar, rangkuman surat edaran instansi, latihan soal, serta simulasi Tryout CAT SKD dan SKB berbasis web.",
      "Portal CPNS bukan merupakan bagian dari, tidak berafiliasi dengan, dan tidak mewakili Badan Kepegawaian Negara (BKN), Kementerian PANRB, maupun instansi pemerintah mana pun. Seluruh pendaftaran seleksi CPNS hanya dilakukan melalui portal resmi SSCASN.",
    ],
  },
  {
    id: "akun-pengguna",
    title: "Pendaftaran Akun & Tanggung Jawab Pengguna",
    paragraphs: [
      "Untuk mengakses simulasi CAT, menyimpan formasi target, dan mengelola riwayat belajar, pengguna wajib mendaftar menggunakan akun Google atau alamat email aktif yang diverifikasi melalui kode OTP.",
    ],
    bullets: [
      "Satu akun hanya diperuntukkan bagi satu individu peserta dan dilarang dibagikan, dipindahtangankan, atau digunakan secara bersama-sama.",
      "Pengguna bertanggung jawab penuh atas kerahasiaan kata sandi serta seluruh aktivitas yang terjadi melalui akun miliknya.",
      "Pengguna wajib memberikan informasi profil yang wajar dan tidak menggunakan identitas palsu yang merugikan pihak lain.",
    ],
  },
  {
    id: "integritas-cat",
    title: "Aturan Simulasi CAT & Hak Kekayaan Intelektual",
    paragraphs: [
      "Demi menjaga keadilan papan peringkat dan kualitas evaluasi belajar, setiap paket Tryout CAT di Portal CPNS memiliki ketentuan pengerjaan yang mengikat:",
    ],
    bullets: [
      "Setiap paket Tryout (baik gratis maupun berbayar) hanya dapat dikerjakan 1 (satu) kali per akun untuk menjaga validitas skor dan peringkat.",
      "Untuk latihan berulang setiap hari, pengguna dapat memanfaatkan fitur Latihan Harian dan Buku Salah yang tersedia di Dashboard.",
      "Seluruh bank soal, ilustrasi figural, pembahasan, desain sertifikat, dan perangkat lunak di Portal CPNS dilindungi hak cipta. Dilarang menyalin, mengikis data (scraping), merekam massal, atau memperjualbelikan ulang materi tanpa izin tertulis dari pengelola.",
    ],
  },
  {
    id: "pembelian-paket",
    title: "Paket Berbayar, Pembayaran & Kebijakan Pengembalian Dana",
    paragraphs: [
      "Portal CPNS menawarkan paket akses berbayar (seperti Tiket Tryout Nasional, SKD Intensif, dan All-Access CASN) yang bersifat sekali bayar tanpa perpanjangan otomatis (no auto-debit).",
    ],
    bullets: [
      "Harga paket ditampilkan secara transparan dalam mata uang Rupiah (IDR) sebelum pengguna melakukan pembayaran melalui metode yang tersedia (QRIS, Virtual Account, atau E-Wallet).",
      "Masa aktif paket mulai dihitung otomatis sejak sistem menerima konfirmasi pembayaran lunas.",
      "Karena produk bersifat akses digital instan, pembayaran yang telah berhasil diaktifkan tidak dapat dibatalkan atau dikembalikan (non-refundable), kecuali terbukti terjadi kesalahan penagihan ganda (double charge) atau kegagalan sistem aktivasi yang tidak dapat diselesaikan dalam 3×24 jam kerja.",
    ],
  },
  {
    id: "akurasi-data",
    title: "Akurasi Data Formasi & Batasan Tanggung Jawab",
    paragraphs: [
      "Data formasi, kuota, statistik pelamar, serta rangkuman surat edaran instansi di Portal CPNS disusun dari sumber publik yang tersedia dan diperbarui secara berkala. Meskipun kami berupaya menjaga ketepatan setinggi mungkin, perubahan kebijakan instansi dapat terjadi sewaktu-waktu.",
      "Pengguna wajib selalu melakukan verifikasi akhir atas persyaratan administrasi, kualifikasi pendidikan, dan jadwal seleksi langsung pada dokumen pengumuman resmi instansi serta situs sscasn.bkn.go.id. Portal CPNS tidak bertanggung jawab atas kerugian atau status TMS yang timbul akibat ketidaksesuaian berkas pendaftaran pengguna.",
    ],
  },
  {
    id: "penangguhan",
    title: "Penangguhan & Penghentian Layanan",
    paragraphs: [
      "Pengelola berhak membatasi, menangguhkan sementara, atau menonaktifkan akun secara permanen tanpa pengembalian dana apabila ditemukan indikasi pelanggaran ketentuan, termasuk percobaan eksploitasi sistem, penyalahgunaan OTP, distribusi ilegal bank soal, atau kecurangan terstruktur.",
    ],
  },
  {
    id: "perubahan-ketentuan",
    title: "Pembaruan Ketentuan & Hukum yang Berlaku",
    paragraphs: [
      "Syarat & Ketentuan ini tunduk pada hukum yang berlaku di Negara Kesatuan Republik Indonesia dan dapat diperbarui sewaktu-waktu mengikuti perkembangan layanan serta regulasi. Penggunaan layanan secara berkelanjutan setelah pembaruan dianggap sebagai persetujuan pengguna terhadap ketentuan terbaru.",
    ],
  },
];

export default function SyaratKetentuanPage() {
  return (
    <div className="pb-24">
      {/* Header Editorial Terang Selaras /panduan */}
      <section
        className="border-b border-slate-200/80 bg-[#F8FAFC]"
        style={{
          backgroundImage:
            "radial-gradient(45% 95% at 10% 10%, rgba(217, 249, 157, 0.35) 0%, transparent 70%), radial-gradient(45% 95% at 92% 15%, rgba(224, 242, 254, 0.55) 0%, transparent 70%)",
        }}
      >
        <div className="container-page py-7 sm:py-9">
          <Breadcrumbs items={[{ label: "Beranda", href: "/" }, { label: "Syarat & Ketentuan" }]} />
          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11.5px] font-semibold text-slate-600 ring-1 ring-slate-200/90">
                <FileText aria-hidden className="size-3.5 text-[#DC2626]" />
                Dokumen Legal · Diperbarui Desember 2026
              </span>
              <h1 className="mt-3 text-[25px] font-semibold tracking-[-0.03em] text-ink sm:text-[31px]">
                Syarat &amp; Ketentuan Penggunaan
              </h1>
              <p className="mt-1.5 text-[14px] leading-relaxed text-slate-600">
                Ketentuan penggunaan layanan katalog formasi, simulasi CAT CPNS 2026, serta aktivasi paket belajar di Portal CPNS (portalcpns.com).
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/privasi"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3.5 text-[12.5px] font-semibold text-ink ring-1 ring-slate-200/90 transition-colors hover:bg-slate-50"
              >
                <Lock aria-hidden className="size-3.5 text-slate-500" />
                Kebijakan Privasi
              </Link>
              <Link
                href="/tentang"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3.5 text-[12.5px] font-semibold text-ink ring-1 ring-slate-200/90 transition-colors hover:bg-slate-50"
              >
                Tentang Kami
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Body 2-Kolom Compact */}
      <div className="container-page pt-7">
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="divide-y divide-slate-100 rounded-[22px] border border-slate-200/80 bg-white px-5 py-2 shadow-2xs sm:px-7">
            {SECTIONS.map((sec, idx) => (
              <section key={sec.id} id={sec.id} className="scroll-mt-24 py-5 first:pt-4 last:pb-5">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-lg bg-[#F5F5F7] font-mono text-[11.5px] font-bold text-slate-600">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <h2 className="text-[16.5px] font-semibold tracking-[-0.02em] text-ink">{sec.title}</h2>
                    {sec.paragraphs.map((p, i) => (
                      <p key={i} className="text-[13.5px] leading-[1.7] text-slate-600">
                        {p}
                      </p>
                    ))}
                    {sec.bullets && (
                      <ul className="space-y-2 rounded-xl bg-[#F8FAFC] p-3.5 ring-1 ring-slate-200/70">
                        {sec.bullets.map((b, i) => (
                          <li key={i} className="flex items-start gap-2.5 text-[13px] leading-relaxed text-slate-700">
                            <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </section>
            ))}
          </div>

          <aside className="space-y-4 lg:sticky lg:top-20">
            <div className="rounded-[20px] bg-[#F5F5F7] p-4">
              <p className="text-[11.5px] font-bold uppercase tracking-wider text-slate-500">Daftar Pasal</p>
              <ol className="mt-3 space-y-1.5">
                {SECTIONS.map((s, idx) => (
                  <li key={s.id}>
                    <a
                      href={`#${s.id}`}
                      className="flex items-start gap-2 rounded-xl bg-white px-3 py-2 text-[12px] font-medium leading-snug text-slate-700 ring-1 ring-slate-200/70 transition-colors hover:text-[#DC2626]"
                    >
                      <span className="font-mono text-[11px] font-bold text-slate-400">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span>{s.title}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-[20px] border border-slate-200/80 bg-white p-4">
              <div className="flex items-center gap-2 text-[12.5px] font-semibold text-ink">
                <ShieldCheck aria-hidden className="size-4 text-emerald-600" />
                Pendaftaran Resmi CPNS
              </div>
              <p className="mt-1.5 text-[12px] leading-relaxed text-slate-500">
                Portal CPNS adalah platform belajar independen. Pendaftaran seleksi CPNS hanya dilakukan melalui portal resmi pemerintah.
              </p>
              <a
                href={SSCASN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-[#DC2626] hover:underline"
              >
                Buka sscasn.bkn.go.id <ArrowRight aria-hidden className="size-3.5" />
              </a>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
