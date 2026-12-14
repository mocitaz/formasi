import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, CreditCard, HelpCircle, Play, ShieldCheck } from "lucide-react";
import { PageBanner } from "@/components/PageBanner";
import { Breadcrumbs } from "@/components/ui";
import { num } from "@/lib/format";
import { SEO_LABEL } from "@/lib/site";
import { readBankStore } from "@/lib/tryout/bank";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Paket Tryout & Belajar ${SEO_LABEL}`,
  description: `Pilihan paket Tryout CAT CPNS 2026: Starter Gratis, Tiket Tryout Nasional, SKD Intensif, hingga All-Access CASN. Aktivasi instan via QRIS & Virtual Account.`,
  alternates: { canonical: "/paket" },
};

const TIER_FEATURES: Record<string, string[]> = {
  ECERAN: [
    "1× Tiket Tryout Nasional SKD (110 Soal · 100 Menit)",
    "Ranking Nasional & Instansi (Tie-Breaker BKN)",
    "Pembahasan lengkap TKP 5→1 & Trik TIU",
    "Rapor permanen & Kartu Skor formal PNG",
  ],
  SKD_INTENSIF: [
    "Semua 8 Tryout SKD Full CAT (termasuk 3× Tryout Nasional) + 1 Diagnostik",
    "Mini-Drill & Buku Salah tanpa batas",
    "Prediktor Zona Aman Top 3× kuota BKN",
    "Radar Kelemahan & Analitik Waktu per Butir",
  ],
  ALL_ACCESS: [
    "Seluruh fitur paket SKD Intensif (8 Tryout SKD Full CAT)",
    "8 Tryout SKB Spesialis per Rumpun (Hukum, Keuangan, Statistika, TI/Siber, Kehutanan, Imigrasi, Kesehatan, Pendidikan)",
    "Checklist SKB Non-CAT & Kalkulator Nilai Akhir 40/60",
    "Masa aktif 1 tahun penuh (365 hari)",
  ],
};

export default async function PaketPage() {
  const store = await readBankStore();
  const activeProducts = store.products.filter((p) => p.isActive);
  const enabledMethods = store.paymentMethods.filter((m) => m.enabled);

  return (
    <div className="bg-white">
      {/* 1. BANNER FULL-BLEED SELARAS LANDING PAGE */}
      <PageBanner
        fullBleed
        hidePortrait
        eyebrow={<Breadcrumbs items={[{ label: "Paket Belajar" }]} />}
        title="Paket Belajar 2026."
        desc="Sekali bayar tanpa langganan ribet. Aktivasi otomatis via QRIS, Virtual Account, atau E-Wallet."
        card={{
          icon: <CreditCard aria-hidden className="size-5" />,
          iconClass: "bg-emerald-500",
          title: "Aktivasi Instan",
          tag: "QRIS · VA · E-Wallet",
          tagClass: "text-emerald-700",
          foot: [
            <>Sekali bayar</>,
            <>Tanpa auto-debit</>,
          ],
        }}
        card2={{
          icon: <ShieldCheck aria-hidden className="size-4" />,
          iconClass: "bg-ink",
          title: "100% Transparan",
          tag: "Tanpa biaya tersembunyi",
          tagClass: "text-emerald-700",
        }}
      >
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/tryout"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
          >
            <Play aria-hidden className="size-3.5 fill-current" />
            Coba Gratis Dulu
          </Link>
          <Link
            href="/faq"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3.5 text-[12.5px] font-medium text-ink shadow-xs ring-1 ring-ink/10 transition-colors hover:bg-[#F5F5F7]"
          >
            <HelpCircle aria-hidden className="size-3.5 text-muted" />
            FAQ Pembayaran
          </Link>
        </div>
      </PageBanner>

      <div className="container-page space-y-8 pb-24 pt-8">
      {/* 2. PILIHAN PAKET (4 Kolom Clean White) */}
      <section>
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 px-0.5">
          <div>
            <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-ink">Pilih Paket Sesuai Targetmu</h2>
            <p className="mt-0.5 text-[12.5px] text-muted">Mulai gratis, upgrade kapan saja saat siap simulasi penuh.</p>
          </div>
          <span className="text-[12px] text-muted">Gunakan kode promo di halaman checkout</span>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          {/* Starter Gratis */}
          <article className="flex flex-col justify-between rounded-[24px] border border-[#EDEDF0] bg-white p-6 transition-colors hover:border-[#D8D8DF]">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[16px] font-semibold tracking-[-0.02em] text-ink">Starter</h3>
                <span className="rounded-lg bg-[#F5F5F7] px-2.5 py-0.5 text-[11px] font-semibold text-muted">
                  Gratis
                </span>
              </div>

              <div className="mt-4">
                <span className="text-[30px] font-semibold leading-none tracking-[-0.04em] text-ink tabular-nums">
                  Rp0
                </span>
                <p className="mt-1.5 text-[12px] text-muted">Selamanya · Tanpa share WA</p>
              </div>

              <ul className="mt-5 space-y-2.5 border-t border-[#F0F0F3] pt-4 text-[13px] text-ink/90">
                {[
                  "Tryout SKD & SKB Diagnostik gratis",
                  "Mini-Drill & Buku Salah",
                  "Cari Formasi & Statistik BKN penuh",
                  "Target Formasi di Dashboard",
                ].map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              href="/tryout"
              className="mt-6 inline-flex h-10 w-full items-center justify-center rounded-xl bg-[#F5F5F7] text-[13px] font-semibold text-ink transition-colors hover:bg-[#EDEDF0]"
            >
              Mulai Gratis
            </Link>
          </article>

          {/* Paket Berbayar */}
          {activeProducts.map((p) => {
            const highlight = p.tier === "SKD_INTENSIF";
            const features = TIER_FEATURES[p.tier] ?? [p.description];
            const savePct =
              p.strikePriceIdr && p.strikePriceIdr > p.priceIdr
                ? Math.round(((p.strikePriceIdr - p.priceIdr) / p.strikePriceIdr) * 100)
                : 0;

            return (
              <article
                key={p.id}
                className={`flex flex-col justify-between rounded-[24px] bg-white p-6 transition-all duration-200 ${
                  highlight
                    ? "border border-[#DC2626] ring-1 ring-[#DC2626]/15"
                    : "border border-[#EDEDF0] hover:border-[#D8D8DF]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[16px] font-semibold tracking-[-0.02em] text-ink">{p.name}</h3>
                    <span
                      className={`rounded-lg px-2.5 py-0.5 text-[11px] font-semibold ${
                        highlight ? "bg-red-50 text-[#DC2626]" : "bg-[#F5F5F7] text-muted"
                      }`}
                    >
                      {highlight ? "Populer" : `${p.durationDays} hari`}
                    </span>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-baseline gap-2">
                      <span className="text-[30px] font-semibold leading-none tracking-[-0.04em] text-ink tabular-nums">
                        Rp{num(p.priceIdr)}
                      </span>
                      {savePct > 0 && (
                        <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10.5px] font-bold text-emerald-700">
                          -{savePct}%
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-[12px] text-muted tabular-nums">
                      {p.strikePriceIdr && p.strikePriceIdr > p.priceIdr ? (
                        <>
                          <span className="line-through">Rp{num(p.strikePriceIdr)}</span> ·{" "}
                        </>
                      ) : null}
                      Aktif {p.durationDays} hari
                    </p>
                  </div>

                  <ul className="mt-5 space-y-2.5 border-t border-[#F0F0F3] pt-4 text-[13px] text-ink/90">
                    {features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={`/checkout/${p.slug}`}
                  className={`mt-6 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-[13px] font-semibold transition-colors ${
                    highlight
                      ? "bg-[#DC2626] text-white hover:bg-[#B91C1C]"
                      : "bg-ink text-white hover:bg-ink/85"
                  }`}
                >
                  Pilih Paket <ArrowRight aria-hidden className="size-3.5" />
                </Link>
              </article>
            );
          })}
        </div>
      </section>

      {/* 3. METODE BAYAR & JAMINAN (Tray lembut #F5F5F7) */}
      <section className="rounded-[26px] bg-[#F5F5F7] p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-2xl bg-white p-5">
            <p className="text-[13.5px] font-semibold text-ink">Sekali Bayar · Tanpa Auto-Debit</p>
            <p className="mt-1 text-[12.5px] text-muted">Tidak ada tagihan berulang. Perpanjang hanya saat dibutuhkan.</p>
          </div>
          <div className="rounded-2xl bg-white p-5">
            <p className="text-[13.5px] font-semibold text-ink">Aktivasi Instan Otomatis</p>
            <p className="mt-1 text-[12.5px] text-muted">Akses paket langsung terbuka di Dashboard begitu lunas.</p>
          </div>
          <div className="rounded-2xl bg-white p-5">
            <p className="text-[13.5px] font-semibold text-ink">Metode Pembayaran Lengkap</p>
            <p className="mt-1 text-[12.5px] text-muted">
              {enabledMethods.map((m) => m.code.replace("VA_", "VA ").replace("EWALLET_", "")).join(" · ")}
            </p>
          </div>
        </div>
      </section>
      </div>
    </div>
  );
}
