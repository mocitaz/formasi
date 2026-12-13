"use client";

import { useEffect } from "react";
import { ErrorStateView } from "@/components/ErrorStateView";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Portal CPNS Error Boundary]", error);
  }, [error]);

  return (
    <ErrorStateView
      imageSrc="/images/errors/error-500.png"
      imageAlt="Ilustrasi 500 — Terjadi kendala pada server"
      title="Sebentar ya, ada kendala di server kami."
      description="Sistem sedang mengalami gangguan sesaat. Coba muat ulang halaman ini atau kembali ke beranda."
      digest={error.digest}
      actions={[
        { label: "Coba Muat Ulang", onClick: reset, variant: "primary" },
        { label: "Kembali ke Beranda", href: "/", variant: "secondary" },
      ]}
    />
  );
}
