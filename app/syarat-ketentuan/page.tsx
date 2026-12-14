import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, ExternalLink, FileText, Lock, ShieldCheck } from "lucide-react";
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
      "Untuk latihan berulang setiap hari, pengguna dapat memanfaatkan fitur Mini-Drill Harian dan Buku Salah yang tersedia di halaman Latihan maupun Dashboard.",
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
      "Harga paket ditampilkan secara transparan dalam mata uang Rupiah (IDR) sebelum pengguna melakukan pembayaran melalui metode yang tersedia (QRIS, Virtual Account, atau Dompet Digital).",
      "Masa aktif paket mulai dihitung otomatis sejak sistem menerima konfirmasi pembayaran lunas dari penyedia gerbang pembayaran.",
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
  {
    id: "kontak-resmi",
    title: "Kontak Resmi & Penyelesaian Pertanyaan",
    paragraphs: [
      "Apabila Anda memiliki pertanyaan mengenai ketentuan ini, kendala transaksi pembayaran, atau permintaan klarifikasi konten, silakan hubungi tim pengelola melalui email resmi halo@portalcpns.com dengan menyertakan alamat email akun dan kode transaksi (jika relevan).",
    ],
  },
];

export default function SyaratKetentuanPage() {
  return (
    <div className="bg-white pb-24">
      <div className="container-page pt-8 sm:pt-12">
        {/* Formal Document Header (No Banner) */}
        <header className="border-b border-[#E5E9F0] pb-8">
          <Breadcrumbs items={[{ label: "Beranda", href: "/" }, { label: "Syarat & Ketentuan" }]} />

          <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                Dokumen Legal · Efektif Desember 2026
              </p>
              <h1 className="mt-2 text-[28px] font-bold leading-[1.15] tracking-[-0.03em] text-ink sm:text-[36px]">
                Syarat &amp; Ketentuan Penggunaan
              </h1>
              <p className="mt-3 text-[14.5px] leading-relaxed text-slate-600">
                Ketentuan resmi penggunaan layanan katalog formasi, statistik pelamar, simulasi CAT CPNS 2026, serta
                aktivasi paket belajar di Portal CPNS (portalcpns.com).
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href="/privasi"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-[12.5px] font-semibold text-ink transition-colors hover:bg-[#F8FAFC]"
              >
                <Lock aria-hidden className="size-3.5 text-slate-500" />
                Kebijakan Privasi
              </Link>
              <Link
                href="/tentang"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-[12.5px] font-semibold text-ink transition-colors hover:bg-[#F8FAFC]"
              >
                <FileText aria-hidden className="size-3.5 text-slate-500" />
                Tentang Kami
              </Link>
            </div>
          </div>
        </header>

        {/* Body 2-Kolom Formal */}
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_280px]">
          <article className="divide-y divide-[#EDF1F7] rounded-[22px] border border-[#E5E9F0] bg-white px-6 py-2 sm:px-8">
            {SECTIONS.map((sec, idx) => (
              <section key={sec.id} id={sec.id} className="scroll-mt-24 py-6 first:pt-5 last:pb-6">
                <div className="flex items-start gap-4">
                  <span className="mt-0.5 shrink-0 font-mono text-[12px] font-bold tracking-wider text-slate-400">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0 flex-1 space-y-3">
                    <h2 className="text-[17px] font-bold tracking-[-0.02em] text-ink">{sec.title}</h2>
                    {sec.paragraphs.map((p, i) => (
                      <p key={i} className="text-[14px] leading-[1.75] text-slate-600">
                        {p}
                      </p>
                    ))}
                    {sec.bullets && (
                      <ul className="space-y-2.5 rounded-2xl border border-[#EDF1F7] bg-[#F8FAFC] p-4">
                        {sec.bullets.map((b, i) => (
                          <li key={i} className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-slate-700">
                            <Check aria-hidden className="mt-1 size-3.5 shrink-0 text-ink" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </section>
            ))}
          </article>

          <aside className="space-y-4 lg:sticky lg:top-24">
            <div className="rounded-[20px] border border-[#E5E9F0] bg-[#F8FAFC] p-5">
              <p className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-slate-500">Daftar Pasal</p>
              <ol className="mt-3.5 space-y-1">
                {SECTIONS.map((s, idx) => (
                  <li key={s.id}>
                    <a
                      href={`#${s.id}`}
                      className="flex items-start gap-2.5 rounded-xl px-2.5 py-2 text-[12.5px] font-medium leading-snug text-slate-700 transition-colors hover:bg-white hover:text-ink"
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

            <div className="rounded-[20px] border border-[#E5E9F0] bg-white p-5">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                <ShieldCheck aria-hidden className="size-4 text-emerald-600" />
                Pendaftaran Resmi CPNS
              </div>
              <p className="mt-2 text-[12.5px] leading-relaxed text-slate-500">
                Portal CPNS adalah platform belajar independen. Pendaftaran seleksi CPNS hanya dilakukan melalui portal
                resmi pemerintah.
              </p>
              <a
                href={SSCASN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink underline decoration-slate-300 underline-offset-4 hover:decoration-ink"
              >
                Buka sscasn.bkn.go.id <ExternalLink aria-hidden className="size-3.5" />
              </a>
            </div>

            <Link
              href="/paket"
              className="flex items-center justify-between rounded-[20px] border border-[#E5E9F0] bg-white px-5 py-4 text-[13px] font-semibold text-ink transition-colors hover:bg-[#F8FAFC]"
            >
              <span>Lihat Paket Belajar</span>
              <ArrowRight aria-hidden className="size-4 text-slate-400" />
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
