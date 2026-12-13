import { ErrorStateView } from "@/components/ErrorStateView";

export default function NotFound() {
  return (
    <ErrorStateView
      imageSrc="/images/errors/error-404.png"
      imageAlt="Ilustrasi 404 — Halaman tidak ditemukan"
      title="Ups... sepertinya kita salah belok."
      description="Halaman atau formasi yang kamu cari tidak ditemukan, sudah dipindahkan, atau tautannya keliru."
      actions={[
        { label: "Kembali ke Beranda", href: "/", variant: "primary" },
        { label: "Cari Formasi", href: "/cari", variant: "secondary" },
      ]}
    />
  );
}
