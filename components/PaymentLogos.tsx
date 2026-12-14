"use client";

type BrandAsset = {
  src: string;
  alt: string;
  pad?: string;
};

const PAYMENT_BRANDS: Record<string, BrandAsset> = {
  QRIS: { src: "/payments/qris.svg", alt: "QRIS", pad: "px-2 py-1" },
  BCA: { src: "/payments/bca.svg", alt: "Bank BCA", pad: "px-2.5 py-1.5" },
  MANDIRI: { src: "/payments/mandiri.svg", alt: "Bank Mandiri", pad: "px-2 py-1" },
  BRI: { src: "/payments/bri.svg", alt: "Bank BRI", pad: "px-2.5 py-1.5" },
  BNI: { src: "/payments/bni.svg", alt: "Bank BNI", pad: "px-2.5 py-1.5" },
  BSI: { src: "/payments/bsi.svg", alt: "Bank Syariah Indonesia", pad: "px-2 py-1" },
  PERMATA: { src: "/payments/permata.svg", alt: "PermataBank", pad: "px-2 py-1.5" },
  CIMB: { src: "/payments/cimb.svg", alt: "CIMB Niaga", pad: "px-2 py-1.5" },
  MAYBANK: { src: "/payments/maybank.png", alt: "Maybank", pad: "px-2 py-1.5" },
  ATM_BERSAMA: { src: "/payments/atm_bersama.png", alt: "ATM Bersama", pad: "px-2 py-1" },
  GOPAY: { src: "/payments/gopay.svg", alt: "GoPay", pad: "px-2 py-1.5" },
  DANA: { src: "/payments/dana.svg", alt: "DANA", pad: "px-2 py-1.5" },
  OVO: { src: "/payments/ovo.svg", alt: "OVO", pad: "px-3 py-1.5" },
  SHOPEE: { src: "/payments/shopeepay.svg", alt: "ShopeePay", pad: "px-2 py-1.5" },
  SHOPEEPAY: { src: "/payments/shopeepay.svg", alt: "ShopeePay", pad: "px-2 py-1.5" },
  LINKAJA: { src: "/payments/linkaja.svg", alt: "LinkAja", pad: "px-2 py-1" },
};

/**
 * Official brand marks for Indonesian payment channels (QRIS, 9 VA banks, 5 E-Wallets),
 * hosted locally in `/public/payments/` for instant load and zero external hotlink failures.
 */
export function PaymentBrandLogo({
  code,
  className = "h-7 w-[68px]",
}: {
  code: string;
  className?: string;
}) {
  const key = code.toUpperCase().replace(/^(VA_|EWALLET_)/, "");
  const brand = PAYMENT_BRANDS[key];

  if (!brand) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-lg border border-slate-200/90 bg-white px-2 text-[10.5px] font-bold tracking-tight text-slate-700 ${className}`}
      >
        {key.slice(0, 9)}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center overflow-hidden rounded-lg border border-[#E5E9F0] bg-white ${brand.pad ?? "px-2 py-1"} ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={brand.src}
        alt={brand.alt}
        loading="lazy"
        decoding="async"
        className="max-h-full max-w-full object-contain"
      />
    </span>
  );
}
