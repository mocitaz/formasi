import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchPage } from "@/components/SearchPage";
import { getMeta } from "@/lib/data";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Cari formasi CPNS & PPPK 2026",
  description: "Cari formasi CASN 2026 dari jurusan, jabatan, instansi, atau lokasi. Filter jenjang, instansi, provinsi, jenis pengadaan, dan jenis formasi.",
  alternates: { canonical: "/cari" },
};

export default async function CariPage() {
  const meta = await getMeta();
  return (
    <Suspense fallback={<SearchFallback />}>
      <SearchPage version={meta?.hash ?? null} totalRows={meta?.rows ?? 0} />
    </Suspense>
  );
}

function SearchFallback() {
  return (
    <div className="container-page py-6">
      <div className="skeleton h-11 w-full" />
      <div className="mt-6 space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="skeleton h-28 w-full" />
        ))}
      </div>
    </div>
  );
}
