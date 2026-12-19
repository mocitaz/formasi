import Link from "next/link";
import { Logo } from "./Logo";
import { SSCASN_URL } from "@/lib/site";

const MAIN_LINKS = [
  { href: "/tryout", label: "Tryout" },
  // { href: "/latihan", label: "Latihan" }, // Disembunyikan sementara
  { href: "/cari", label: "Formasi" },
  { href: "/padanan", label: "Padanan" },
  { href: "/informasi", label: "Informasi" },
  { href: "/statistik", label: "Statistik" },
  { href: "/panduan", label: "Panduan" },
  { href: "/paket", label: "Paket" },
  { href: "/faq", label: "FAQ" },
];

export function Footer() {
  return (
    <footer className="relative mt-16 overflow-hidden border-t border-slate-200/70 bg-[#F4F8FF]">
      {/* Latar gradien biru langit penuh sampai bawah tanpa terpotong */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(75% 90% at 50% 100%, rgba(37, 99, 235, 0.22) 0%, rgba(147, 197, 253, 0.26) 44%, rgba(239, 246, 255, 0.72) 76%, rgba(255, 255, 255, 0.96) 100%)",
        }}
      />

      {/* Konten Utama Atas */}
      <div className="container-page relative z-10 pb-10 pt-14 sm:pb-12 sm:pt-16">
        <div className="flex flex-col justify-between gap-10 lg:flex-row lg:items-start">
          {/* Kiri: Logo, deskripsi singkat & pill sosial */}
          <div className="max-w-sm">
            <Link href="/" aria-label="Portal CPNS, beranda" className="inline-flex">
              <Logo />
            </Link>
            <p className="mt-4 text-[13.5px] leading-relaxed text-slate-600">
              <strong className="font-semibold text-ink">PortalCPNS</strong> (portalcpns.com) adalah platform belajar independen untuk riset formasi SSCASN, pantauan statistik pelamar BKN, dan simulasi CAT CPNS 2026.
            </p>

            {/* Tombol Pill Sosial (ala referensi, light mode) */}
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <a
                href="https://instagram.com/dariportalcpns"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram @dariportalcpns"
                className="inline-flex h-9 items-center gap-2 rounded-full border border-slate-300/80 bg-white/80 px-4 text-[12.5px] font-medium text-ink backdrop-blur-sm transition-all hover:border-ink hover:bg-white"
              >
                <svg className="size-3.5 text-[#DC2626]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
                <span>Instagram</span>
              </a>

              <a
                href="https://www.threads.com/@dariportalcpns"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Threads @dariportalcpns"
                className="inline-flex h-9 items-center gap-2 rounded-full border border-slate-300/80 bg-white/80 px-4 text-[12.5px] font-medium text-ink backdrop-blur-sm transition-all hover:border-ink hover:bg-white"
              >
                <svg className="size-3.5 text-ink" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M19 12a7 7 0 1 0-2.6 5.45" />
                  <path d="M15.5 11.5c0-2.2-1.4-3.5-3.5-3.5-1.8 0-3.1.9-3.5 2.3" />
                  <path d="M15.5 11.5v2.2c0 1.4.8 2.3 2 2.3 1.4 0 2.5-1.4 2.5-3.8 0-4.6-3.3-8.2-8-8.2-4.6 0-8 3.6-8 8.2 0 4.6 3.4 8.2 8.2 8.2 2.2 0 4.2-.7 5.6-1.9" />
                  <path d="M15.5 12.4c-.7-.5-1.7-.8-2.8-.8-2 0-3.4.9-3.4 2.3 0 1.3 1.1 2.2 2.7 2.2 2 0 3.5-1.3 3.5-3.7Z" />
                </svg>
                <span>Threads</span>
              </a>
            </div>
          </div>

          {/* Kanan: Navigasi Ringkas */}
          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-[13.5px] font-medium text-slate-600 sm:flex sm:flex-wrap sm:items-center sm:gap-x-6 sm:gap-y-2 lg:pt-2"
          >
            {MAIN_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                prefetch={false}
                className="transition-colors hover:text-ink"
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>

      {/* Bar Bawah Legal (Menyatu dengan Latar Biru Penuh) */}
      <div className="relative z-10 pb-8">
        <div className="container-page">
          <div className="flex flex-col gap-3 border-t border-slate-300/60 pt-6 text-[12px] text-slate-600 sm:flex-row sm:items-center sm:justify-between">
            <p>
              &copy; 2026 Portal CPNS. Platform independen, bukan situs resmi BKN. Pendaftaran hanya di{" "}
              <a
                href={SSCASN_URL}
                className="font-medium text-ink underline decoration-slate-300 underline-offset-4 hover:decoration-ink"
                rel="noopener"
              >
                sscasn.bkn.go.id
              </a>
              .
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
              <Link href="/sanggah" prefetch={false} className="transition-colors hover:text-ink">
                Bantuan Sanggah
              </Link>
              <Link href="/syarat-ketentuan" prefetch={false} className="transition-colors hover:text-ink">
                Syarat &amp; Ketentuan
              </Link>
              <Link href="/privasi" prefetch={false} className="transition-colors hover:text-ink">
                Privasi
              </Link>
              <Link href="/tentang" prefetch={false} className="transition-colors hover:text-ink">
                Tentang
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
