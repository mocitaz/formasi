import type { Metadata } from "next";
import { LegalDoc, type LegalSection } from "@/components/LegalDoc";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan Penggunaan — Portal CPNS",
  description:
    "Syarat dan ketentuan resmi penggunaan platform belajar, katalog formasi, simulasi CAT CPNS 2026, serta pembelian paket akses di Portal CPNS (portalcpns.com).",
  alternates: { canonical: "/syarat-ketentuan" },
};

const SECTIONS: LegalSection[] = [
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
      "Untuk latihan berulang setiap hari, pengguna dapat memanfaatkan fitur Buku Salah yang tersedia di Dashboard.",
      "Seluruh bank soal, ilustrasi figural, pembahasan, desain sertifikat, dan perangkat lunak di Portal CPNS dilindungi hak cipta. Dilarang menyalin, mengikis data (scraping), merekam massal, atau memperjualbelikan ulang materi tanpa izin tertulis dari pengelola.",
    ],
  },
  {
    id: "pembelian-paket",
    title: "Paket Berbayar, Pembayaran & Kebijakan Pengembalian Dana",
    paragraphs: [
      "Portal CPNS menawarkan paket akses berbayar (seperti CASN Basic, CASN Pro, dan All-Access CASN) yang bersifat sekali bayar tanpa perpanjangan otomatis (no auto-debit).",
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
      "Apabila kamu memiliki pertanyaan mengenai ketentuan ini, kendala transaksi pembayaran, atau permintaan klarifikasi konten, silakan hubungi tim pengelola melalui email resmi halo@portalcpns.com dengan menyertakan alamat email akun dan kode transaksi (jika relevan).",
    ],
  },
];

export default function SyaratKetentuanPage() {
  return (
    <LegalDoc
      crumb="Syarat dan ketentuan"
      title="Syarat dan ketentuan"
      desc="Ketentuan penggunaan katalog formasi, statistik pelamar, simulasi CAT, dan paket belajar di Portal CPNS."
      note="Efektif Desember 2026"
      sections={SECTIONS}
      links={[
        { href: "/privasi", label: "Kebijakan privasi" },
        { href: "/tentang", label: "Tentang Portal CPNS" },
        { href: "/faq", label: "Pertanyaan umum" },
      ]}
    />
  );
}
