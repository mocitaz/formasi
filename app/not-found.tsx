import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-page py-20 text-center">
      <p className="num text-sm text-muted">404</p>
      <h1 className="mt-2 text-2xl font-semibold">Halaman tidak ditemukan</h1>
      <p className="mt-2 text-sm text-muted">Formasi mungkin sudah dihapus dari SSCASN, atau tautannya salah.</p>
      <Link href="/cari" className="mt-6 inline-flex h-10 items-center rounded-lg bg-ink px-4 text-sm font-medium text-white">
        Cari formasi
      </Link>
    </div>
  );
}
