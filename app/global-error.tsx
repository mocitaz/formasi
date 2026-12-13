"use client";

import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { ErrorStateView } from "@/components/ErrorStateView";
import "./globals.css";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="id" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="min-h-dvh bg-white antialiased">
        <ErrorStateView
          standalone
          imageSrc="/images/errors/error-500.png"
          imageAlt="Ilustrasi 500 — Gangguan sistem"
          title="Sebentar ya, sistem sedang kami rapikan."
          description="Terjadi kendala tak terduga saat memuat halaman. Silakan coba muat ulang dalam beberapa detik."
          digest={error.digest}
          actions={[
            { label: "Muat Ulang", onClick: reset, variant: "primary" },
            { label: "Ke Beranda", href: "/", variant: "secondary" },
          ]}
        />
      </body>
    </html>
  );
}
