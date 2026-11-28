import { Suspense } from "react";
import type { Metadata } from "next";
import { TersimpanPage } from "@/components/TersimpanPage";

export const metadata: Metadata = {
  title: "Formasi tersimpan",
  description: "Daftar shortlist formasi CASN yang Anda simpan di browser ini.",
  robots: { index: false, follow: true },
};

export default function Page() {
  return (
    <Suspense fallback={<div className="container-page py-8 text-sm text-muted">Memuat formasi tersimpan…</div>}>
      <TersimpanPage />
    </Suspense>
  );
}
