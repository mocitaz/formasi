import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Lock, ShieldCheck, Zap } from "lucide-react";
import { PageFaq, type FaqItem } from "@/components/PageFaq";
import { PaymentBrandLogo } from "@/components/PaymentLogos";
import { num } from "@/lib/format";
import { SEO_LABEL } from "@/lib/site";
import { readBankStore } from "@/lib/tryout/bank";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Paket Tryout & Belajar ${SEO_LABEL}`,
  description: `Pilihan paket Tryout CAT CPNS 2026: Starter Gratis, Tiket Tryout Nasional, SKD Intensif, hingga All-Access CASN. Aktivasi instan via QRIS & Virtual Account.`,
  alternates: { canonical: "/paket" },
};

const TIER_SUBTITLE: Record<string, string> = {
  ECERAN: "Pas untuk uji kesiapan di satu sesi Tryout Nasional.",
  SKD_INTENSIF: "Pilihan utama untuk menembus ambang batas & Top 3× kuota.",
  ALL_ACCESS: "Persiapan lengkap dari tahap SKD hingga SKB spesialis.",
};

const TIER_FEATURES: Record<string, string[]> = {
  ECERAN: [
    "1× Tiket Tryout Nasional SKD (110 Soal · 100 Menit)",
    "Ranking Nasional & Instansi (Tie-Breaker BKN)",
    "Pembahasan lengkap TKP 5→1 & Trik TIU",
    "Rapor permanen & Kartu Skor formal PNG",
  ],
  SKD_INTENSIF: [
    "Semua 8 Tryout SKD Full CAT + 1 Diagnostik",
    "Mini-Drill & Buku Salah tanpa batas",
    "Prediktor Zona Aman Top 3× kuota BKN",
    "Radar Kelemahan & Analitik Waktu per Butir",
  ],
  ALL_ACCESS: [
    "Seluruh fitur paket SKD Intensif (8 Tryout SKD)",
    "8 Tryout SKB Spesialis lintas rumpun jabatan",
    "Checklist SKB Non-CAT & Kalkulator 40/60",
    "Masa aktif penuh 1 tahun (365 hari)",
  ],
};

const SHOWCASE_CHANNELS = [
  "QRIS",
  "VA_BCA",
  "VA_MANDIRI",
  "VA_BRI",
  "VA_BNI",
  "VA_BSI",
  "VA_PERMATA",
  "EWALLET_GOPAY",
  "EWALLET_DANA",
  "EWALLET_OVO",
  "EWALLET_SHOPEEPAY",
];

const PAKET_FAQS: FaqItem[] = [
  {
    q: "Apakah paket di Portal CPNS memakai sistem langganan atau sekali bayar?",
    a: "Semua paket di Portal CPNS bersifat sekali bayar tanpa auto-debit dan tanpa perpanjangan otomatis. Anda hanya membayar satu kali sesuai masa aktif paket yang dipilih.",
  },
  {
    q: "Seberapa cepat paket aktif setelah saya menyelesaikan pembayaran?",
    a: "Akses paket aktif secara otomatis dalam hitungan detik setelah pembayaran melalui QRIS, Virtual Account, atau Dompet Digital terverifikasi oleh sistem.",
  },
  {
    q: "Apa perbedaan utama SKD Intensif dan All-Access CASN?",
    a: "SKD Intensif fokus penuh pada persiapan Seleksi Kompetensi Dasar (8 Tryout SKD Full CAT + analitik lengkap selama 180 hari). All-Access CASN mencakup seluruh fitur SKD Intensif ditambah 8 Tryout SKB Spesialis per rumpun jabatan dengan masa aktif 365 hari.",
  },
  {
    q: "Bagaimana cara menggunakan kode promo atau voucher diskon?",
    a: "Klik paket yang diinginkan untuk masuk ke halaman checkout, lalu buka kolom Kode Promo / Voucher di sisi kiri untuk memasukkan kode dan melihat potongan harga secara langsung.",
  },
  {
    q: "Apakah saya harus bayar dulu sebelum bisa mencoba fitur Portal CPNS?",
    a: "Tidak. Dengan paket Starter (Rp0), Anda sudah bisa mencari 28.000+ formasi SSCASN, memantau statistik pelamar BKN, mencoba Tryout SKD & SKB gratis, serta memakai Mini-Drill tanpa syarat share ke grup.",
  },
];

export default async function PaketPage() {
  const store = await readBankStore();
  const activeProducts = store.products.filter((p) => p.isActive);
  const enabledCodes = new Set(store.paymentMethods.filter((m) => m.enabled).map((m) => m.code));
  const visibleChannels = SHOWCASE_CHANNELS.filter((c) => enabledCodes.size === 0 || enabledCodes.has(c));

  return (
    <div className="bg-white">
      <div className="container-page pb-24 pt-12 sm:pt-16 lg:pt-20">
        {/* 1. CENTERED SAAS PRICING HEADER (NO BANNER) */}
        <header className="mx-auto max-w-2xl text-center">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-ink/70">
            Paket Belajar CPNS 2026
          </p>
          <h1 className="mt-3 text-[32px] font-bold leading-[1.12] tracking-[-0.035em] text-ink sm:text-[42px]">
            Pilih paket sesuai targetmu.
          </h1>
          <p className="mx-auto mt-3.5 max-w-xl text-[14.5px] leading-relaxed text-slate-500 sm:text-[15.5px]">
            Sekali bayar tanpa langganan ribet. Akses langsung terbuka otomatis setelah pembayaran via QRIS, Virtual
            Account, atau Dompet Digital.
          </p>
        </header>

        {/* 2. PRICING GRID (4 KOLOM CLEAN SAAS) */}
        <section className="mt-12 sm:mt-14" aria-label="Daftar paket belajar">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {/* Starter Gratis */}
            <article className="flex flex-col rounded-[26px] border border-[#E5E7EB] bg-white p-5 transition-colors hover:border-slate-300">
              <div className="px-1 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[16px] font-bold tracking-[-0.02em] text-ink">Starter</h2>
                  <span className="text-[11.5px] font-semibold text-emerald-700">Gratis</span>
                </div>
                <p className="mt-1.5 min-h-[36px] text-[12.5px] leading-snug text-slate-500">
                  Coba langsung formasi, statistik BKN, dan simulasi dasar.
                </p>

                <div className="mt-5">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-[34px] font-bold leading-none tracking-[-0.04em] text-ink tabular-nums">
                      Rp0
                    </span>
                    <span className="text-[12px] font-medium text-slate-400">/ selamanya</span>
                  </div>
                  <p className="mt-1.5 text-[11.5px] text-slate-400">Tanpa syarat share WA</p>
                </div>

                <Link
                  href="/tryout"
                  className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[13px] font-semibold text-ink transition-colors hover:bg-[#F8FAFC]"
                >
                  Mulai Gratis
                </Link>
              </div>

              <div className="mt-5 flex-1 rounded-[18px] bg-[#F7F9FC] p-4">
                <ul className="space-y-2.5 text-[12.5px] leading-snug text-slate-700">
                  {[
                    "Tryout SKD & SKB Diagnostik gratis",
                    "Mini-Drill harian & Buku Salah",
                    "Cari 28.000+ formasi & statistik BKN",
                    "Simpan target formasi di Dashboard",
                  ].map((f) => (
                    <li key={f} className="flex items-start gap-2.5">
                      <Check aria-hidden className="mt-0.5 size-3.5 shrink-0 text-ink" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>

            {/* Paket Berbayar */}
            {activeProducts.map((p) => {
              const highlight = p.tier === "SKD_INTENSIF";
              const features = TIER_FEATURES[p.tier] ?? [p.description];
              const subtitle = TIER_SUBTITLE[p.tier] ?? p.description;
              const savePct =
                p.strikePriceIdr && p.strikePriceIdr > p.priceIdr
                  ? Math.round(((p.strikePriceIdr - p.priceIdr) / p.strikePriceIdr) * 100)
                  : 0;

              return (
                <article
                  key={p.id}
                  className={`flex flex-col rounded-[26px] p-5 transition-all ${
                    highlight
                      ? "border border-[#C7D9F2] bg-gradient-to-b from-[#EFF5FD] via-[#F5F9FF] to-[#EFF5FD] text-ink shadow-[0_20px_50px_-30px_rgba(37,99,235,0.22)] ring-1 ring-[#C7D9F2]/60"
                      : "border border-[#E5E7EB] bg-white text-ink hover:border-slate-300"
                  }`}
                >
                  <div className="px-1 pt-1">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-[16px] font-bold tracking-[-0.02em] text-ink">
                        {p.name}
                      </h2>
                      {highlight ? (
                        <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#DC2626]">
                          Populer
                        </span>
                      ) : (
                        <span className="text-[11.5px] font-medium text-slate-400 tabular-nums">
                          {p.durationDays} hari
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 min-h-[36px] text-[12.5px] leading-snug text-slate-500">
                      {subtitle}
                    </p>

                    <div className="mt-5">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-[34px] font-bold leading-none tracking-[-0.04em] text-ink tabular-nums">
                          Rp{num(p.priceIdr)}
                        </span>
                        <span className="text-[12px] font-medium text-slate-400">
                          / {p.durationDays} hr
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11.5px] text-slate-500 tabular-nums">
                        {p.strikePriceIdr && p.strikePriceIdr > p.priceIdr ? (
                          <>
                            <span className="line-through text-slate-400">Rp{num(p.strikePriceIdr)}</span>
                            {savePct > 0 && (
                              <span className="ml-1.5 font-semibold text-emerald-700">
                                Hemat {savePct}%
                              </span>
                            )}
                          </>
                        ) : (
                          <span>Sekali bayar · Aktivasi instan</span>
                        )}
                      </p>
                    </div>

                    <Link
                      href={`/checkout/${p.slug}`}
                      className={`mt-5 inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold transition-colors ${
                        highlight
                          ? "bg-[#DC2626] text-white shadow-[0_12px_28px_-14px_rgba(220,38,38,0.65)] hover:bg-[#B91C1C]"
                          : "bg-ink text-white hover:bg-ink/85"
                      }`}
                    >
                      Pilih Paket <ArrowRight aria-hidden className="size-3.5" />
                    </Link>
                  </div>

                  <div
                    className={`mt-5 flex-1 rounded-[18px] p-4 ${
                      highlight
                        ? "border border-[#DDE7F6] bg-white text-slate-700"
                        : "bg-[#F7F9FC] text-slate-700"
                    }`}
                  >
                    <ul className="space-y-2.5 text-[12.5px] leading-snug">
                      {features.map((f) => (
                        <li key={f} className="flex items-start gap-2.5">
                          <Check
                            aria-hidden
                            className={`mt-0.5 size-3.5 shrink-0 ${highlight ? "text-[#DC2626]" : "text-ink"}`}
                          />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* 3. JAMINAN & LOGO METODE PEMBAYARAN */}
        <section className="mt-14 rounded-[26px] border border-[#E8EDF4] bg-[#F8FAFC] px-6 py-7 sm:px-8">
          <div className="grid grid-cols-1 gap-6 border-b border-[#E5E9F0] pb-6 md:grid-cols-3">
            <div className="flex items-start gap-3">
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-ink ring-1 ring-slate-200/80">
                <ShieldCheck aria-hidden className="size-4.5 text-emerald-600" />
              </span>
              <div>
                <p className="text-[13.5px] font-semibold text-ink">Sekali bayar, tanpa auto-debit</p>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-slate-500">
                  Tidak ada tagihan berulang. Perpanjang hanya saat kamu butuh.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-ink ring-1 ring-slate-200/80">
                <Zap aria-hidden className="size-4.5 text-[#DC2626]" />
              </span>
              <div>
                <p className="text-[13.5px] font-semibold text-ink">Aktivasi instan 24/7</p>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-slate-500">
                  Seluruh soal & fitur langsung terbuka otomatis begitu lunas.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-ink ring-1 ring-slate-200/80">
                <Lock aria-hidden className="size-4.5 text-ink" />
              </span>
              <div>
                <p className="text-[13.5px] font-semibold text-ink">Transaksi terenkripsi</p>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-slate-500">
                  Gunakan kode promo langsung di halaman checkout yang aman.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col items-center justify-between gap-4 sm:flex-row">
            <p className="text-[12px] font-medium text-slate-500">Didukung pembayaran resmi:</p>
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-end">
              {visibleChannels.map((code) => (
                <PaymentBrandLogo key={code} code={code} className="h-7 w-[68px]" />
              ))}
            </div>
          </div>
        </section>

        {/* 4. FAQ PAKET & PEMBAYARAN */}
        <div className="mt-16 sm:mt-20">
          <PageFaq
            title="Pertanyaan seputar paket & pembayaran"
            subtitle="Ringkasan informasi aktivasi, masa aktif, dan cara upgrade paket belajar."
            items={PAKET_FAQS}
            withJsonLd
          />
        </div>
      </div>
    </div>
  );
}
