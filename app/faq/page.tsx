import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, HelpCircle, Play } from "lucide-react";
import { FaqAccordionClient, type FaqItem } from "@/components/FaqAccordionClient";
import { PageBanner } from "@/components/PageBanner";
import { Breadcrumbs, JsonLd } from "@/components/ui";

export const metadata: Metadata = {
  title: "FAQ — Pertanyaan Umum Portal CPNS",
  description:
    "Jawaban lengkap seputar simulasi CAT CPNS 2026, ambang batas PermenPANRB 18/2026, pembayaran QRIS/VA, aktivasi paket, dan katalog formasi CPNS.",
  alternates: { canonical: "/faq" },
};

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
    a: "Aturan 1 kali percobaan per paket berlaku untuk semua tipe akun guna menjaga validitas skor, keadilan papan peringkat nasional & instansi target, serta mencegah hafalan soal yang sama. Untuk latihan berulang setiap hari, gunakan menu Latihan Harian dengan 1.150+ bank soal tervalidasi.",
  },
  {
    id: "tryout-gratis",
    category: "Akun & Paket",
    q: "Apakah saya bisa mencoba Tryout gratis tanpa syarat share WA?",
    a: "Bisa. Setelah daftar akun gratis (langsung dengan Google atau verifikasi OTP email), Anda langsung bisa mengerjakan Tryout SKD & SKB Diagnostik, Latihan Harian, Buku Salah, mengakses jadwal & edaran 23 instansi, serta pencarian formasi lengkap.",
  },
  {
    id: "riwayat-sertifikat",
    category: "Simulasi CAT",
    q: "Apakah riwayat skor, pembahasan, dan sertifikat bisa dibuka & dicetak lagi nanti?",
    a: "Ya. Seluruh riwayat tryout tersimpan permanen di Dashboard. Klik tombol Rapor untuk membuka pembahasan 5→1, Radar Kelemahan, Prediktor Zona Aman, mengunduh Sertifikat klasik PNG, maupun mencetak Sertifikat A4 Landscape dan Rapor Evaluasi A4 Portrait.",
  },
  {
    id: "prediktor-top3x",
    category: "Formasi & Data",
    q: "Bagaimana cara kerja Prediktor Zona Aman Top 3× Kuota?",
    a: "Portal CPNS menggabungkan skor simulasi SKD Anda dengan data kuota formasi dan publikasi jumlah pelamar per instansi untuk memperkirakan rentang skor kompetitif menuju tahap SKB (maksimal 3× jumlah kebutuhan formasi).",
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
    a: "Pembayaran bersifat sekali bayar tanpa auto-debit melalui QRIS, Virtual Account, atau E-Wallet. Begitu pembayaran terverifikasi lunas, akses paket langsung aktif otomatis di akun Anda beserta struk konfirmasi ke email.",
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
    <div>
      <JsonLd data={faqJsonLd} />
      <PageBanner
        fullBleed
        eyebrow={<Breadcrumbs items={[{ label: "Beranda", href: "/" }, { label: "FAQ" }]} />}
        title="Pertanyaan Umum"
        desc="Jawaban ringkas seputar simulasi CAT CPNS 2026, aturan 1× tryout, akurasi data formasi, dan aktivasi paket belajar."
        card={{
          icon: <HelpCircle aria-hidden className="size-4" />,
          iconClass: "bg-ink",
          title: `${FAQ_ITEMS.length} Topik Utama`,
          tag: "Transparan & Jelas",
          tagClass: "text-emerald-700",
        }}
      >
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/tryout"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
          >
            <Play aria-hidden className="size-3.5 fill-current" />
            Mulai Tryout Gratis
          </Link>
          <Link
            href="/panduan"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3.5 text-[12.5px] font-medium text-ink shadow-xs ring-1 ring-ink/10 transition-colors hover:bg-[#F5F5F7]"
          >
            <BookOpen aria-hidden className="size-3.5 text-muted" />
            Panduan CPNS
          </Link>
        </div>
      </PageBanner>

      <div className="container-page pb-24 pt-8">
        <FaqAccordionClient items={FAQ_ITEMS} />
      </div>
    </div>
  );
}
