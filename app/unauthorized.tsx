import { ErrorStateView } from "@/components/ErrorStateView";

export default function UnauthorizedPage() {
  return (
    <ErrorStateView
      standalone
      imageSrc="/images/errors/error-401.png"
      imageAlt="Ilustrasi 401 — Perlu masuk akun"
      title="Sesi kamu berakhir, yuk masuk lagi."
      description="Halaman ini membutuhkan autentikasi akun Portal CPNS. Masuk kembali untuk melanjutkan persiapan belajarmu."
      actions={[
        { label: "Masuk Sekarang", href: "/masuk", variant: "primary" },
        { label: "Kembali ke Beranda", href: "/", variant: "secondary" },
      ]}
    />
  );
}
