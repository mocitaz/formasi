import Link from "next/link";
import { Logo } from "./Logo";
import { SSCASN_URL } from "@/lib/site";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line bg-surface">
      <div className="container-page grid gap-6 py-8 text-sm text-muted md:grid-cols-[1fr_auto]">
        <div className="space-y-3">
          <Logo size="sm" />
          <p className="max-w-xl text-ink">
            Situs independen, bukan milik BKN. Data:{" "}
            <a href="https://sscasn.bkn.go.id/daftar-formasi/" className="underline underline-offset-2 hover:text-primary" rel="noopener">
              SSCASN BKN
            </a>
            . Pendaftaran resmi hanya di{" "}
            <a href={SSCASN_URL} className="font-medium underline underline-offset-2 hover:text-primary" rel="noopener">
              sscasn.bkn.go.id
            </a>
            .
          </p>
          <p>Formasi tidak menerima pendaftaran dan tidak memungut biaya apa pun.</p>
        </div>
        <ul className="grid grid-cols-2 gap-x-8 gap-y-2 self-start sm:grid-cols-3 md:grid-cols-2">
          <li>
            <Link href="/jurusan" className="hover:text-ink">
              Direktori jurusan
            </Link>
          </li>
          <li>
            <Link href="/instansi" className="hover:text-ink">
              Direktori instansi
            </Link>
          </li>
          <li>
            <Link href="/jabatan" className="hover:text-ink">
              Direktori jabatan
            </Link>
          </li>
          <li>
            <Link href="/statistik" className="hover:text-ink">
              Statistik gaji & kuota
            </Link>
          </li>
          <li>
            <Link href="/terbaru" className="hover:text-ink">
              Perubahan terbaru
            </Link>
          </li>
          <li>
            <Link href="/status" className="hover:text-ink">
              Status sinkronisasi
            </Link>
          </li>
          <li>
            <Link href="/tentang" className="hover:text-ink">
              Tentang & koreksi
            </Link>
          </li>
          <li>
            <a href="/api/formasi" className="hover:text-ink">
              Data JSON
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
