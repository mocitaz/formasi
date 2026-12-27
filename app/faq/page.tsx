import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PageBanner } from "@/components/PageBanner";
import { Breadcrumbs, JsonLd } from "@/components/ui";

export const metadata: Metadata = {
  title: "FAQ Tryout, Paket & Formasi CPNS 2026",
  description:
    "Jawaban lengkap seputar simulasi CAT CPNS 2026, ambang batas PermenPANRB 18/2026, pembayaran QRIS/VA, aktivasi paket, dan katalog formasi CPNS.",
  alternates: { canonical: "/faq" },
};

type FaqItem = { id: string; category: "Simulasi CAT" | "Formasi & Data" | "Akun & Paket"; q: string; a: string };

const KATEGORI: { id: FaqItem["category"]; label: string }[] = [
  { id: "Simulasi CAT", label: "Simulasi CAT" },
  { id: "Formasi & Data", label: "Formasi dan data" },
  { id: "Akun & Paket", label: "Akun dan paket" },
];

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "regulasi-cat",
    category: "Simulasi CAT",
    q: "Apakah simulasi CAT di Portal CPNS sudah mengacu regulasi CPNS 2026?",
    a: "Ya. Struktur 110 soal SKD (30 TWK, 35 TIU, 45 TKP) dalam 100 menit (plus opsi 130 menit aksesibilitas netra), ambang batas Passing Grade per jalur (Umum 65/80/166, Cumlaude/Diaspora 311 dengan TIU 85, Disabilitas/Papua 286 dengan TIU 60), serta urutan tie-breaker mengacu pada PermenPANRB No. 18/2026 dan KepmenPANRB No. 674/2026.",
  },
  {
    id: "batas-percobaan",
    category: "Simulasi CAT",
    q: "Mengapa setiap paket tryout hanya dapat dikerjakan 1 kali?",
    a: "Aturan 1 kali percobaan per paket berlaku untuk semua tipe akun guna menjaga validitas skor, keadilan papan peringkat nasional & instansi target, serta mencegah hafalan soal yang sama. Untuk latihan berulang, ulangi soal yang keliru di Buku Salah.",
  },
  {
    id: "tryout-gratis",
    category: "Akun & Paket",
    q: "Apakah tryout gratis punya syarat share ke WhatsApp?",
    a: "Tidak ada. Setelah daftar akun gratis (langsung dengan Google atau verifikasi OTP email), kamu langsung bisa mengerjakan Tryout SKD & SKB Diagnostik, Buku Salah, mengakses jadwal & edaran 23 instansi, serta pencarian formasi lengkap.",
  },
  {
    id: "riwayat-sertifikat",
    category: "Simulasi CAT",
    q: "Apakah riwayat skor, pembahasan, dan sertifikat bisa dibuka lagi nanti?",
    a: "Ya. Semua hasil tryout tersimpan di Dashboard. Buka rapornya untuk melihat pembahasan, analisis per topik, dan prediksi zona aman, lalu unduh rapor, sertifikat, atau kartu skor kapan saja.",
  },
  {
    id: "prediktor-top3x",
    category: "Formasi & Data",
    q: "Bagaimana prediksi zona aman dihitung?",
    a: "Portal CPNS menggabungkan skor simulasi SKD kamu dengan data kuota formasi dan publikasi jumlah pelamar per instansi untuk memperkirakan rentang skor kompetitif menuju tahap SKB (maksimal 3× jumlah kebutuhan formasi).",
  },
  {
    id: "prodi-terpisah",
    category: "Formasi & Data",
    q: "Kenapa prodi seperti S-1 Informatika dan S-1 Teknik Informatika dipisah?",
    a: "Pada seleksi administrasi CASN, nama program studi di ijazah harus cocok persis dengan kualifikasi SSCASN. Portal CPNS memisahkan prodi secara 1-to-1 agar pelamar tidak salah memilih formasi dan terhindar dari status TMS (Tidak Memenuhi Syarat).",
  },
  {
    id: "pembayaran-paket",
    category: "Akun & Paket",
    q: "Bagaimana cara pembayaran dan masa aktif paket berbayar?",
    a: "Pembayaran bersifat sekali bayar tanpa auto-debit melalui QRIS, Virtual Account, atau E-Wallet. Begitu pembayaran terverifikasi lunas, akses paket langsung aktif otomatis di akunmu beserta struk konfirmasi ke email.",
  },
  {
    id: "pembaruan-data",
    category: "Formasi & Data",
    q: "Seberapa sering data formasi dan statistik pelamar diperbarui?",
    a: "Data formasi disinkronkan otomatis secara berkala dari sumber publik SSCASN. Statistik pelamar diperbarui mengikuti publikasi data resmi BKN.",
  },
  {
    id: "afiliasi-bkn",
    category: "Akun & Paket",
    q: "Apakah Portal CPNS berafiliasi dengan BKN atau SSCASN?",
    a: "Tidak. Portal CPNS (portalcpns.com) adalah platform belajar dan katalog data independen, bukan situs resmi BKN atau instansi pemerintah. Pendaftaran CPNS hanya dilakukan melalui sscasn.bkn.go.id.",
  },
];

export default function FaqPage() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_ITEMS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };

  return (
    <div className="bg-white">
      <JsonLd data={faqJsonLd} />
      <PageBanner
        compact
        fullBleed
        eyebrow={<Breadcrumbs items={[{ label: "FAQ" }]} />}
        title="Pertanyaan umum"
        desc="Jawaban singkat seputar simulasi CAT, data formasi, akun, dan paket."
      />

      <div className="container-page pt-6 pb-16">
        {KATEGORI.map((k) => (
          <section key={k.id} aria-label={k.label}
            className="grid gap-x-16 gap-y-1 border-b border-slate-200 py-8 md:grid-cols-[220px_minmax(0,1fr)]">
            <h2 className="text-[16px] font-semibold tracking-tight text-ink md:pt-4">{k.label}</h2>
            <div className="max-w-3xl divide-y divide-slate-100">
              {FAQ_ITEMS.filter((f) => f.category === k.id).map((f) => (
                <details key={f.id} className="group">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-5 py-3 text-[14.5px] leading-snug font-medium text-ink transition-colors hover:text-maroon-700 [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <Plus aria-hidden className="size-4 shrink-0 text-slate-400 transition-transform group-open:rotate-45" />
                  </summary>
                  <p className="pr-9 pb-5 text-[14px] leading-relaxed text-slate-600">{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
        <p className="pt-8 text-[13.5px] text-slate-500">
          Belum terjawab? Baca <Link href="/panduan" className="font-medium text-maroon-700 hover:underline">panduan CPNS</Link> atau
          tulis ke <a href="mailto:halo@portalcpns.com" className="font-medium text-maroon-700 hover:underline">halo@portalcpns.com</a>.
        </p>
      </div>
    </div>
  );
}
