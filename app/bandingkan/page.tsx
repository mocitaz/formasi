import { Suspense } from "react";
import type { Metadata } from "next";
import { BandingkanPage } from "@/components/BandingkanPage";

export const metadata: Metadata = {
  title: "Bandingkan formasi",
  description: "Bandingkan kuota, gaji, syarat usia, STR, dan dokumen wajib hingga 4 formasi CASN berdampingan.",
  robots: { index: false, follow: true },
};

export default function Page() {
  return (
    <Suspense fallback={<div className="container-page py-8 text-sm text-muted">Memuat perbandingan…</div>}>
      <BandingkanPage />
    </Suspense>
  );
}
