import type { Metadata } from "next";
import Link from "next/link";
import { HelpCircle, Play } from "lucide-react";
import { PageBanner } from "@/components/PageBanner";
import { Breadcrumbs, JsonLd } from "@/components/ui";

export const metadata: Metadata = {
  title: "FAQ — Pertanyaan Umum Portal CPNS",
  description:
    "Jawaban lengkap seputar simulasi CAT CPNS 2026, ambang batas PermenPANRB 18/2026, pembayaran QRIS/VA, aktivasi paket, dan katalog formasi CPNS.",
  alternates: { canonical: "/faq" },
};

const FAQ_ITEMS = [
  {
    q: "Apakah simulasi CAT di Portal CPNS sudah mengacu regulasi CPNS 2026?",
    a: "Ya. Struktur 110 soal SKD (30 TWK, 35 TIU, 45 TKP) dalam 100 menit (plus opsi 130 menit aksesibilitas netra), ambang batas Passing Grade per jalur (Umum 65/80/166, Cumlaude/Diaspora 311 dengan TIU 85, Disabilitas/Papua 286 dengan TIU 60), serta urutan tie-breaker mengacu pada PermenPANRB No. 18/2026 dan KepmenPANRB No. 674/2026.",
  },
  {
    q: "Apakah saya bisa mencoba Tryout gratis tanpa syarat share WA?",
    a: "Bisa. Setelah daftar akun gratis tanpa syarat share grup WA, Anda langsung bisa mengerjakan Tryout SKD & SKB Diagnostik, Latihan Harian, Buku Salah, mengakses jadwal & edaran 23 instansi, serta pencarian formasi lengkap.",
  },
  {
    q: "Kenapa prodi seperti S-1 Informatika dan S-1 Teknik Informatika dipisah?",
    a: "Pada seleksi administrasi CASN, nama program studi di ijazah harus cocok persis dengan kualifikasi SSCASN. Portal CPNS memisahkan prodi secara 1-to-1 agar pelamar tidak salah memilih formasi dan terhindar dari status TMS (Tidak Memenuhi Syarat).",
  },
  {
    q: "Bagaimana cara kerja Prediktor Zona Aman Top 3× Kuota?",
    a: "Portal CPNS menggabungkan skor simulasi SKD Anda dengan data kuota formasi dan publikasi jumlah pelamar per instansi untuk memperkirakan rentang skor kompetitif menuju tahap SKB (3× jumlah kebutuhan).",
  },
  {
    q: "Apakah riwayat skor, pembahasan, dan kartu skor bisa dibuka lagi nanti?",
    a: "Ya. Semua riwayat tryout tersimpan permanen di Dashboard. Klik tombol 'Rapor' pada riwayat mana pun untuk membuka pembahasan 5→1, Radar Kelemahan, Prediktor Zona Aman, dan mengunduh Kartu Skor CAT PNG.",
  },
  {
    q: "Bagaimana cara pembayaran dan masa aktif paket berbayar?",
    a: "Pembayaran bersifat sekali bayar tanpa auto-debit melalui QRIS, Virtual Account, atau E-Wallet. Begitu pembayaran terverifikasi lunas, akses paket langsung aktif otomatis di akun Anda.",
  },
  {
    q: "Seberapa sering data formasi dan statistik pelamar diperbarui?",
    a: "Data formasi disinkronkan otomatis setiap jam dari sumber publik SSCASN. Statistik pelamar diperbarui mengikuti publikasi data BKN.",
  },
  {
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
    <div className="container-page space-y-8 pb-24 pt-6 sm:pt-8">
      <JsonLd data={faqJsonLd} />
      <PageBanner
        hidePortrait
        eyebrow={<Breadcrumbs items={[{ label: "FAQ" }]} />}
        title="Pertanyaan Umum."
        desc="Jawaban singkat seputar simulasi CAT 2026, akurasi data BKN, dan aktivasi paket belajar."
        card={{
          icon: <HelpCircle aria-hidden className="size-5" />,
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
            href="/paket"
            className="inline-flex h-9 items-center rounded-xl bg-white px-3.5 text-[12.5px] font-medium text-ink shadow-xs ring-1 ring-ink/10 transition-colors hover:bg-[#F5F5F7]"
          >
            Lihat Paket
          </Link>
        </div>
      </PageBanner>

      <section className="rounded-[26px] bg-[#F5F5F7] p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {FAQ_ITEMS.map((item) => (
            <details key={item.q} className="group rounded-2xl bg-white p-5">
              <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-[14px] font-semibold leading-snug text-ink">
                <span>{item.q}</span>
                <span
                  aria-hidden
                  className="mt-0.5 shrink-0 font-mono text-[16px] leading-none text-muted transition-transform duration-150 group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 border-t border-[#F0F0F3] pt-3 text-[13px] leading-relaxed text-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
