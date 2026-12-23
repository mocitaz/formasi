import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Lock, ShieldCheck, Zap } from "lucide-react";
import { PageFaq, type FaqItem } from "@/components/PageFaq";
import { PaymentBrandLogo } from "@/components/PaymentLogos";
import { getCurrentUser } from "@/lib/auth/session";
import { num } from "@/lib/format";
import { SEO_LABEL } from "@/lib/site";
import { readBankStore } from "@/lib/tryout/bank";
import { publicPackages } from "@/lib/tryout/taxonomy";
import { computeUpgradePricing } from "@/lib/tryout/upgrade";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Paket Tryout & Belajar ${SEO_LABEL}`,
  description: `Pilihan paket Tryout CAT CPNS 2026: Starter Gratis, CASN Basic (SKD + SKB), CASN Pro, hingga All-Access CASN. Aktivasi instan via QRIS & Virtual Account.`,
  alternates: { canonical: "/paket" },
};

const TIER_SUBTITLE: Record<string, string> = {
  ECERAN: "Level 1 — Uji kemampuan di paket premium SKD & SKB pilihanmu.",
  SKD_INTENSIF: "Level 2 — Semua SKD terbuka penuh + 4 paket SKB pilihan.",
  ALL_ACCESS: "Level 3 — Akses total seluruh 32 paket SKD & SKB tanpa batas.",
};

function buildTierFeatures(counts: {
  skdFull: number;
  skdDiag: number;
  skbFull: number;
  skbDiag: number;
}): Record<string, string[]> {
  const skdTotal = counts.skdFull + counts.skdDiag;
  const skbTotal = counts.skbFull + counts.skbDiag;
  return {
    ECERAN: [
      "+2 Paket SKD Premium pilihanmu (110 Soal · 100 Menit)",
      "+2 Paket SKB Premium pilihanmu (100 Soal · 90 Menit)",
      "Soal Figural visual opsi gambar A–E & pembahasan TKP 5→1",
      "Ranking Nasional, Rapor permanen & Kartu Skor PNG",
    ],
    SKD_INTENSIF: [
      `Semua ${skdTotal} Paket SKD Full CAT & Diagnostik terbuka penuh`,
      "+4 Paket SKB Premium pilihanmu (100 Soal · 90 Menit)",
      "Buku Salah & evaluasi subtopik tanpa batas",
      "Prediktor Zona Aman Top 3× kuota & Analitik Waktu per Butir",
    ],
    ALL_ACCESS: [
      `Seluruh ${skdTotal} Paket SKD + seluruh ${skbTotal} Paket SKB (32 Paket)`,
      "Akses penuh 13 rumpun SKB 2026 (Auditor, Polhut, Ners, Kebijakan, dll.)",
      "Checklist SKB Non-CAT & Kalkulator Skor 40/60",
      "Masa aktif penuh 1 tahun (365 hari)",
    ],
  };
}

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

function buildPaketFaqs(counts: {
  skdFull: number;
  skbFull: number;
  skdFree: number;
  skbFree: number;
}): FaqItem[] {
  return [
    {
      q: "Apakah paket di Portal CPNS memakai sistem langganan atau sekali bayar?",
      a: "Semua paket di Portal CPNS bersifat sekali bayar tanpa auto-debit dan tanpa perpanjangan otomatis. Kamu hanya membayar satu kali sesuai masa aktif paket yang dipilih.",
    },
    {
      q: "Seberapa cepat paket aktif setelah saya menyelesaikan pembayaran?",
      a: "Akses paket aktif secara otomatis dalam hitungan detik setelah pembayaran melalui QRIS, Virtual Account, atau Dompet Digital terverifikasi oleh sistem.",
    },
    {
      q: "Apa perbedaan CASN Basic, CASN Pro, dan All-Access CASN?",
      a: `CASN Basic (30 hari) membuka +2 paket SKD Premium dan +2 paket SKB Premium pilihanmu di luar paket gratis. CASN Pro (180 hari) membuka seluruh ${counts.skdFull} Tryout SKD Full CAT ditambah +4 paket SKB Premium pilihanmu. Sedangkan All-Access CASN (365 hari) membuka seluruh paket SKD dan seluruh ${counts.skbFull} Tryout SKB Full CAT (100 soal · 90 menit) lintas 13 rumpun jabatan tanpa batas.`,
    },
    {
      q: "Bagaimana cara menggunakan kode promo atau voucher diskon?",
      a: "Klik paket yang diinginkan untuk masuk ke halaman checkout, lalu buka kolom Kode Promo / Voucher di sisi kiri untuk memasukkan kode dan melihat potongan harga secara langsung.",
    },
    {
      q: "Apakah saya harus bayar dulu sebelum bisa mencoba fitur Portal CPNS?",
      a: `Tidak. Dengan paket Starter (Rp0), kamu langsung mendapatkan ${counts.skdFree} Paket Tryout SKD gratis dan ${counts.skbFree} Paket Tryout SKB gratis, mencari 28.000+ formasi SSCASN, memantau statistik pelamar BKN, serta memakai Mini-Drill tanpa syarat share ke grup.`,
    },
  ];
}

export default async function PaketPage() {
  const [store, user] = await Promise.all([readBankStore(), getCurrentUser()]);
  const livePackages = publicPackages(store);
  const skdPkgs = livePackages.filter((p) => p.examType === "SKD");
  const skbPkgs = livePackages.filter((p) => p.examType === "SKB");
  const counts = {
    skdFull: skdPkgs.filter((p) => p.questionIds.length >= 90).length,
    skdDiag: skdPkgs.filter((p) => p.questionIds.length < 90).length,
    skdFree: skdPkgs.filter((p) => p.isFree).length,
    skbFull: skbPkgs.filter((p) => p.questionIds.length >= 90).length,
    skbDiag: skbPkgs.filter((p) => p.questionIds.length < 90).length,
    skbFree: skbPkgs.filter((p) => p.isFree).length,
  };
  const tierFeatures = buildTierFeatures(counts);
  const paketFaqs = buildPaketFaqs(counts);
  const activeProducts = store.products.filter((p) => p.isActive);
  const enabledCodes = new Set(store.paymentMethods.filter((m) => m.enabled).map((m) => m.code));
  const visibleChannels = SHOWCASE_CHANNELS.filter((c) => enabledCodes.size === 0 || enabledCodes.has(c));

  return (
    <div className="bg-white">
      <div className="container-page pb-16 pt-6 sm:pb-24 sm:pt-12 lg:pt-14">
        {/* 1. CENTERED SAAS PRICING HEADER */}
        <header className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
            Paket Belajar CPNS 2026
          </p>
          <h1 className="mt-2 text-[24px] font-extrabold leading-[1.15] tracking-[-0.03em] text-ink sm:text-[38px]">
            Pilih paket sesuai targetmu.
          </h1>
          <p className="mx-auto mt-2.5 max-w-xl text-[13.5px] leading-relaxed text-slate-500 sm:text-[15px]">
            Sekali bayar tanpa langganan ribet. Akses langsung terbuka otomatis setelah pembayaran via QRIS, Virtual
            Account, atau Dompet Digital.
          </p>
        </header>

        {/* 2. PRICING GRID (4 KOLOM CLEAN FLAT HAIRLINE — Mobile tampilkan Populer di urutan pertama) */}
        <section className="mt-7 sm:mt-11" aria-label="Daftar paket belajar">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {/* Starter Gratis */}
            <article className="flex flex-col divide-y divide-slate-100 overflow-hidden rounded-[20px] border border-slate-200/85 bg-white shadow-[0_2px_12px_-6px_rgba(15,23,42,0.05)] transition-colors hover:border-slate-300">
              <div className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[15.5px] font-bold tracking-[-0.02em] text-ink">Starter</h2>
                  <span className="rounded-full bg-[#0D9488] px-2.5 py-0.5 text-[10px] font-bold text-white">Gratis</span>
                </div>
                <p className="mt-1.5 text-[12.5px] leading-snug text-slate-500 sm:min-h-[36px]">
                  Coba langsung formasi, statistik BKN, dan simulasi dasar.
                </p>

                <div className="mt-4">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-[28px] font-extrabold leading-none tracking-[-0.04em] text-ink tabular-nums sm:text-[32px]">
                      Rp0
                    </span>
                    <span className="text-[12px] font-medium text-slate-400">/ selamanya</span>
                  </div>
                  <p className="mt-1.5 text-[11.5px] text-slate-400">Tanpa syarat share WA</p>
                </div>

                <Link
                  href="/tryout"
                  className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-xl border border-slate-200/90 bg-white text-[13px] font-semibold text-ink transition-colors hover:border-slate-300 hover:bg-[#FAFAFB]"
                >
                  Mulai Gratis
                </Link>
              </div>

              <div className="flex-1 bg-[#FAFBFD] p-5">
                <ul className="space-y-2.5 text-[12.5px] leading-snug text-slate-600">
                  {[
                    `${counts.skdFree} Tryout SKD gratis & ${counts.skbFree} Tryout SKB gratis`,
                    "Buku Salah & evaluasi subtopik",
                    "Cari 28.000+ formasi & statistik BKN",
                    "Simpan target formasi di Dashboard",
                  ].map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check aria-hidden className="mt-0.5 size-3.5 shrink-0 text-slate-500" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>

            {/* Paket Berbayar */}
            {activeProducts.map((p) => {
              const upgrade = computeUpgradePricing(user?.activeTier, p, store.products);
              const highlight = upgrade.isUpgrade ? p.tier === "SKD_INTENSIF" || user?.activeTier === "SKD_INTENSIF" : p.tier === "SKD_INTENSIF";
              const features = tierFeatures[p.tier] ?? [p.description];
              const subtitle = TIER_SUBTITLE[p.tier] ?? p.description;
              const displayPrice = upgrade.isUpgrade ? upgrade.finalPriceIdr : p.priceIdr;
              const strikePrice = upgrade.isUpgrade ? p.priceIdr : p.strikePriceIdr;
              const savePct =
                strikePrice && strikePrice > displayPrice
                  ? Math.round(((strikePrice - displayPrice) / strikePrice) * 100)
                  : 0;

              return (
                <article
                  key={p.id}
                  className={`flex flex-col divide-y divide-slate-100 overflow-hidden rounded-[20px] transition-colors ${
                    highlight
                      ? "order-first border border-maroon-100 bg-gradient-to-b from-[#F4F8FF] via-white to-white text-ink shadow-[0_14px_36px_-22px_rgba(166,51,60,0.22)] md:order-none"
                      : "border border-slate-200/85 bg-white text-ink shadow-[0_2px_12px_-6px_rgba(15,23,42,0.05)] hover:border-slate-300"
                  }`}
                >
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-[15.5px] font-bold tracking-[-0.02em] text-ink">
                        {p.name}
                      </h2>
                      {upgrade.isUpgrade ? (
                        <span className="rounded-full bg-[#0D9488] px-2.5 py-0.5 text-[10px] font-bold text-white">
                          Harga Upgrade
                        </span>
                      ) : upgrade.isCurrentTier ? (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-ink">
                          Paket Aktif
                        </span>
                      ) : highlight ? (
                        <span className="rounded-full bg-maroon-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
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

                    <div className="mt-4">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-[28px] font-extrabold leading-none tracking-[-0.04em] text-ink tabular-nums sm:text-[32px]">
                          Rp{num(displayPrice)}
                        </span>
                        <span className="text-[12px] font-medium text-slate-400">
                          / {p.durationDays} hr
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11.5px] text-slate-500 tabular-nums">
                        {upgrade.isUpgrade ? (
                          <>
                            <span className="line-through text-slate-400">Rp{num(p.priceIdr)}</span>
                            <span className="ml-1.5 font-semibold text-[#0F766E]">
                              Potongan Rp{num(upgrade.creditIdr)} ({upgrade.fromTierName})
                            </span>
                          </>
                        ) : strikePrice && strikePrice > displayPrice ? (
                          <>
                            <span className="line-through text-slate-400">Rp{num(strikePrice)}</span>
                            {savePct > 0 && (
                              <span className="ml-1.5 font-semibold text-[#0F766E]">
                                Hemat {savePct}%
                              </span>
                            )}
                          </>
                        ) : (
                          <span>Sekali bayar · Aktivasi instan</span>
                        )}
                      </p>
                    </div>

                    {upgrade.isCurrentOrLower ? (
                      <Link
                        href="/dashboard"
                        className="mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white text-[13px] font-semibold text-ink transition-colors hover:bg-[#FAFAFB]"
                      >
                        {upgrade.isCurrentTier ? "Paket Aktifmu · Dashboard" : "Sudah Termasuk"}
                      </Link>
                    ) : (
                      <Link
                        href={`/checkout/${p.slug}`}
                        className={`mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-[13px] font-semibold transition-colors ${
                          highlight || upgrade.isUpgrade
                            ? "bg-maroon-600 text-white hover:bg-maroon-700"
                            : "bg-maroon-600 text-white hover:bg-maroon-700"
                        }`}
                      >
                        {upgrade.isUpgrade ? "Upgrade Sekarang" : "Pilih Paket"}{" "}
                        <ArrowRight aria-hidden className="size-3.5" />
                      </Link>
                    )}
                  </div>

                  <div className={`flex-1 p-5 ${highlight ? "bg-white" : "bg-[#FAFBFD]"}`}>
                    <ul className="space-y-2.5 text-[12.5px] leading-snug text-slate-600">
                      {features.map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <Check
                            aria-hidden
                            className={`mt-0.5 size-3.5 shrink-0 ${highlight ? "text-maroon-600" : "text-slate-500"}`}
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
        <section className="mt-10 overflow-hidden rounded-[20px] border border-slate-200/85 bg-white shadow-[0_2px_12px_-6px_rgba(15,23,42,0.05)]">
          <div className="grid grid-cols-1 divide-y divide-slate-100 md:grid-cols-3 md:divide-x md:divide-y-0">
            <div className="flex items-start gap-3 p-5">
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-[#0D9488]">
                <ShieldCheck aria-hidden className="size-4" />
              </span>
              <div>
                <p className="text-[13px] font-bold text-ink">Sekali bayar, tanpa auto-debit</p>
                <p className="mt-0.5 text-[12px] leading-relaxed text-slate-500">
                  Tidak ada tagihan berulang. Perpanjang hanya saat kamu butuh.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-5">
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl bg-maroon-50 text-maroon-600">
                <Zap aria-hidden className="size-4" />
              </span>
              <div>
                <p className="text-[13px] font-bold text-ink">Aktivasi instan 24/7</p>
                <p className="mt-0.5 text-[12px] leading-relaxed text-slate-500">
                  Seluruh soal &amp; fitur langsung terbuka otomatis begitu lunas.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-5">
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-ink">
                <Lock aria-hidden className="size-4" />
              </span>
              <div>
                <p className="text-[13px] font-bold text-ink">Transaksi terenkripsi</p>
                <p className="mt-0.5 text-[12px] leading-relaxed text-slate-500">
                  Gunakan kode promo langsung di halaman checkout yang aman.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 bg-[#FAFBFD] px-5 py-4 sm:flex-row">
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
            items={paketFaqs}
            withJsonLd
          />
        </div>
      </div>
    </div>
  );
}
