import type { Metadata } from "next";
import { ErrorStateView } from "@/components/ErrorStateView";

export const metadata: Metadata = {
  title: "Sedang Pemeliharaan — Portal CPNS",
  robots: { index: false, follow: false },
};

export default function MaintenancePage() {
  return (
    <ErrorStateView
      standalone
      imageSrc="/images/errors/error-503.png"
      imageAlt="Ilustrasi 503 — Sedang pemeliharaan sistem"
      title="Kami sedang merapikan sistem sebentar."
      description="Portal CPNS sedang menjalani pemeliharaan rutin agar simulasi CAT dan data formasi makin cepat. Coba lagi beberapa menit lagi ya."
      actions={[
        { label: "Coba Muat Ulang", href: "/", variant: "primary" },
      ]}
    />
  );
}
