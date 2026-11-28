import type { Metadata } from "next";
import { RekomendasiPage } from "@/components/RekomendasiPage";
import { dataVersion, getMeta } from "@/lib/data";
import { SELEKSI_LABEL } from "@/lib/site";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: `Rekomendasi Formasi ${SELEKSI_LABEL}`,
  description: `Sistem rekomendasi adaptif formasi ${SELEKSI_LABEL} berdasarkan jurusan ijazah, usia, STR, TOEFL/IELTS, dan preferensi penempatan.`,
  alternates: { canonical: "/rekomendasi" },
};

export default async function Page() {
  const meta = await getMeta();
  return <RekomendasiPage version={dataVersion(meta)} />;
}
