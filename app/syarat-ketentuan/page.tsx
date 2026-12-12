import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/ui";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan — Portal CPNS",
  description: "Syarat dan ketentuan penggunaan platform belajar, simulasi CAT CPNS 2026, serta pembelian paket di Portal CPNS (portalcpns.com).",
  alternates: { canonical: "/syarat-ketentuan" },
};

export default function SyaratKetentuanPage() {
  return (
    <div className="container-page max-w-3xl pb-20 pt-6">
      <Breadcrumbs items={[{ label: "Syarat & Ketentuan" }]} />
      <h1 className="mt-4 text-[28px] font-semibold tracking-[-0.03em] text-ink">Syarat &amp; Ketentuan Penggunaan</h1>
      <p className="mt-1.5 text-[13px] text-muted">Terakhir diperbarui: Desember 2026</p>

      <div className="mt-6 space-y-6 rounded-[24px] border border-[#EDEDF0] bg-white p-6 text-[14px] leading-relaxed text-ink/90 sm:p-8">
        <section>
          <h2 className="text-[16px] font-semibold text-ink">1. Ruang Lingkup Layanan</h2>
          <p className="mt-1.5 text-muted">
            Portal CPNS (portalcpns.com) menyediakan layanan katalog pencarian formasi CASN, statistik pelamar, latihan soal, dan simulasi Tryout CAT SKD/SKB berbasis web. Portal CPNS merupakan platform independen dan bukan bagian dari Badan Kepegawaian Negara (BKN) maupun instansi pemerintah mana pun.
          </p>
        </section>

        <section>
          <h2 className="text-[16px] font-semibold text-ink">2. Akun &amp; Tanggung Jawab Pengguna</h2>
          <p className="mt-1.5 text-muted">
            Pengguna bertanggung jawab menjaga kerahasiaan kredensial akun masing-masing. Satu akun hanya diperuntukkan bagi satu peserta. Dilarang menyebarkan, memperjualbelikan, atau menggandakan bank soal serta pembahasan milik Portal CPNS tanpa izin tertulis.
          </p>
        </section>

        <section>
          <h2 className="text-[16px] font-semibold text-ink">3. Pembelian Paket &amp; Masa Aktif</h2>
          <p className="mt-1.5 text-muted">
            Seluruh paket berbayar bersifat sekali bayar tanpa perpanjangan otomatis. Masa aktif paket mulai berjalan sejak pembayaran terverifikasi lunas oleh sistem. Karena sifat produk digital yang langsung dapat diakses setelah aktivasi, transaksi yang sudah aktif tidak dapat dibatalkan kecuali terjadi kesalahan penagihan ganda (double charge).
          </p>
        </section>

        <section>
          <h2 className="text-[16px] font-semibold text-ink">4. Akurasi Data &amp; Simulasi</h2>
          <p className="mt-1.5 text-muted">
            Data formasi dan statistik pelamar disinkronkan dari sumber publik SSCASN BKN. Pengguna tetap diwajibkan melakukan verifikasi akhir atas persyaratan instansi melalui situs SSCASN (sscasn.bkn.go.id) sebelum melakukan pendaftaran final.
          </p>
        </section>
      </div>
    </div>
  );
}
