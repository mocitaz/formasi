import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { PageFaq, type FaqItem } from "@/components/PageFaq";
import { PaymentBrandLogo } from "@/components/PaymentLogos";
import { getCurrentUser } from "@/lib/auth/session";
import { num } from "@/lib/format";
import { SEO_LABEL } from "@/lib/site";
import { readBankStore } from "@/lib/tryout/bank";
import { publicPackages } from "@/lib/tryout/taxonomy";
import { FITUR_SEMUA_PAKET, premiumCounts, tierFeatures, type PremiumCounts } from "@/lib/tryout/offer";
import { firstBuyDiscount } from "@/lib/tryout/orders";
import { computeUpgradePricing } from "@/lib/tryout/upgrade";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Paket Tryout & Belajar ${SEO_LABEL}`,
  description: `Pilihan paket Tryout CAT CPNS 2026: Starter Gratis, CASN Basic (SKD + SKB), CASN Pro, hingga All-Access CASN. Aktivasi instan via QRIS & Virtual Account.`,
  alternates: { canonical: "/paket" },
};

type Counts = { skdFree: number; skbFree: number; premium: PremiumCounts };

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

function buildPaketFaqs(counts: Counts): FaqItem[] {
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
      a: `CASN Basic (30 hari) membuka 2 tryout SKD premium dan 2 tryout SKB premium pilihanmu di luar yang gratis. CASN Pro (180 hari) membuka semua ${counts.premium.skd} tryout SKD premium ditambah 4 tryout SKB premium pilihanmu. Sedangkan All-Access CASN (365 hari) membuka semua ${counts.premium.skd} tryout SKD premium dan semua ${counts.premium.skb} tryout SKB premium. ${FITUR_SEMUA_PAKET}`,
    },
    {
      q: "Bagaimana cara menggunakan kode promo atau voucher diskon?",
      a: "Pilih paket untuk masuk ke halaman checkout, lalu ketuk Punya kode promo dan masukkan kodenya. Kalau ada diskon pembelian pertama, potongannya langsung terpasang.",
    },
    {
      q: "Apakah saya harus bayar dulu sebelum bisa mencoba fitur Portal CPNS?",
      a: `Tidak. Dengan paket Starter (Rp0), kamu langsung mendapatkan ${counts.skdFree} Paket Tryout SKD gratis dan ${counts.skbFree} Paket Tryout SKB gratis, mencari 28.000+ formasi SSCASN, serta memantau statistik pelamar BKN, tanpa syarat share ke grup.`,
    },
  ];
}

export default async function PaketPage() {
  const [store, user] = await Promise.all([readBankStore(), getCurrentUser()]);
  const livePackages = publicPackages(store);
  const free = livePackages.filter((p) => p.isFree);
  const counts: Counts = {
    skdFree: free.filter((p) => p.examType === "SKD").length,
    skbFree: free.filter((p) => p.examType === "SKB").length,
    premium: premiumCounts(livePackages),
  };
  const paketFaqs = buildPaketFaqs(counts);
  const activeProducts = store.products.filter((p) => p.isActive);
  const enabledCodes = new Set(store.paymentMethods.filter((m) => m.enabled).map((m) => m.code));
  const discount = user && activeProducts.length > 0 ? await firstBuyDiscount(user, Math.min(...activeProducts.map((p) => p.priceIdr))) : null;
  const visibleChannels = SHOWCASE_CHANNELS.filter((c) => enabledCodes.size === 0 || enabledCodes.has(c));

  return (
    <div className="bg-white">
      <div className="container-page space-y-14 pt-8 pb-16 sm:pt-14">
        <header className="mx-auto max-w-xl text-center max-md:mb-8 md:mb-10">
          <h1 className="text-[24px] leading-tight font-semibold tracking-tight text-ink sm:text-[32px]">Pilih paket sesuai targetmu</h1>
          <p className="mt-2.5 text-[13.5px] leading-relaxed text-slate-500 sm:text-[14.5px]">
            Sekali bayar, tanpa langganan. Paket terbuka otomatis setelah pembayaran lunas.
            {discount && <strong className="mt-1 block font-semibold text-maroon-700">{discount.label} terpasang otomatis di checkout.</strong>}
          </p>
        </header>

        <section aria-label="Daftar paket belajar" className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Paket
            nama="Starter"
            harga="Rp0"
            masa="Selamanya"
            fitur={[
              `${counts.skdFree} paket SKD gratis`,
              `${counts.skbFree} paket SKB gratis`,
            ]}
            href="/tryout"
            aksi="Mulai gratis"
          />
          {activeProducts.map((p) => {
            const upgrade = computeUpgradePricing(user?.activeTier, p, store.products);
            const bisaDibeli = !upgrade.isCurrentOrLower;
            // Satu paket saja yang ditonjolkan: CASN Pro, atau tingkat berikutnya bagi pemilik CASN Pro
            const utama = bisaDibeli && (p.tier === "SKD_INTENSIF" || user?.activeTier === "SKD_INTENSIF");
            const harga = upgrade.isUpgrade ? upgrade.finalPriceIdr : p.priceIdr;
            const coret = upgrade.isUpgrade ? p.priceIdr : p.strikePriceIdr;
            const hemat = coret && coret > harga ? Math.round(((coret - harga) / coret) * 100) : 0;
            return (
              <Paket
                key={p.id}
                nama={p.name}
                label={upgrade.isCurrentTier ? "Paket aktif" : upgrade.isUpgrade ? "Harga upgrade" : utama ? "Populer" : undefined}
                aktif={upgrade.isCurrentTier}
                utama={utama}
                harga={`Rp${num(harga)}`}
                masa={`${p.durationDays} hari`}
                coret={hemat > 0 && coret ? `Rp${num(coret)}` : undefined}
                potongan={upgrade.isUpgrade ? `Potongan Rp${num(upgrade.creditIdr)}` : hemat > 0 ? `Hemat ${hemat}%` : undefined}
                fitur={tierFeatures(p.tier, counts.premium)}
                href={bisaDibeli ? `/checkout/${p.slug}` : "/dashboard"}
                aksi={upgrade.isCurrentTier ? "Buka dashboard" : bisaDibeli ? (upgrade.isUpgrade ? "Upgrade" : "Pilih paket") : "Sudah termasuk"}
              />
            );
          })}
        </section>

        <p className="text-center text-[13px] leading-relaxed text-slate-500">{FITUR_SEMUA_PAKET}</p>

        <section className="flex flex-col gap-5 border-y border-slate-200 py-7 md:flex-row md:items-center md:justify-between md:gap-10">
          <div>
            <h2 className="text-[16px] font-semibold tracking-tight text-ink">Metode pembayaran</h2>
            <p className="mt-1 text-[13px] text-slate-500">Punya kode promo? Masukkan di halaman checkout.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 md:justify-end">
            {visibleChannels.map((code) => <PaymentBrandLogo key={code} code={code} className="h-7 w-[68px]" />)}
          </div>
        </section>

        <PageFaq plain title="Pertanyaan umum" items={paketFaqs} withJsonLd />
      </div>
    </div>
  );
}

function Paket({ nama, label, aktif = false, utama = false, harga, masa, coret, potongan, fitur, href, aksi }: {
  nama: string;
  label?: string;
  aktif?: boolean;
  /** Paket yang ditonjolkan: bingkai dan tombol maroon, dan urutan pertama di HP. */
  utama?: boolean;
  harga: string;
  masa: string;
  coret?: string;
  potongan?: string;
  fitur: string[];
  href: string;
  aksi: string;
}) {
  return (
    <article className={`flex flex-col rounded-2xl border bg-white p-6 ${utama ? "border-maroon-600 max-md:order-first" : "border-slate-200"}`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[15px] font-semibold tracking-tight text-ink">{nama}</h2>
        {label && <span className={`shrink-0 text-[12px] font-semibold ${aktif ? "text-emerald-700" : "text-maroon-700"}`}>{label}</span>}
      </div>
      <p className="mt-5 text-[28px] leading-none font-semibold tracking-tight text-ink tabular-nums">{harga}</p>
      <p className="mt-2 text-[12.5px] text-slate-500">{masa}</p>
      {/* Tinggi tetap supaya tombol keempat paket sejajar */}
      <p className="mt-1 text-[12.5px] text-slate-500 tabular-nums md:min-h-5">
        {coret && <s className="mr-2 text-slate-400">{coret}</s>}
        {potongan}
      </p>
      <Link href={href}
        className={`mt-5 flex h-11 items-center justify-center rounded-full text-sm font-medium transition-colors ${
          utama ? "bg-maroon-600 text-white hover:bg-maroon-700" : "border border-slate-300 text-ink hover:bg-slate-50"
        }`}>
        {aksi}
      </Link>
      <ul className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-[13px] leading-snug text-slate-600">
        {fitur.map((f) => (
          <li key={f} className="flex items-start gap-2.5">
            <Check aria-hidden className="mt-0.5 size-3.5 shrink-0 text-slate-400" />
            <span>{f}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
