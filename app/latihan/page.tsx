import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookOpen, Brain, FileCheck2, Flame } from "lucide-react";
import { PageBanner } from "@/components/PageBanner";
import { InteractiveDrill } from "@/components/InteractiveDrill";
import { MistakeNotebook } from "@/components/MistakeNotebook";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth/session";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { readBankStore } from "@/lib/tryout/bank";
import { drillPool } from "@/lib/tryout/drill";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Latihan Soal SKD CPNS 2026 Gratis — Mini-Drill TWK, TIU, TKP`,
  description: `Latihan soal CPNS 2026 gratis (TWK, TIU, dan TKP 5→1) dengan pembahasan instan, Weakness Drill, dan Buku Salah untuk persiapan SKD.`,
  keywords: ["latihan soal CPNS 2026", "soal TWK CPNS 2026", "soal TIU CPNS 2026", "soal TKP CPNS 2026", "mini drill SKD"],
  alternates: { canonical: "/latihan" },
};

export default async function LatihanPage() {
  const [store, user] = await Promise.all([readBankStore(), getCurrentUser()]);
  const counts = { TWK: 0, TIU: 0, TKP: 0 };
  for (const q of drillPool(store)) if (q.category !== "SKB") counts[q.category] += 1;
  const storageScope = user?.email.toLowerCase() ?? "guest";

  const latihanJsonLd = {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: "Latihan Soal & Mini-Drill SKD CPNS 2026",
    description: "Latihan soal interaktif TWK, TIU, dan TKP CPNS 2026 lengkap dengan pembahasan dan trik cepat.",
    educationalLevel: "CPNS 2026",
    inLanguage: "id-ID",
    isAccessibleForFree: true,
    url: `${SITE_URL}/latihan`,
    provider: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
  };

  return (
    <div className="bg-white">
      <JsonLd data={latihanJsonLd} />
      <PageBanner
        fullBleed
        hidePortrait
        eyebrow={<Breadcrumbs items={[{ label: "Latihan" }]} />}
        title="Latihan & Mini-Drill."
        desc="Sesi mikro 10 soal per sub-tes TWK, TIU, TKP dan review Buku Salah tanpa syarat share WA."
        card={{
          icon: <Flame aria-hidden className="size-5" />,
          iconClass: "bg-[#DC2626]",
          title: "Mini-Drill Harian",
          tag: "Tanpa syarat share WA",
          tagClass: "text-[#DC2626]",
          foot: [
            <>10 soal / sesi</>,
            <>Pembahasan instan</>,
          ],
        }}
        card2={{
          icon: <Brain aria-hidden className="size-4" />,
          iconClass: "bg-ink",
          title: "Weakness Drill",
          tag: "Fokus sub-topik lemah",
          tagClass: "text-emerald-700",
        }}
      >
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/tryout"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
          >
            <FileCheck2 aria-hidden className="size-3.5" />
            Tryout CAT
          </Link>
          <Link
            href="/informasi"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3.5 text-[12.5px] font-medium text-ink shadow-xs ring-1 ring-ink/10 transition-colors hover:bg-[#F5F5F7]"
          >
            <BookOpen aria-hidden className="size-3.5 text-muted" />
            Jadwal CPNS
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3.5 text-[12.5px] font-medium text-ink shadow-xs ring-1 ring-ink/10 transition-colors hover:bg-[#F5F5F7]"
          >
            Daily Streak
          </Link>
        </div>
      </PageBanner>

      <div className="container-page space-y-8 pb-24 pt-8">
      <Suspense fallback={<div className="skeleton h-64 w-full rounded-2xl" />}>
        <InteractiveDrill counts={counts} storageScope={storageScope} />
      </Suspense>

      <MistakeNotebook storageScope={storageScope} />
      </div>
    </div>
  );
}
