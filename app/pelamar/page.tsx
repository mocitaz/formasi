import type { Metadata } from "next";
import { CheckCircle2, Users } from "lucide-react";
import pelamarJson from "@/data/pelamar.json";
import { PageBanner } from "@/components/PageBanner";
import { PelamarTable, type PelamarRow } from "@/components/PelamarTable";
import { Breadcrumbs } from "@/components/ui";
import { getDataset } from "@/lib/data";
import { num } from "@/lib/format";
import { instansiInfo } from "@/lib/normalize";
import { SELEKSI_LABEL } from "@/lib/site";

export const revalidate = 3600;

type PelamarFile = {
  updatedAt: string;
  updatedLabel: string;
  source: string;
  instansi: { nama: string; pelamar: number; submit: number }[];
};

const PELAMAR_DATA = pelamarJson as PelamarFile;

export const metadata: Metadata = {
  title: `Jumlah Pelamar & Submit per Instansi ${SELEKSI_LABEL}`,
  description: `Statistik jumlah pelamar, submit, kuota, formasi, dan peringkat rasio persaingan tiap instansi ${SELEKSI_LABEL}. Data resmi BKN per ${PELAMAR_DATA.updatedLabel}.`,
  alternates: { canonical: "/pelamar" },
};

export default async function PelamarPage() {
  const ds = await getDataset();

  const byName = new Map(ds.instansi.map((i) => [i.nama.trim().toLowerCase(), i]));
  const bySlug = new Map(ds.instansi.map((i) => [i.slug, i]));

  const rows: PelamarRow[] = PELAMAR_DATA.instansi.map((item) => {
    const key = item.nama.trim().toLowerCase();
    const baseKey = key.includes("/") ? key.split("/")[0].trim() : key;
    const info = instansiInfo(item.nama);
    const live = byName.get(key) ?? byName.get(baseKey) ?? bySlug.get(info.slug) ?? null;

    const kuota = live?.totalKuota ?? 0;
    const formasi = live?.totalFormasi ?? 0;
    const peluangSubmitPct = kuota > 0 && item.submit > 0 ? Math.min(100, (kuota / item.submit) * 100) : null;
    const peluangPelamarPct = kuota > 0 && item.pelamar > 0 ? Math.min(100, (kuota / item.pelamar) * 100) : null;
    const rasioPelamarKuota = kuota > 0 ? item.pelamar / kuota : null;
    const rasioSubmitKuota = kuota > 0 ? item.submit / kuota : null;
    const submitRatePct = item.pelamar > 0 ? (item.submit / item.pelamar) * 100 : 0;

    const ext = info.logoSource?.match(/\.(webp|png|jpe?g|svg)(\?|$)/i)?.[1]?.toLowerCase() ?? "webp";
    const fallbackLogo = info.logoSource ? `/logo/${info.slug}.${ext === "jpeg" ? "jpg" : ext}` : null;

    return {
      nama: live?.nama ?? item.nama,
      slug: live?.slug ?? info.slug,
      singkatan: live?.singkatan ?? info.singkatan,
      logo: live?.logo ?? fallbackLogo,
      hasLiveFormasi: Boolean(live),
      kuota,
      formasi,
      pelamar: item.pelamar,
      submit: item.submit,
      peluangSubmitPct,
      peluangPelamarPct,
      rasioPelamarKuota,
      rasioSubmitKuota,
      submitRatePct,
    };
  });

  const totalPelamar = rows.reduce((a, r) => a + r.pelamar, 0);
  const totalSubmit = rows.reduce((a, r) => a + r.submit, 0);
  const totalKuota = rows.reduce((a, r) => a + r.kuota, 0);
  const submitRate = totalPelamar > 0 ? ((totalSubmit / totalPelamar) * 100).toFixed(1).replace(".", ",") : "0";
  const avgRasio = totalKuota > 0 ? (totalPelamar / totalKuota).toFixed(1).replace(".", ",") : "–";

  return (
    <div className="container-page pb-20 pt-5 sm:pt-6">
      <PageBanner
        eyebrow={<Breadcrumbs items={[{ label: "Pelamar" }]} />}
        title={
          <>
            Pelamar &amp; submit
            <br className="hidden sm:block" /> per instansi.
          </>
        }
        desc={
          <>
            Perbandingan <strong>kuota, formasi, pelamar, dan submit</strong> untuk melihat tingkat persaingan tiap instansi.{" "}
            <span className="font-medium text-ink">
              Diperbarui: {PELAMAR_DATA.updatedLabel}
            </span>{" "}
            ({PELAMAR_DATA.source}).
          </>
        }
        card={{
          icon: <Users aria-hidden className="size-5" />,
          iconClass: "bg-[#DC2626]",
          title: (
            <>
              <span className="tabular-nums">{num(totalPelamar)}</span> pelamar
            </>
          ),
          tag: `${rows.length} instansi tercatat`,
          tagClass: "text-[#DC2626]",
          foot: [
            <>
              <span className="font-semibold text-ink tabular-nums">{num(totalSubmit)}</span> submit
            </>,
            <>
              <span className="font-semibold text-ink tabular-nums">{submitRate}%</span> selesai
            </>,
          ],
        }}
        card2={{
          icon: <CheckCircle2 aria-hidden className="size-4" />,
          iconClass: "bg-emerald-500",
          title: (
            <>
              Rasio <span className="tabular-nums">{avgRasio}×</span>
            </>
          ),
          tag: "Rata-rata pelamar/kuota",
          tagClass: "text-emerald-700",
        }}
        mobileStats={
          <>
            <span className="font-semibold text-ink tabular-nums">{num(totalPelamar)}</span> pelamar ·{" "}
            <span className="font-semibold text-ink tabular-nums">{num(totalSubmit)}</span> submit ({submitRate}%)
          </>
        }
      >
        <dl className="mt-5 grid max-w-xl grid-cols-3 divide-x divide-ink/10">
          {[
            { k: "Total pelamar", v: num(totalPelamar), red: true },
            { k: "Sudah submit", v: num(totalSubmit) },
            { k: "Total kuota", v: num(totalKuota) },
          ].map((m, i) => (
            <div key={m.k} className={i === 0 ? "pr-4" : "px-4"}>
              <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink/50">{m.k}</dt>
              <dd className={`mt-1 text-[20px] font-semibold leading-none tracking-[-0.04em] tabular-nums sm:text-[26px] ${m.red ? "text-[#DC2626]" : "text-ink"}`}>{m.v}</dd>
            </div>
          ))}
        </dl>
      </PageBanner>

      <div className="mt-6">
        <PelamarTable rows={rows} />
      </div>
    </div>
  );
}
