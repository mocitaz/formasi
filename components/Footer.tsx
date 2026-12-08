import Link from "next/link";
import { Logo } from "./Logo";
import { SSCASN_URL } from "@/lib/site";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-line/80 bg-surface/70">
      <div className="container-page py-12 text-sm text-muted">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="space-y-3">
            <Logo size="sm" />
            <p className="max-w-sm text-sm leading-relaxed text-muted">
              Mirror publik dan mesin pencari formasi CASN 2026 dari{" "}
              <a href="https://sscasn.bkn.go.id/daftar-formasi/" className="text-ink underline decoration-line underline-offset-4 hover:decoration-ink" rel="noopener">
                SSCASN BKN
              </a>
              . Situs independen, tidak menerima pendaftaran dan tidak memungut biaya apa pun.
            </p>
            <p className="text-xs text-muted">
              Pendaftaran resmi hanya di{" "}
              <a href={SSCASN_URL} className="font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-ink" rel="noopener">
                sscasn.bkn.go.id
              </a>
              .
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">Eksplorasi</h3>
            <ul className="mt-3 space-y-2">
              <li>
                <Link href="/cari" className="transition-colors hover:text-ink">
                  Cari formasi
                </Link>
              </li>
              <li>
                <Link href="/jurusan" className="transition-colors hover:text-ink">
                  Direktori jurusan
                </Link>
              </li>
              <li>
                <Link href="/instansi" className="transition-colors hover:text-ink">
                  Direktori instansi
                </Link>
              </li>
              <li>
                <Link href="/jabatan" className="transition-colors hover:text-ink">
                  Direktori jabatan
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">Alat pelamar</h3>
            <ul className="mt-3 space-y-2">
              <li>
                <Link href="/rekomendasi" className="transition-colors hover:text-ink">
                  Rekomendasi adaptif
                </Link>
              </li>
              <li>
                <Link href="/tersimpan" className="transition-colors hover:text-ink">
                  Formasi tersimpan
                </Link>
              </li>
              <li>
                <Link href="/bandingkan" className="transition-colors hover:text-ink">
                  Bandingkan formasi
                </Link>
              </li>
              <li>
                <Link href="/pelamar" className="transition-colors hover:text-ink">
                  Pelamar &amp; persaingan
                </Link>
              </li>
              <li>
                <Link href="/statistik" className="transition-colors hover:text-ink">
                  Statistik gaji & kuota
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">Transparansi</h3>
            <ul className="mt-3 space-y-2">
              <li>
                <Link href="/terbaru" className="transition-colors hover:text-ink">
                  Perubahan terbaru
                </Link>
              </li>
              <li>
                <Link href="/status" className="transition-colors hover:text-ink">
                  Status sinkronisasi
                </Link>
              </li>
              <li>
                <Link href="/tentang" className="transition-colors hover:text-ink">
                  Tentang & koreksi
                </Link>
              </li>
              <li>
                <Link href="/api" className="transition-colors hover:text-ink">
                  API JSON publik
                </Link>
              </li>
              <li>
                <a href="/api/formasi/csv" download className="transition-colors hover:text-ink">
                  Unduh data (CSV)
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-line/80 pt-6 text-xs text-muted">
          <span>Data disinkronkan otomatis setiap jam dari API SSCASN BKN.</span>
          <span>Bukan situs resmi pemerintah / BKN.</span>
        </div>
      </div>
    </footer>
  );
}
