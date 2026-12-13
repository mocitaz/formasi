import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ErrorStateView, type ErrorStateAction } from "@/components/ErrorStateView";

type ErrorConfig = {
  title: string;
  pageTitle: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
  actions: ErrorStateAction[];
};

const ERROR_CONFIGS: Record<string, ErrorConfig> = {
  "401": {
    pageTitle: "401 — Sesi Berakhir",
    imageSrc: "/images/errors/error-401.png",
    imageAlt: "Ilustrasi 401 — Sesi berakhir",
    title: "Sesi kamu berakhir, yuk masuk lagi.",
    description: "Halaman ini membutuhkan autentikasi akun Portal CPNS. Masuk kembali untuk melanjutkan persiapan belajarmu.",
    actions: [
      { label: "Masuk Sekarang", href: "/masuk", variant: "primary" },
      { label: "Kembali ke Beranda", href: "/", variant: "secondary" },
    ],
  },
  "403": {
    pageTitle: "403 — Akses Dibatasi",
    imageSrc: "/images/errors/error-403.png",
    imageAlt: "Ilustrasi 403 — Akses dibatasi",
    title: "Ups, kamu tidak punya akses ke sini.",
    description: "Halaman ini dibatasi untuk peran atau pemilik akun tertentu. Pastikan kamu masuk dengan akun yang sesuai.",
    actions: [
      { label: "Kembali ke Beranda", href: "/", variant: "primary" },
      { label: "Masuk Akun", href: "/masuk", variant: "secondary" },
    ],
  },
  "404": {
    pageTitle: "404 — Halaman Tidak Ditemukan",
    imageSrc: "/images/errors/error-404.png",
    imageAlt: "Ilustrasi 404 — Halaman tidak ditemukan",
    title: "Ups... sepertinya kita salah belok.",
    description: "Halaman atau formasi yang kamu cari tidak ditemukan, sudah dipindahkan, atau tautannya keliru.",
    actions: [
      { label: "Kembali ke Beranda", href: "/", variant: "primary" },
      { label: "Cari Formasi", href: "/cari", variant: "secondary" },
    ],
  },
  "429": {
    pageTitle: "429 — Terlalu Banyak Permintaan",
    imageSrc: "/images/errors/error-429.png",
    imageAlt: "Ilustrasi 429 — Terlalu banyak permintaan",
    title: "Pelan-pelan ya, permintaan terlalu cepat.",
    description: "Sistem mendeteksi terlalu banyak permintaan dalam waktu singkat. Tunggu beberapa saat lalu coba kembali.",
    actions: [
      { label: "Coba Lagi", href: "/", variant: "primary" },
    ],
  },
  "500": {
    pageTitle: "500 — Gangguan Server",
    imageSrc: "/images/errors/error-500.png",
    imageAlt: "Ilustrasi 500 — Gangguan server",
    title: "Sebentar ya, ada kendala di server kami.",
    description: "Sistem sedang mengalami gangguan sesaat. Coba muat ulang halaman ini atau kembali ke beranda.",
    actions: [
      { label: "Kembali ke Beranda", href: "/", variant: "primary" },
      { label: "Cek Tryout", href: "/tryout", variant: "secondary" },
    ],
  },
  "503": {
    pageTitle: "503 — Sedang Pemeliharaan",
    imageSrc: "/images/errors/error-503.png",
    imageAlt: "Ilustrasi 503 — Pemeliharaan sistem",
    title: "Kami sedang merapikan sistem sebentar.",
    description: "Portal CPNS sedang menjalani pemeliharaan rutin agar simulasi CAT dan data formasi makin cepat. Coba lagi sebentar lagi ya.",
    actions: [
      { label: "Muat Ulang Beranda", href: "/", variant: "primary" },
    ],
  },
  offline: {
    pageTitle: "Koneksi Terputus — Portal CPNS",
    imageSrc: "/images/errors/error-offline.png",
    imageAlt: "Ilustrasi Offline — Koneksi internet terputus",
    title: "Koneksi internetmu sedang terputus.",
    description: "Pastikan Wi-Fi atau data seluler aktif, lalu muat ulang halaman untuk melanjutkan belajar di Portal CPNS.",
    actions: [
      { label: "Coba Lagi", href: "/", variant: "primary" },
    ],
  },
};

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  const cfg = ERROR_CONFIGS[code.toLowerCase()];
  return {
    title: cfg ? `${cfg.pageTitle} — Portal CPNS` : "Error — Portal CPNS",
    robots: { index: false, follow: false },
  };
}

export default async function DynamicErrorPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const cfg = ERROR_CONFIGS[code.toLowerCase()];
  if (!cfg) notFound();

  return (
    <ErrorStateView
      standalone
      imageSrc={cfg.imageSrc}
      imageAlt={cfg.imageAlt}
      title={cfg.title}
      description={cfg.description}
      actions={cfg.actions}
    />
  );
}
