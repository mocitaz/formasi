import { ErrorStateView } from "@/components/ErrorStateView";

export default function ForbiddenPage() {
  return (
    <ErrorStateView
      standalone
      imageSrc="/images/errors/error-403.png"
      imageAlt="Ilustrasi 403 — Akses dibatasi"
      title="Ups, kamu tidak punya akses ke sini."
      description="Halaman ini dibatasi untuk peran atau pemilik akun tertentu. Pastikan kamu masuk dengan akun yang sesuai."
      actions={[
        { label: "Kembali ke Beranda", href: "/", variant: "primary" },
        { label: "Masuk Akun", href: "/masuk", variant: "secondary" },
      ]}
    />
  );
}
