import Link from "next/link";
import { Logo } from "./Logo";

const NAV = [
  { href: "/cari", label: "Cari formasi" },
  { href: "/jurusan", label: "Jurusan" },
  { href: "/terbaru", label: "Terbaru" },
  { href: "/status", label: "Status" },
];

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur-[2px]">
      <div className="container-page flex h-14 items-center justify-between gap-4">
        <Link href="/" aria-label="Formasi, beranda" className="shrink-0 rounded-md">
          <Logo />
        </Link>
        <nav aria-label="Utama" className="-mr-2 overflow-x-auto">
          <ul className="flex items-center gap-1 text-sm text-muted">
            {NAV.map((n) => (
              <li key={n.href} className={n.href === "/status" ? "hidden sm:block" : undefined}>
                <Link href={n.href} className="block whitespace-nowrap rounded-md px-2 py-1.5 hover:bg-surface hover:text-ink">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
