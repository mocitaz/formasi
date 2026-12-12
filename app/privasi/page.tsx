import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, FileText, Lock, ShieldCheck } from "lucide-react";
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
    paragraphs: ["Data pribadi Anda diproses secara terbatas untuk tujuan berikut:"],
    bullets: [
      "Autentikasi akun, verifikasi pendaftaran email (OTP 6 digit), dan pemulihan kata sandi.",
      "Menghitung skor CAT, menyusun analisis kelemahan per subtopik, menerbitkan sertifikat simulasi, dan menampilkan peringkat secara adil.",
      "Memproses aktivasi paket berbayar serta mengirimkan konfirmasi transaksi ke email Anda.",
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
    id: "pihak-ketiga",
    title: "Layanan Pihak Ketiga & Larangan Penjualan Data",
    paragraphs: [
      "Portal CPNS tidak pernah menjual, menyewakan, atau memperdagangkan data pribadi pengguna kepada pihak mana pun. Kami hanya berinteraksi dengan penyedia infrastruktur terpercaya sebatas kebutuhan operasional:",
    ],
    bullets: [
      "Google OAuth 2.0 (opsional) apabila pengguna memilih masuk menggunakan akun Google.",
      "Penyedia layanan email transaksional (Brevo) untuk pengiriman kode OTP, reset kata sandi, dan bukti transaksi.",
      "Penyedia gerbang pembayaran (payment gateway) berizin untuk memproses pembayaran paket secara aman.",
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
      "Data akun dan riwayat belajar disimpan selama akun pengguna aktif agar progres simulasi CAT tetap dapat ditinjau hingga seluruh tahapan seleksi CPNS selesai. Apabila Anda ingin mengajukan pertanyaan terkait privasi atau penghapusan data, silakan hubungi tim pengelola melalui email halo@portalcpns.com atau halaman Tentang Kami.",
    ],
  },
];

export default function PrivasiPage() {
  return (
    <div className="pb-24">
      <section
        className="border-b border-slate-200/80 bg-[#F8FAFC]"
        style={{
          backgroundImage:
            "radial-gradient(45% 95% at 10% 10%, rgba(217, 249, 157, 0.35) 0%, transparent 70%), radial-gradient(45% 95% at 92% 15%, rgba(224, 242, 254, 0.55) 0%, transparent 70%)",
        }}
      >
        <div className="container-page py-7 sm:py-9">
          <Breadcrumbs items={[{ label: "Beranda", href: "/" }, { label: "Kebijakan Privasi" }]} />
          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11.5px] font-semibold text-slate-600 ring-1 ring-slate-200/90">
                <Lock aria-hidden className="size-3.5 text-emerald-600" />
                Selaras UU PDP No. 27/2022 · Diperbarui Desember 2026
              </span>
              <h1 className="mt-3 text-[25px] font-semibold tracking-[-0.03em] text-ink sm:text-[31px]">
                Kebijakan Privasi
              </h1>
              <p className="mt-1.5 text-[14px] leading-relaxed text-slate-600">
                Penjelasan transparan mengenai bagaimana Portal CPNS (portalcpns.com) mengumpulkan, melindungi, dan memproses data pribadi pengguna.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/syarat-ketentuan"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3.5 text-[12.5px] font-semibold text-ink ring-1 ring-slate-200/90 transition-colors hover:bg-slate-50"
              >
                <FileText aria-hidden className="size-3.5 text-slate-500" />
                Syarat &amp; Ketentuan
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
              <p className="text-[11.5px] font-bold uppercase tracking-wider text-slate-500">Daftar Isi</p>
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
                Komitmen Keamanan
              </div>
              <p className="mt-1.5 text-[12px] leading-relaxed text-slate-500">
                Password dienkripsi <span className="font-mono text-ink">bcryptjs</span>, OTP di-hash{" "}
                <span className="font-mono text-ink">SHA-256</span>, dan data tidak pernah diperjualbelikan.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
