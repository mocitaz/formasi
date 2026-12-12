import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/ui";

export const metadata: Metadata = {
  title: "Kebijakan Privasi — Portal CPNS",
  description: "Kebijakan privasi dan perlindungan data pribadi pengguna platform belajar Portal CPNS (portalcpns.com) sesuai ketentuan UU PDP.",
  alternates: { canonical: "/privasi" },
};

export default function PrivasiPage() {
  return (
    <div className="container-page max-w-3xl pb-20 pt-6">
      <Breadcrumbs items={[{ label: "Kebijakan Privasi" }]} />
      <h1 className="mt-4 text-[28px] font-semibold tracking-[-0.03em] text-ink">Kebijakan Privasi</h1>
      <p className="mt-1.5 text-[13px] text-muted">Terakhir diperbarui: Desember 2026</p>

      <div className="mt-6 space-y-6 rounded-[24px] border border-[#EDEDF0] bg-white p-6 text-[14px] leading-relaxed text-ink/90 sm:p-8">
        <section>
          <h2 className="text-[16px] font-semibold text-ink">1. Data yang Kami Kumpulkan</h2>
          <p className="mt-1.5 text-muted">
            Kami hanya mengumpulkan data yang diperlukan untuk menjalankan layanan belajar: nama lengkap, alamat email, preferensi target formasi/instansi, riwayat jawaban &amp; skor simulasi CAT, serta metadata transaksi paket. Password disimpan dalam bentuk hash kriptografis (scrypt) dan tidak pernah disimpan dalam bentuk teks biasa.
          </p>
        </section>

        <section>
          <h2 className="text-[16px] font-semibold text-ink">2. Penggunaan Data</h2>
          <p className="mt-1.5 text-muted">
            Data Anda digunakan semata-mata untuk menghitung skor &amp; peringkat simulasi CAT, menampilkan diagnosis kelemahan per sub-topik, menyimpan Buku Salah, mengaktifkan paket berbayar, serta mencegah penyalahgunaan sistem. Kami tidak pernah menjual data pribadi Anda kepada pihak ketiga.
          </p>
        </section>

        <section>
          <h2 className="text-[16px] font-semibold text-ink">3. Keamanan &amp; Cookie Sesi</h2>
          <p className="mt-1.5 text-muted">
            Portal CPNS menggunakan cookie sesi berflag <code className="rounded bg-[#F5F5F7] px-1.5 py-0.5 text-[12.5px]">HttpOnly</code> dan <code className="rounded bg-[#F5F5F7] px-1.5 py-0.5 text-[12.5px]">SameSite=Lax</code> untuk menjaga keamanan autentikasi Anda. Anda dapat mengganti password kapan saja melalui halaman Dashboard atau keluar (logout) untuk mencabut sesi aktif.
          </p>
        </section>

        <section>
          <h2 className="text-[16px] font-semibold text-ink">4. Hak Pengguna</h2>
          <p className="mt-1.5 text-muted">
            Sesuai Undang-Undang Perlindungan Data Pribadi (UU PDP), Anda berhak memperbarui profil, mengunduh riwayat hasil belajar, atau meminta penghapusan akun beserta data terkait melalui tim dukungan kami.
          </p>
        </section>
      </div>
    </div>
  );
}
