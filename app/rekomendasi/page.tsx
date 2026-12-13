import type { Metadata } from "next";
import { RekomendasiPage } from "@/components/RekomendasiPage";
import { dataVersion, getMeta } from "@/lib/data";
import { SEO_LABEL } from "@/lib/site";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: `Rekomendasi Formasi ${SEO_LABEL}`,
  description: `Sistem rekomendasi adaptif formasi ${SEO_LABEL} berdasarkan jurusan ijazah, usia, STR, TOEFL/IELTS, dan preferensi penempatan.`,
  alternates: { canonical: "/rekomendasi" },
};

export default async function Page() {
  const meta = await getMeta();
  return <RekomendasiPage version={dataVersion(meta)} />;
}
