import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BookOpen, FileCheck2, Flame } from "lucide-react";
import { PageBanner } from "@/components/PageBanner";
import { PageFaq, type FaqItem } from "@/components/PageFaq";
import { InteractiveDrill } from "@/components/InteractiveDrill";
import { MistakeNotebook } from "@/components/MistakeNotebook";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth/session";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { readBankStore } from "@/lib/tryout/bank";
import { drillPool } from "@/lib/tryout/drill";

export const dynamic = "force-dynamic";

/** Toggle cepat untuk menyembunyikan halaman /latihan sementara tanpa menghapus kode. */
const LATIHAN_PUBLIC_ENABLED = false;

export const metadata: Metadata = {
  title: "Latihan Soal SKD CPNS 2026 Gratis — Mini-Drill TWK, TIU, TKP",
  description:
    "Latihan soal CPNS 2026 gratis (TWK, TIU, dan TKP 5→1) dengan pembahasan instan, Weakness Drill, dan Buku Salah untuk persiapan SKD.",
  keywords: [
    "latihan soal CPNS 2026",
    "soal TWK CPNS 2026",
    "soal TIU CPNS 2026",
    "soal TKP CPNS 2026",
    "mini drill SKD",
  ],
  robots: LATIHAN_PUBLIC_ENABLED ? undefined : { index: false, follow: false },
  alternates: { canonical: "/latihan" },
};

const LATIHAN_FAQ: FaqItem[] = [
  {
    q: "Apa bedanya Mini-Drill di halaman Latihan dengan Tryout CAT penuh?",
    a: "Mini-Drill berisi 10 soal singkat per sesi tanpa batas waktu ketat dan langsung menampilkan kunci jawaban serta pembahasan setiap selesai menjawab satu soal. Cocok untuk latihan harian 5–10 menit, sedangkan Tryout CAT melatih stamina 110 soal dalam 100 menit.",
  },
  {
    q: "Bagaimana cara kerja Buku Salah?",
    a: "Setiap soal yang Anda jawab keliru (atau soal TKP dengan bobot di bawah 5) saat Tryout CAT otomatis masuk ke Buku Salah. Anda bisa memfilter per sub-tes, membuka kunci & pembahasan, lalu menandai Sudah Paham agar soal tersebut hilang dari daftar evaluasi.",
  },
  {
    q: "Apa itu Weakness Drill?",
    a: "Weakness Drill adalah sesi latihan yang langsung memfokuskan 10 soal pada sub-topik terlemah Anda (misalnya Pilar Negara atau Silogisme) yang terdeteksi dari tab Diagnosis setelah menyelesaikan Tryout CAT.",
  },
  {
    q: "Apakah skor Mini-Drill mempengaruhi peringkat Tryout Nasional?",
    a: "Tidak. Mini-Drill murni untuk latihan rutin, membangun Daily Streak harian, dan mematangkan konsep sebelum Anda mengambil paket Tryout CAT resmi.",
  },
  {
    q: "Apakah saya perlu login atau share ke grup WhatsApp untuk latihan?",
    a: "Tidak ada syarat share ke grup WhatsApp. Seluruh sesi Mini-Drill bisa langsung dicoba gratis; masuk dengan akun hanya diperlukan jika Anda ingin riwayat Buku Salah dan Daily Streak tersimpan terpisah untuk akun Anda.",
  },
];

export default async function LatihanPage() {
  if (!LATIHAN_PUBLIC_ENABLED) {
    redirect("/tryout");
  }
  const [store, user] = await Promise.all([readBankStore(), getCurrentUser()]);
  const counts = { TWK: 0, TIU: 0, TKP: 0 };
  for (const q of drillPool(store)) if (q.category !== "SKB") counts[q.category] += 1;
  const storageScope = user?.email.toLowerCase() ?? "guest";

  const latihanJsonLd = {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: "Latihan Soal & Mini-Drill SKD CPNS 2026",
    description:
      "Latihan soal interaktif TWK, TIU, dan TKP CPNS 2026 lengkap dengan pembahasan dan trik cepat.",
    educationalLevel: "CPNS 2026",
    inLanguage: "id-ID",
    isAccessibleForFree: true,
    url: `${SITE_URL}/latihan`,
    provider: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
  };

  return (
    <div className="bg-white">
      <JsonLd data={latihanJsonLd} />

      {/* 1. BANNER TERANG BERSIH + ASET ORANG (Selaras /tryout) */}
      <PageBanner
        fullBleed
        eyebrow={<Breadcrumbs items={[{ label: "Latihan" }]} />}
        title="Latihan & Mini-Drill."
        desc="Sesi cepat 10 soal per sub-tes TWK, TIU, TKP dan evaluasi Buku Salah."
      >
        <div className="mt-5 flex flex-wrap gap-2">
          <Link
            href="/tryout"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#DC2626] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
          >
            <FileCheck2 aria-hidden className="size-3.5" />
            Tryout CAT
          </Link>
          <Link
            href="/informasi"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-medium text-ink shadow-2xs ring-1 ring-slate-200 transition-colors hover:bg-slate-50"
          >
            <BookOpen aria-hidden className="size-3.5 text-muted" />
            Jadwal CPNS
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-medium text-ink shadow-2xs ring-1 ring-slate-200 transition-colors hover:bg-slate-50"
          >
            <Flame aria-hidden className="size-3.5 text-[#DC2626]" />
            Daily Streak
          </Link>
        </div>
      </PageBanner>

      <div className="container-page space-y-14 pb-20 pt-10 sm:space-y-16 sm:pt-12 lg:pb-24">
        {/* 2. MINI-DRILL PER SUB-TES & CAMPURAN HARIAN */}
        <Suspense fallback={<div className="skeleton h-64 w-full rounded-2xl" />}>
          <InteractiveDrill counts={counts} storageScope={storageScope} />
        </Suspense>

        {/* 3. BUKU SALAH RINGKAS & BERHALAMAN (TANPA SCROLL PANJANG) */}
        <section>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-[22px] font-semibold tracking-[-0.025em] text-ink sm:text-[24px]">
                Buku Salah
              </h2>
              <p className="mt-0.5 text-[13px] text-muted">
                Review soal yang keliru dari Tryout CAT lalu tandai sudah paham.
              </p>
            </div>
          </div>
          <MistakeNotebook storageScope={storageScope} />
        </section>

        {/* 4. FAQ KHUSUS HALAMAN LATIHAN */}
        <PageFaq
          title="Pertanyaan seputar Latihan & Buku Salah"
          subtitle="Panduan singkat memanfaatkan Mini-Drill, Weakness Drill, dan Buku Salah."
          items={LATIHAN_FAQ}
        />
      </div>
    </div>
  );
}
