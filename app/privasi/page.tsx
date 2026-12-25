import type { Metadata } from "next";
import Link from "next/link";
import { Check, FileText, Lock, Mail, ShieldCheck } from "lucide-react";
import { Breadcrumbs } from "@/components/ui";

export const metadata: Metadata = {
  title: "Kebijakan Privasi — Portal CPNS",
  description:
    "Kebijakan privasi dan perlindungan data pribadi pengguna platform Portal CPNS (portalcpns.com) sesuai ketentuan Undang-Undang Perlindungan Data Pribadi (UU PDP).",
  alternates: { canonical: "/privasi" },
};

const SECTIONS = [
  {
    id: "data-dikumpulkan",
    title: "Data Pribadi yang Kami Kumpulkan",
    paragraphs: [
      "Portal CPNS menerapkan prinsip minimalisasi data — kami hanya mengumpulkan informasi yang benar-benar diperlukan untuk menjalankan fitur akun, simulasi CAT, dan aktivasi paket belajar:",
    ],
    bullets: [
      "Identitas Akun: nama lengkap, alamat email, serta foto profil (jika masuk dengan Google atau diunggah secara sukarela oleh pengguna).",
      "Preferensi Belajar: jenjang pendidikan, program studi, jalur kebutuhan, instansi target, serta daftar formasi tersimpan.",
      "Aktivitas Simulasi: riwayat jawaban, skor TWK/TIU/TKP/SKB, waktu pengerjaan, dan catatan Buku Salah.",
      "Metadata Transaksi: kode pesanan, jenis paket, nominal, metode pembayaran, dan status pelunasan. Kami tidak pernah menyimpan nomor kartu kredit, CVV, PIN, maupun kredensial perbankan pengguna.",
    ],
  },
  {
    id: "tujuan-penggunaan",
    title: "Tujuan Pemrosesan Data",
    paragraphs: ["Data pribadi kamu diproses secara terbatas untuk tujuan berikut:"],
    bullets: [
      "Autentikasi akun, verifikasi pendaftaran email (OTP 6 digit), dan pemulihan kata sandi.",
      "Menghitung skor CAT, menyusun analisis kelemahan per subtopik, menerbitkan sertifikat simulasi, dan menampilkan peringkat secara adil.",
      "Memproses aktivasi paket berbayar serta mengirimkan konfirmasi transaksi ke emailmu. Kami juga dapat mengirim pengingat tahapan seleksi dan ajakan latihan; kamu bisa berhenti menerimanya lewat tautan di email tersebut.",
      "Mencegah penyalahgunaan sistem, aktivitas bot, dan percobaan akses tidak sah melalui pembatasan laju permintaan (rate limiting).",
    ],
  },
  {
    id: "keamanan-data",
    title: "Penyimpanan, Enkripsi & Keamanan Teknis",
    paragraphs: [
      "Kami menerapkan langkah pengamanan teknis berlapis untuk melindungi data pengguna dari akses, perubahan, atau kebocoran yang tidak sah:",
    ],
    bullets: [
      "Kata sandi pengguna selalu disimpan dalam bentuk hash kriptografis (bcryptjs) dan tidak pernah disimpan dalam teks biasa.",
      "Kode verifikasi OTP disimpan dalam bentuk hash SHA-256, memiliki batas percobaan verifikasi, dan otomatis kedaluwarsa dalam 10–15 menit.",
      "Sesi masuk dilindungi menggunakan cookie berflag HttpOnly, SameSite=Lax, dan transmisi terenkripsi HTTPS/TLS.",
      "Database utama diisolasi pada jaringan lokal server dan tidak diekspos secara publik.",
    ],
  },
  {
    id: "cookie-analitik",
    title: "Cookie Sesi & Analitik",
    paragraphs: [
      "Portal CPNS menggunakan cookie esensial untuk mempertahankan sesi masuk pengguna serta preferensi filter pencarian secara lokal di browser.",
      "Cookie pcpns_visit menyimpan pengenal acak selama 90 hari untuk mengenali kunjungan berulang di browser ini. Kamu dapat menghapus atau memblokirnya di pengaturan browser. Jika cookie tidak tersedia, trafik diperkirakan dengan pengenal harian dari alamat IP dan informasi browser.",
      "Untuk menjaga layanan dan memperbaiki pengalaman belajar, kami mencatat aktivitas seperti daftar, masuk, pengerjaan tryout, pesanan, dan halaman yang dibuka. Aktivitas peserta terhubung ke akunnya; tamu hanya dikenali lewat kode acak dari cookie tersebut. Catatan ini tidak memuat alamat IP dan dihapus setelah 30 hari.",
      "Kami menghubungkan sumber kunjungan awal dan aktivitas pencarian dengan pendaftaran, aktivitas akun, tryout gratis, tampilan hasil, serta transaksi untuk mengukur penggunaan layanan. Laporan konversi menampilkan angka gabungan. Peristiwa pencarian tidak memuat isi kueri.",
    ],
  },
  {
    id: "pihak-ketiga",
    title: "Layanan Pihak Ketiga & Larangan Penjualan Data",
    paragraphs: [
      "Portal CPNS tidak pernah menjual, menyewakan, atau memperdagangkan data pribadi pengguna kepada pihak mana pun. Kami hanya berinteraksi dengan penyedia infrastruktur terpercaya sebatas kebutuhan operasional:",
    ],
    bullets: [
      "Google OAuth 2.0 (opsional) apabila pengguna memilih masuk menggunakan akun Google.",
      "Penyedia layanan email transaksional (Brevo) untuk pengiriman kode OTP, reset kata sandi, dan bukti transaksi.",
      "Penyedia gerbang pembayaran (BorderPay) untuk memproses pembayaran QRIS, Virtual Account, dan Dompet Digital secara aman.",
    ],
  },
  {
    id: "hak-pengguna",
    title: "Hak Subjek Data (UU PDP No. 27 Tahun 2022)",
    paragraphs: [
      "Sesuai Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi, setiap pengguna memiliki hak penuh atas datanya:",
    ],
    bullets: [
      "Mengakses dan memperbarui data profil, foto, target instansi, serta kata sandi kapan saja melalui halaman Dashboard.",
      "Mengunduh sertifikat dan rapor hasil evaluasi tryout milik sendiri.",
      "Mencabut sesi aktif melalui fitur Keluar (Logout) atau mengajukan permintaan penghapusan akun beserta data pribadi terkait.",
    ],
  },
  {
    id: "retensi-kontak",
    title: "Retensi Data & Hubungi Kami",
    paragraphs: [
      "Data akun dan riwayat belajar disimpan selama akun pengguna aktif agar progres simulasi CAT tetap dapat ditinjau hingga seluruh tahapan seleksi CPNS selesai. Apabila kamu ingin mengajukan pertanyaan terkait privasi atau permintaan penghapusan akun, silakan hubungi tim pengelola melalui email halo@portalcpns.com.",
    ],
  },
];

