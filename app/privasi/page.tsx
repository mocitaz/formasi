import type { Metadata } from "next";
import { LegalDoc, type LegalSection } from "@/components/LegalDoc";

export const metadata: Metadata = {
  title: "Kebijakan Privasi — Portal CPNS",
  description:
    "Kebijakan privasi dan perlindungan data pribadi pengguna platform Portal CPNS (portalcpns.com) sesuai ketentuan Undang-Undang Perlindungan Data Pribadi (UU PDP).",
  alternates: { canonical: "/privasi" },
};

const SECTIONS: LegalSection[] = [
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
    <LegalDoc
      crumb="Kebijakan privasi"
      title="Kebijakan privasi"
      desc="Data apa yang kami kumpulkan, untuk apa dipakai, dan bagaimana kami melindunginya."
      note="Selaras UU PDP No. 27 Tahun 2022, efektif Desember 2026"
      sections={SECTIONS}
      links={[
        { href: "/syarat-ketentuan", label: "Syarat dan ketentuan" },
        { href: "/tentang", label: "Tentang Portal CPNS" },
        { href: "/faq", label: "Pertanyaan umum" },
      ]}
    />
  );
}
