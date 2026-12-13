import Link from "next/link";
import { Logo } from "./Logo";
import { SSCASN_URL } from "@/lib/site";

const MAIN_LINKS = [
  { href: "/tryout", label: "Tryout" },
  { href: "/latihan", label: "Latihan" },
  { href: "/cari", label: "Formasi" },
  { href: "/informasi", label: "Informasi" },
  { href: "/panduan", label: "Panduan" },
  { href: "/sanggah", label: "Bantuan Sanggah" },
  { href: "/statistik", label: "Statistik" },
  { href: "/paket", label: "Paket" },
  { href: "/faq", label: "FAQ" },
];

export function Footer() {
  return (
    <footer className="mt-14 border-t border-line/70 bg-surface/60">
      <div className="container-page py-8 text-[13px] text-muted">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <Logo size="sm" />
            <span className="hidden text-line sm:inline">|</span>
            <span className="text-[12.5px] text-muted">Platform Belajar &amp; Simulasi CAT CPNS 2026</span>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-4 gap-y-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-x-5 sm:gap-y-2">
            {MAIN_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="transition-colors hover:text-ink">
                {l.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-6 flex flex-col gap-2 border-t border-line/70 pt-5 text-[12px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            Platform independen, bukan situs resmi BKN atau instansi pemerintah. Pendaftaran CPNS hanya di{" "}
            <a href={SSCASN_URL} className="font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-ink" rel="noopener">
              sscasn.bkn.go.id
            </a>
            .
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link href="/syarat-ketentuan" className="transition-colors hover:text-ink">
              Syarat &amp; Ketentuan
            </Link>
            <Link href="/privasi" className="transition-colors hover:text-ink">
              Privasi
            </Link>
            <Link href="/tentang" className="transition-colors hover:text-ink">
              Tentang
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
