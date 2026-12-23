import type { Metadata } from "next";
import { CheckCircle2, FileCheck2 } from "lucide-react";
import padananJson from "@/data/padanan.json";
import { PageBanner } from "@/components/PageBanner";
import { PadananClient, type PadananRow, type PadananStatus } from "@/components/PadananClient";
import { getDataset } from "@/lib/data";
import { SEO_LABEL } from "@/lib/site";

export const revalidate = 3600;

type PadananEntry = {
  slug: string;
  status: PadananStatus;
  sumberLabel?: string;
  sumberUrl?: string;
  catatan: string;
};

type PadananFile = {
  updatedAt: string;
  updatedLabel: string;
  items: PadananEntry[];
};

const PADANAN_DATA = padananJson as PadananFile;

export const metadata: Metadata = {
  title: `Daftar Padanan & Penyetaraan Jurusan ${SEO_LABEL}`,
  description:
    "Cek daftar 23 instansi pusat CPNS 2026 yang menerbitkan SK atau pengumuman resmi padanan (penyetaraan) kualifikasi pendidikan program studi serumpun.",
  keywords: [
    "padanan jurusan CPNS 2026",
    "penyetaraan prodi CPNS 2026",
    "SK padanan kualifikasi pendidikan CPNS",
    "daftar instansi padanan jurusan CPNS",
    "PortalCPNS",
  ],
  alternates: { canonical: "/padanan" },
  openGraph: {
    title: `Daftar Padanan & Penyetaraan Jurusan ${SEO_LABEL}`,
    description:
      "Cek daftar 23 instansi pusat CPNS 2026 yang menerbitkan SK atau pengumuman resmi padanan (penyetaraan) kualifikasi pendidikan program studi serumpun.",
    url: "/padanan",
  },
};

const STATUS_ORDER: Record<PadananStatus, number> = {
  resmi: 0,
  info: 1,
  tidak_tersedia: 2,
};

export default async function PadananPage() {
  const ds = await getDataset();
  const bySlug = new Map(PADANAN_DATA.items.map((item) => [item.slug, item]));

  // Urutan dasar mengikuti urutan standar halaman /instansi (ds.instansi),
  // lalu dikelompokkan dari yang Tersedia Resmi -> Info IG -> Tidak Tersedia.
  const rows: PadananRow[] = ds.instansi
    .map((inst, instIdx) => {
      const entry = bySlug.get(inst.slug);
      const status: PadananStatus = entry?.status ?? "tidak_tersedia";
      return {
        instIdx,
        row: {
          slug: inst.slug,
          nama: inst.nama,
          singkatan: inst.singkatan || inst.nama,
          logo: inst.logo,
          totalFormasi: inst.totalFormasi,
          totalKuota: inst.totalKuota,
          status,
          sumberLabel: entry?.sumberLabel ?? null,
          sumberUrl: entry?.sumberUrl ?? null,
          catatan:
            entry?.catatan ??
            "Belum tersedia SK atau pengumuman resmi padanan jurusan. Gunakan nama program studi persis sesuai ijazah & SSCASN.",
        },
      };
    })
    .sort((a, b) => STATUS_ORDER[a.row.status] - STATUS_ORDER[b.row.status] || a.instIdx - b.instIdx)
    .map((x) => x.row);

  const resmiCount = rows.filter((r) => r.status === "resmi").length;
  const infoCount = rows.filter((r) => r.status === "info").length;
  const tidakCount = rows.filter((r) => r.status === "tidak_tersedia").length;

  return (
    <div className="bg-white">
      <PageBanner
        fullBleed
        eyebrow={`Padanan Prodi · ${SEO_LABEL}`}
        title={
          <>
            Padanan Kualifikasi <span className="text-maroon-600">Pendidikan.</span>
          </>
        }
        desc="Daftar instansi CPNS 2026 yang merilis SK atau pengumuman resmi penyetaraan jurusan serumpun. Selalu verifikasi ke sumber resmi instansi sebelum klik submit di SSCASN."
        card={{
          icon: <FileCheck2 aria-hidden className="size-5" />,
          iconClass: "bg-emerald-500",
          title: (
            <>
              <span className="tabular-nums">{resmiCount}</span> instansi resmi
            </>
          ),
          tag: "Ada SK / PDF",
          tagClass: "text-emerald-700",
          foot: [
            <>
              <span className="font-semibold text-ink tabular-nums">{infoCount}</span> info IG (belum SK)
            </>,
            <>
              <span className="font-semibold text-ink tabular-nums">{tidakCount}</span> tidak tersedia
            </>,
          ],
        }}
        card2={{
          icon: <CheckCircle2 aria-hidden className="size-4" />,
          iconClass: "bg-ink",
          title: "23 Instansi Pusat",
          tag: PADANAN_DATA.updatedLabel,
          tagClass: "text-maroon-600",
        }}
        mobileStats={
          <>
            <span className="font-semibold text-emerald-700 tabular-nums">{resmiCount}</span> resmi ·{" "}
            <span className="font-semibold text-amber-700 tabular-nums">{infoCount}</span> info IG ·{" "}
            <span className="font-semibold text-ink tabular-nums">{tidakCount}</span> tidak tersedia
          </>
        }
      />

      <div className="container-page pb-24 pt-6">
        <PadananClient rows={rows} updatedLabel={PADANAN_DATA.updatedLabel} />
      </div>
    </div>
  );
}