export default function PrivasiPage() {
  return (
    <div className="bg-white pb-24">
      <div className="container-page pt-8 sm:pt-12">
        {/* Formal Document Header (No Banner) */}
        <header className="border-b border-[#E5E9F0] pb-8">
          <Breadcrumbs items={[{ label: "Beranda", href: "/" }, { label: "Kebijakan Privasi" }]} />

          <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                Selaras UU PDP No. 27/2022 · Efektif Desember 2026
              </p>
              <h1 className="mt-2 text-[28px] font-bold leading-[1.15] tracking-[-0.03em] text-ink sm:text-[36px]">
                Kebijakan Privasi
              </h1>
              <p className="mt-3 text-[14.5px] leading-relaxed text-slate-600">
                Penjelasan transparan mengenai bagaimana Portal CPNS (portalcpns.com) mengumpulkan, melindungi, dan
                memproses data pribadi pengguna.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href="/syarat-ketentuan"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-[12.5px] font-semibold text-ink transition-colors hover:bg-slate-50"
              >
                <FileText aria-hidden className="size-3.5 text-slate-500" />
                Syarat &amp; Ketentuan
              </Link>
              <Link
                href="/tentang"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-[12.5px] font-semibold text-ink transition-colors hover:bg-slate-50"
              >
                <Lock aria-hidden className="size-3.5 text-slate-500" />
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
                      <ul className="space-y-2.5 rounded-2xl border border-[#EDF1F7] bg-slate-50 p-4">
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
            <div className="rounded-[20px] border border-[#E5E9F0] bg-slate-50 p-5">
              <p className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-slate-500">Daftar Isi</p>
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
                Ringkasan Keamanan
              </div>
              <p className="mt-2 text-[12.5px] leading-relaxed text-slate-500">
                Kata sandi di-hash <span className="font-mono text-ink">bcryptjs</span>, OTP di-hash{" "}
                <span className="font-mono text-ink">SHA-256</span>, dan data pribadi tidak pernah dijual ke pihak mana
                pun.
              </p>
            </div>

            <a
              href="mailto:halo@portalcpns.com"
              className="flex items-center gap-2.5 rounded-[20px] border border-[#E5E9F0] bg-white px-5 py-4 text-[13px] font-semibold text-ink transition-colors hover:bg-slate-50"
            >
              <Mail aria-hidden className="size-4 text-slate-400" />
              <span>halo@portalcpns.com</span>
            </a>
          </aside>
        </div>
      </div>
    </div>
  );
}
