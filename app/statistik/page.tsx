import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BarChart3, CheckCircle2, Wallet } from "lucide-react";
import pelamarJson from "@/data/pelamar.json";
import pelamarHistoryJson from "@/data/pelamar-history.json";
import { InstansiLogo } from "@/components/InstansiLogo";
import { PageBanner } from "@/components/PageBanner";
import { PageFaq, type FaqItem } from "@/components/PageFaq";
import { PelamarTable, type PelamarRow, type PelamarSortMode } from "@/components/PelamarTable";
import {
  PelamarTrenPanel,
  type TrenInstansiSeries,
  type TrenPoint,
  type TrenSnapshotMeta,
} from "@/components/PelamarTrenPanel";
import { Reveal } from "@/components/Reveal";
import { StatistikTabs } from "@/components/StatistikTabs";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { provinsiSlug } from "@/lib/aggregate";
import { getDataset, groupCount, sumKuota } from "@/lib/data";
import { fmtRasio, gajiRange, jenjangLabel, num } from "@/lib/format";
import { instansiInfo, prettyJabatan, titleCase } from "@/lib/normalize";
import { SEO_LABEL, SITE_NAME, SITE_URL } from "@/lib/site";
import { JENJANG_ORDER, type Jenjang } from "@/lib/types";

export const revalidate = 3600;

type PelamarFile = {
  updatedAt: string;
  updatedLabel: string;
  source: string;
  instansi: { nama: string; pelamar: number; submit: number }[];
};

type PelamarHistoryFile = {
  snapshots: (PelamarFile & { date: string; shortLabel: string })[];
};

const PELAMAR_DATA = pelamarJson as PelamarFile;
const PELAMAR_HISTORY = pelamarHistoryJson as PelamarHistoryFile;

const STAT_TITLE = `Statistik Pelamar, Kuota & Rasio Persaingan ${SEO_LABEL}`;
const STAT_DESC = `Data resmi jumlah pelamar, submit, kuota ${SEO_LABEL}, dan rasio persaingan 23 instansi pusat (${PELAMAR_DATA.updatedLabel}) — update BKN.`;

export const metadata: Metadata = {
  title: STAT_TITLE,
  description: STAT_DESC,
  keywords: [
    "statistik pelamar CPNS 2026",
    "kuota CPNS 2026",
    "rasio persaingan CPNS 2026",
    "penerimaan CPNS 2026",
    "rekrutmen CPNS 2026",
    "jumlah pelamar BKN 2026",
  ],
  alternates: { canonical: "/statistik" },
  openGraph: {
    title: STAT_TITLE,
    description: STAT_DESC,
    url: "/statistik",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: STAT_TITLE }],
  },
  twitter: {
    card: "summary_large_image",
    title: STAT_TITLE,
    description: STAT_DESC,
  },
};

export default async function StatistikPage() {
  const ds = await getDataset();
  const totalKuota = sumKuota(ds.list);

  // --- Data Pelamar & Persaingan ---
  const byName = new Map(ds.instansi.map((i) => [i.nama.trim().toLowerCase(), i]));
  const bySlug = new Map(ds.instansi.map((i) => [i.slug, i]));

  const prevSnap =
    PELAMAR_HISTORY.snapshots.length >= 2
      ? PELAMAR_HISTORY.snapshots[PELAMAR_HISTORY.snapshots.length - 2]
      : null;

  // Hitung peringkat snapshot sebelumnya persis mengikuti comparator PelamarTable
  const prevRanksByName = new Map<string, Record<PelamarSortMode, number>>();
  if (prevSnap) {
    const prevEnriched = prevSnap.instansi.map((item) => {
      const key = item.nama.trim().toLowerCase();
      const baseKey = key.includes("/") ? key.split("/")[0].trim() : key;
      const info = instansiInfo(item.nama);
      const live = byName.get(key) ?? byName.get(baseKey) ?? bySlug.get(info.slug) ?? null;
      const kuota = live?.totalKuota ?? 0;
      return {
        key,
        kuota,
        pelamar: item.pelamar,
        submit: item.submit,
        peluangSubmitPct: kuota > 0 && item.submit > 0 ? Math.min(100, (kuota / item.submit) * 100) : null,
        peluangPelamarPct: kuota > 0 && item.pelamar > 0 ? Math.min(100, (kuota / item.pelamar) * 100) : null,
        rasioPelamarKuota: kuota > 0 ? item.pelamar / kuota : null,
        submitRatePct: item.pelamar > 0 ? (item.submit / item.pelamar) * 100 : 0,
      };
    });

    const sortPeluang = [...prevEnriched].sort(
      (a, b) =>
        (b.peluangSubmitPct ?? -1) - (a.peluangSubmitPct ?? -1) ||
        (b.peluangPelamarPct ?? -1) - (a.peluangPelamarPct ?? -1) ||
        b.kuota - a.kuota,
    );
    const sortKetat = [...prevEnriched].sort(
      (a, b) => (b.rasioPelamarKuota ?? -1) - (a.rasioPelamarKuota ?? -1) || b.pelamar - a.pelamar,
    );
    const sortPelamar = [...prevEnriched].sort((a, b) => b.pelamar - a.pelamar);
    const sortSubmit = [...prevEnriched].sort((a, b) => b.submit - a.submit);
    const sortSubmitRate = [...prevEnriched].sort(
      (a, b) => b.submitRatePct - a.submitRatePct || b.submit - a.submit,
    );

    const rPeluang = new Map(sortPeluang.map((x, i) => [x.key, i + 1]));
    const rKetat = new Map(sortKetat.map((x, i) => [x.key, i + 1]));
    const rPelamar = new Map(sortPelamar.map((x, i) => [x.key, i + 1]));
    const rSubmit = new Map(sortSubmit.map((x, i) => [x.key, i + 1]));
    const rSubmitRate = new Map(sortSubmitRate.map((x, i) => [x.key, i + 1]));

    for (const x of prevEnriched) {
      prevRanksByName.set(x.key, {
        peluang: rPeluang.get(x.key) ?? prevEnriched.length,
        ketat: rKetat.get(x.key) ?? prevEnriched.length,
        pelamar: rPelamar.get(x.key) ?? prevEnriched.length,
        submit: rSubmit.get(x.key) ?? prevEnriched.length,
        submitRate: rSubmitRate.get(x.key) ?? prevEnriched.length,
      });
    }
  }

  const pelamarRows: PelamarRow[] = PELAMAR_DATA.instansi.map((item) => {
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
      prevRanks: prevRanksByName.get(key),
    };
  });

  const totalPelamar = pelamarRows.reduce((a, r) => a + r.pelamar, 0);
  const totalSubmit = pelamarRows.reduce((a, r) => a + r.submit, 0);
  const totalKuotaPelamar = pelamarRows.reduce((a, r) => a + r.kuota, 0);
  const submitRate = totalPelamar > 0 ? ((totalSubmit / totalPelamar) * 100).toFixed(1).replace(".", ",") : "0";
  const avgRasio = totalKuotaPelamar > 0 ? fmtRasio(totalPelamar / totalKuotaPelamar) : "–";

  // --- Data Tren & Peringkat Historis ---
  const trenSnapshots: TrenSnapshotMeta[] = PELAMAR_HISTORY.snapshots.map((snap) => ({
    date: snap.date,
    shortLabel: snap.shortLabel,
    updatedLabel: snap.updatedLabel,
    totalPelamar: snap.instansi.reduce((s, x) => s + x.pelamar, 0),
    totalSubmit: snap.instansi.reduce((s, x) => s + x.submit, 0),
  }));

  const kuotaByName = new Map(
    pelamarRows.map((row, idx) => [
      PELAMAR_DATA.instansi[idx]?.nama.trim().toLowerCase() ?? row.nama.trim().toLowerCase(),
      row.kuota,
    ])
  );

  const snapRankMaps = PELAMAR_HISTORY.snapshots.map((snap) => {
    const byPelamar = [...snap.instansi].sort((a, b) => b.pelamar - a.pelamar);
    const bySubmit = [...snap.instansi].sort((a, b) => b.submit - a.submit);
    const bySubmitRate = [...snap.instansi].sort((a, b) => {
      const ra = a.pelamar > 0 ? a.submit / a.pelamar : 0;
      const rb = b.pelamar > 0 ? b.submit / b.pelamar : 0;
      return rb - ra || b.submit - a.submit;
    });
    const byKetat = [...snap.instansi].sort((a, b) => {
      const qa = kuotaByName.get(a.nama.trim().toLowerCase()) ?? 0;
      const qb = kuotaByName.get(b.nama.trim().toLowerCase()) ?? 0;
      const ra = qa > 0 ? a.pelamar / qa : -1;
      const rb = qb > 0 ? b.pelamar / qb : -1;
      return rb - ra || b.pelamar - a.pelamar;
    });
    const byPeluang = [...snap.instansi].sort((a, b) => {
      const qa = kuotaByName.get(a.nama.trim().toLowerCase()) ?? 0;
      const qb = kuotaByName.get(b.nama.trim().toLowerCase()) ?? 0;
      const pa = qa > 0 && a.pelamar > 0 ? Math.min(100, (qa / a.pelamar) * 100) : -1;
      const pb = qb > 0 && b.pelamar > 0 ? Math.min(100, (qb / b.pelamar) * 100) : -1;
      return pb - pa || qb - qa;
    });

    const pRank = new Map(byPelamar.map((x, i) => [x.nama.trim().toLowerCase(), i + 1]));
    const sRank = new Map(bySubmit.map((x, i) => [x.nama.trim().toLowerCase(), i + 1]));
    const srRank = new Map(bySubmitRate.map((x, i) => [x.nama.trim().toLowerCase(), i + 1]));
    const kRank = new Map(byKetat.map((x, i) => [x.nama.trim().toLowerCase(), i + 1]));
    const plRank = new Map(byPeluang.map((x, i) => [x.nama.trim().toLowerCase(), i + 1]));

    return new Map(
      snap.instansi.map((item) => {
        const k = item.nama.trim().toLowerCase();
        return [
          k,
          {
            pelamar: item.pelamar,
            submit: item.submit,
            rank: pRank.get(k) ?? 23,
            submitRank: sRank.get(k) ?? 23,
            submitRateRank: srRank.get(k) ?? 23,
            rasioRank: kRank.get(k) ?? 23,
            peluangRank: plRank.get(k) ?? 23,
          },
        ];
      })
    );
  });

  const trenSeries: TrenInstansiSeries[] = pelamarRows
    .map((row, idx) => {
      const rawName = PELAMAR_DATA.instansi[idx]?.nama.trim().toLowerCase() ?? row.nama.trim().toLowerCase();
      const points: TrenPoint[] = PELAMAR_HISTORY.snapshots.map((snap, sIdx) => {
        const hit = snapRankMaps[sIdx].get(rawName);
        if (!hit) {
          return {
            date: snap.date,
            pelamar: null,
            submit: null,
            rank: null,
            submitRank: null,
            submitRateRank: null,
            rasioRank: null,
            peluangRank: null,
            rasio: null,
            peluangPct: null,
            submitPct: null,
          };
        }
        return {
          date: snap.date,
          pelamar: hit.pelamar,
          submit: hit.submit,
          rank: hit.rank,
          submitRank: hit.submitRank,
          submitRateRank: hit.submitRateRank,
          rasioRank: hit.rasioRank,
          peluangRank: hit.peluangRank,
          rasio: row.kuota > 0 ? Number((hit.pelamar / row.kuota).toFixed(1)) : null,
          peluangPct:
            row.kuota > 0 && hit.pelamar > 0
              ? Number(Math.min(100, (row.kuota / hit.pelamar) * 100).toFixed(2))
              : null,
          submitPct: hit.pelamar > 0 ? Number(((hit.submit / hit.pelamar) * 100).toFixed(1)) : 0,
        };
      });

      const validPts = points.filter((p) => p.pelamar !== null && p.rank !== null);
      const firstPt = validPts[0];
      const prevPt = validPts.length >= 2 ? validPts[validPts.length - 2] : firstPt;
      const lastPt = validPts[validPts.length - 1];
      const firstRank = firstPt?.rank ?? idx + 1;
      const latestRank = lastPt?.rank ?? idx + 1;
      const lastPelamarDelta =
        lastPt?.pelamar !== null && lastPt?.pelamar !== undefined && prevPt?.pelamar !== null && prevPt?.pelamar !== undefined
          ? lastPt.pelamar - prevPt.pelamar
          : 0;
      const lastPelamarPct =
        prevPt?.pelamar && prevPt.pelamar > 0 ? (lastPelamarDelta / prevPt.pelamar) * 100 : null;
      const totalGrowthPct =
        firstPt?.pelamar && firstPt.pelamar > 0 && lastPt?.pelamar !== null && lastPt?.pelamar !== undefined
          ? ((lastPt.pelamar - firstPt.pelamar) / firstPt.pelamar) * 100
          : null;

      return {
        slug: row.slug,
        nama: row.nama,
        singkatan: row.singkatan,
        logo: row.logo,
        kuota: row.kuota,
        hasLiveFormasi: row.hasLiveFormasi,
        points,
        latestPelamar: row.pelamar,
        latestSubmit: row.submit,
        latestRank,
        firstRank,
        rankDelta: firstRank - latestRank,
        lastPelamarDelta,
        lastPelamarPct,
        totalGrowthPct,
      };
    })
    .sort((a, b) => a.latestRank - b.latestRank);

  const trenPanel = <PelamarTrenPanel snapshots={trenSnapshots} series={trenSeries} />;

  // --- Data Statistik Gaji & Kuota Nasional ---
  const allGajiMax = ds.list.map((f) => f.gaji.max ?? f.gaji.min).filter((v): v is number => v !== null && v > 0);
  const highestGaji = allGajiMax.length ? Math.max(...allGajiMax) : null;
  const sortedGaji = [...allGajiMax].sort((a, b) => a - b);
  const medianGaji = sortedGaji.length ? sortedGaji[Math.floor(sortedGaji.length / 2)] : null;

  const instansiGaji = ds.instansi
    .map((inst) => {
      const list = ds.list.filter((f) => f.instansi.slug === inst.slug);
      const mins = list.map((f) => f.gaji.min).filter((v): v is number => v !== null && v > 0);
      const maxs = list.map((f) => f.gaji.max ?? f.gaji.min).filter((v): v is number => v !== null && v > 0);
      const min = mins.length ? Math.min(...mins) : null;
      const max = maxs.length ? Math.max(...maxs) : null;
      const avg = maxs.length ? Math.round(maxs.reduce((a, b) => a + b, 0) / maxs.length) : 0;
      return { inst, min, max, avg };
    })
    .filter((x) => x.max !== null)
    .sort((a, b) => (b.max ?? 0) - (a.max ?? 0) || b.avg - a.avg);
  const topInstMax = instansiGaji[0]?.max ?? 1;

  const jabMap = new Map<string, { slug: string; nama: string; instansi: string; min: number | null; max: number; kuota: number }>();
  for (const f of ds.list) {
    const hi = f.gaji.max ?? f.gaji.min;
    if (!hi || hi <= 0) continue;
    const cur = jabMap.get(f.jabatan.slug);
    if (!cur) {
      jabMap.set(f.jabatan.slug, {
        slug: f.jabatan.slug,
        nama: f.jabatan.nama,
        instansi: f.instansi.nama,
        min: f.gaji.min,
        max: hi,
        kuota: f.jumlah,
      });
    } else {
      cur.kuota += f.jumlah;
      if (f.gaji.min !== null && f.gaji.min > 0) cur.min = cur.min === null ? f.gaji.min : Math.min(cur.min, f.gaji.min);
      if (hi > cur.max) {
        cur.max = hi;
        cur.instansi = f.instansi.nama;
      }
    }
  }
  const topJabatanGaji = [...jabMap.values()].sort((a, b) => b.max - a.max || b.kuota - a.kuota).slice(0, 12);

  const jenjangStats = JENJANG_ORDER.map((j) => {
    const list = ds.list.filter((f) => f.terbukaSemuaJurusan.includes(j) || f.prodi.some((p) => p.jenjang === j));
    return { jenjang: j as Jenjang, formasi: list.length, kuota: sumKuota(list) };
  }).filter((x) => x.formasi > 0);
  const maxJenKuota = Math.max(1, ...jenjangStats.map((x) => x.kuota));

  const jenisFormasi = groupCount(ds.list, (f) => f.jenisFormasi);
  const butuhStr = ds.list.filter((f) => f.butuhStr);
  const ramahDis = ds.list.filter((f) => f.disabilitas === true || f.jenisFormasi === "PENYANDANG DISABILITAS");
  const ROW1 = Math.min(12, instansiGaji.length, topJabatanGaji.length);
  const instansiRows = instansiGaji.slice(0, ROW1);
  const jabatanRows = topJabatanGaji.slice(0, ROW1);
  const topProdi = [...ds.prodi].sort((a, b) => b.totalKuota - a.totalKuota).slice(0, jenjangStats.length);
  const gajiScale = Math.max(1, topInstMax);
  const JENIS_COLORS = ["#0F172A", "#a6333c", "#64748B", "#94A3B8", "#CBD5E1", "#475569"];

  // Analisis Tambahan 1: Sebaran Kuota per Provinsi (Top 10)
  const provMap = new Map<string, { nama: string; kuota: number; formasi: number }>();
  for (const f of ds.list) {
    for (const pv of f.lokasi.provinsiList) {
      const s = provinsiSlug(pv);
      const cur = provMap.get(s) ?? { nama: pv, kuota: 0, formasi: 0 };
      cur.kuota += f.jumlah;
      cur.formasi += 1;
      provMap.set(s, cur);
    }
  }
  const topProvinsi = [...provMap.entries()].sort((a, b) => b[1].kuota - a[1].kuota).slice(0, 10);
  const maxProvKuota = Math.max(1, topProvinsi[0]?.[1].kuota ?? 1);

  // Analisis Tambahan 2: Sweet Spot Gaji vs Rasio Persaingan
  const pelamarBySlug = new Map(pelamarRows.map((r) => [r.slug, r]));
  const sweetSpotInstansi = instansiGaji
    .map((g) => {
      const p = pelamarBySlug.get(g.inst.slug);
      return {
        inst: g.inst,
        gajiMin: g.min,
        gajiMax: g.max,
        rasio: p?.rasioPelamarKuota ?? null,
        pelamar: p?.pelamar ?? null,
      };
    })
    .filter((x) => x.gajiMax !== null && x.rasio !== null && x.rasio > 0)
    .sort((a, b) => (a.rasio ?? 999) - (b.rasio ?? 999))
    .slice(0, 10);

  const pelamarPanel = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/85 bg-[#FAFBFD] px-4 py-2.5 text-[12.5px] text-slate-600">
        <span className="inline-flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/bkn-logo.svg" alt="BKN" className="size-6 rounded-lg border border-slate-200/80 bg-white p-0.5" />
          <span>
            Update BKN: <strong className="font-semibold text-ink">{PELAMAR_DATA.updatedLabel}</strong>
          </span>
        </span>
        <span className="tabular-nums text-ink">
          Rasio rata-rata <strong className="font-bold text-ink">{avgRasio}</strong> · Submit{" "}
          <strong className="font-bold text-ink">{submitRate}%</strong>
        </span>
      </div>
      <PelamarTable rows={pelamarRows} prevLabel={prevSnap?.shortLabel} />
    </div>
  );

  const nasionalPanel = (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-[18px] border border-slate-200/85 bg-white p-4 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.05)]">
          <div className="flex items-center justify-between text-[11.5px] font-medium text-slate-500">
            <span>Gaji tertinggi / bulan</span>
            <Wallet aria-hidden className="size-3.5 text-slate-400" />
          </div>
          <p className="mt-2 text-[22px] font-extrabold leading-none tracking-[-0.03em] text-ink tabular-nums">
            {gajiRange(null, highestGaji) ?? "–"}
          </p>
          <p className="mt-1.5 text-[11.5px] text-slate-500">Median {gajiRange(null, medianGaji) ?? "–"}</p>
        </div>
        <div className="rounded-[18px] border border-slate-200/85 bg-white p-4 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.05)]">
          <div className="flex items-center justify-between text-[11.5px] font-medium text-slate-500">
            <span>Formasi butuh STR</span>
            <BarChart3 aria-hidden className="size-3.5 text-slate-400" />
          </div>
          <p className="mt-2 text-[22px] font-extrabold leading-none tracking-[-0.03em] text-ink tabular-nums">
            {num(butuhStr.length)}
          </p>
          <p className="mt-1.5 text-[11.5px] text-slate-500">Tenaga kesehatan tersertifikasi</p>
        </div>
        <div className="rounded-[18px] border border-slate-200/85 bg-white p-4 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.05)]">
          <div className="flex items-center justify-between text-[11.5px] font-medium text-slate-500">
            <span>Ramah disabilitas</span>
            <CheckCircle2 aria-hidden className="size-3.5 text-emerald-600" />
          </div>
          <p className="mt-2 text-[22px] font-extrabold leading-none tracking-[-0.03em] text-ink tabular-nums">
            {num(ramahDis.length)}
          </p>
          <p className="mt-1.5 text-[11.5px] text-slate-500">Dari {num(ds.list.length)} total formasi</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Reveal className="h-full">
          <Panel title="Kisaran gaji per instansi" aside="Batas atas tertinggi">
            <ol>
              {instansiRows.map(({ inst, min, max }, i) => (
                <li key={inst.slug} className="border-b border-[#F5F5F7] last:border-b-0">
                  <Link href={`/instansi/${inst.slug}`} prefetch={false} className="group grid h-14 grid-cols-[36px_1fr_auto] items-center gap-x-3 px-4 transition-colors hover:bg-[#FAFAFB]">
                    <span className="inline-flex size-9 items-center justify-center rounded-xl bg-[#F5F5F7]">
                      <InstansiLogo nama={inst.nama} logo={inst.logo} singkatan={inst.singkatan} size={24} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium text-ink transition-colors group-hover:text-maroon-600">{inst.nama}</span>
                      <span aria-hidden className="relative mt-1.5 block h-1.5 w-full rounded-full bg-[#F0F0F3]">
                        <span
                          className={`absolute inset-y-0 origin-left scale-x-0 rounded-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[shown=true]/reveal:scale-x-100 ${i < 3 ? "bg-maroon-600" : "bg-ink/80"}`}
                          style={{
                            left: `${((min ?? 0) / gajiScale) * 100}%`,
                            width: `${Math.max(2, (((max ?? 0) - (min ?? 0)) / gajiScale) * 100)}%`,
                            transitionDelay: `${150 + i * 50}ms`,
                          }}
                        />
                      </span>
                    </span>
                    <span className="text-right text-[13px] font-semibold tracking-[-0.01em] text-ink tabular-nums">{gajiRange(min, max)}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </Panel>
        </Reveal>

        <Reveal delay={80} className="h-full">
          <Panel title="Jabatan dengan gaji tertinggi" aside={`Top ${jabatanRows.length}`}>
            <ol>
              {jabatanRows.map((j, idx) => (
                <li key={j.slug} className="border-b border-[#F5F5F7] last:border-b-0">
                  <Link href={`/jabatan/${j.slug}`} prefetch={false} className="group grid h-14 grid-cols-[24px_1fr_auto] items-center gap-x-3 px-4 transition-colors hover:bg-[#FAFAFB]">
                    <span
                      className={`font-mono text-[12px] font-bold tabular-nums ${idx < 3 ? "text-maroon-600" : "text-muted"}`}
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium text-ink transition-colors group-hover:text-maroon-600">{prettyJabatan(j.nama)}</span>
                      <span className="block truncate text-[11.5px] text-muted">
                        {j.instansi} · {num(j.kuota)} kuota
                      </span>
                    </span>
                    <span className="text-right text-[13px] font-semibold tracking-[-0.01em] text-ink tabular-nums">{gajiRange(j.min, j.max)}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </Panel>
        </Reveal>

        <Reveal className="h-full">
          <Panel title="Distribusi per jenjang" aside="Formasi yang menerima jenjang">
            <ul>
              {jenjangStats.map((x, i) => (
                <li key={x.jenjang} className="border-b border-[#F5F5F7] last:border-b-0">
                  <Link
                    href={`/cari?jenjang=${encodeURIComponent(x.jenjang)}`}
                    prefetch={false}
                    className="group flex h-14 items-center gap-3 px-4 transition-colors hover:bg-[#FAFAFB]"
                  >
                    <span className="w-[72px] shrink-0 truncate text-[13px] font-semibold text-ink transition-colors group-hover:text-maroon-600">{jenjangLabel(x.jenjang)}</span>
                    <span aria-hidden className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[#F0F0F3]">
                      <span
                        className={`block h-full origin-left scale-x-0 rounded-full transition-[transform,background-color] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:bg-maroon-600 group-data-[shown=true]/reveal:scale-x-100 ${x.kuota === maxJenKuota ? "bg-maroon-600" : "bg-ink/85"}`}
                        style={{ width: `${Math.max(1.5, (x.kuota / maxJenKuota) * 100)}%`, transitionDelay: `${150 + i * 60}ms` }}
                      />
                    </span>
                    <span className="w-[88px] shrink-0 text-right leading-tight">
                      <span className="block text-[13px] font-semibold tracking-[-0.02em] text-ink tabular-nums">{num(x.kuota)}</span>
                      <span className="block text-[11px] text-muted tabular-nums">{num(x.formasi)} formasi</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="border-t border-[#F0F0F3] px-4 py-2.5 text-[11.5px] leading-relaxed text-muted">
              Satu formasi dapat menerima lebih dari satu jenjang, sehingga angka antar-jenjang tidak dapat dijumlahkan (total unik: {num(totalKuota)} kuota / {num(ds.list.length)} formasi).
            </p>
          </Panel>
        </Reveal>

        <Reveal delay={80} className="h-full">
          <Panel title="Prodi dengan kuota terbanyak" aside="Teks persis SSCASN">
            <ol>
              {topProdi.map((p, i) => (
                <li key={p.slug} className="border-b border-[#F5F5F7] last:border-b-0">
                  <Link href={`/cari?jurusan=${p.slug}`} prefetch={false} className="group grid h-14 grid-cols-[24px_1fr_auto] items-center gap-x-3 px-4 transition-colors hover:bg-[#FAFAFB]">
                    <span
                      className={`font-mono text-[12px] font-bold tabular-nums ${i < 3 ? "text-maroon-600" : "text-muted"}`}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium text-ink transition-colors group-hover:text-maroon-600">{titleCase(p.label)}</span>
                      <span aria-hidden className="mt-1.5 block h-1 overflow-hidden rounded-full bg-[#F0F0F3]">
                        <span
                          className={`block h-full origin-left scale-x-0 rounded-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[shown=true]/reveal:scale-x-100 ${i < 3 ? "bg-maroon-600" : "bg-ink/80"}`}
                          style={{ width: `${(p.totalKuota / Math.max(1, topProdi[0]?.totalKuota ?? 1)) * 100}%`, transitionDelay: `${150 + i * 50}ms` }}
                        />
                      </span>
                    </span>
                    <span className="text-right text-[13px] font-semibold tracking-[-0.02em] text-ink tabular-nums">{num(p.totalKuota)}</span>
                  </Link>
                </li>
              ))}
            </ol>
            <p className="border-t border-[#F0F0F3] px-4 py-2.5 text-[11.5px] leading-relaxed text-muted">
              Kuota dihitung penuh untuk setiap prodi yang diterima; satu formasi dapat menerima lebih dari satu prodi.
            </p>
          </Panel>
        </Reveal>
      </div>

      {/* Analisis Tambahan: Sebaran Provinsi + Sweet Spot Gaji vs Persaingan */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {topProvinsi.length > 0 && (
          <Reveal className="h-full">
            <Panel title="Sebaran kuota per provinsi" aside={`Top ${topProvinsi.length}`}>
              <ol>
                {topProvinsi.map(([slug, v], i) => (
                  <li key={slug} className="border-b border-[#F5F5F7] last:border-b-0">
                    <Link
                      href={`/lokasi/${slug}`}
                      prefetch={false}
                      className="group grid h-13 grid-cols-[24px_1fr_auto] items-center gap-x-3 px-4 transition-colors hover:bg-[#FAFAFB]"
                    >
                      <span className={`font-mono text-[12px] font-bold tabular-nums ${i < 3 ? "text-maroon-600" : "text-muted"}`}>
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-medium text-ink transition-colors group-hover:text-maroon-600">
                          {v.nama}
                        </span>
                        <span aria-hidden className="mt-1.5 block h-1 overflow-hidden rounded-full bg-[#F0F0F3]">
                          <span
                            className={`block h-full origin-left scale-x-0 rounded-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[shown=true]/reveal:scale-x-100 ${i < 3 ? "bg-maroon-600" : "bg-ink/80"}`}
                            style={{ width: `${Math.max(4, (v.kuota / maxProvKuota) * 100)}%`, transitionDelay: `${120 + i * 45}ms` }}
                          />
                        </span>
                      </span>
                      <span className="text-right">
                        <span className="block font-mono text-[13px] font-semibold text-ink tabular-nums">{num(v.kuota)}</span>
                        <span className="block text-[10.5px] text-muted tabular-nums">{num(v.formasi)} formasi</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </Panel>
          </Reveal>
        )}

        {sweetSpotInstansi.length > 0 && (
          <Reveal delay={80} className="h-full">
            <Panel title="Gaji vs rasio persaingan" aside="Peluang paling longgar">
              <ol>
                {sweetSpotInstansi.map((row) => {
                  const rasio = row.rasio ?? 0;
                  return (
                    <li key={row.inst.slug} className="border-b border-[#F5F5F7] last:border-b-0">
                      <Link
                        href={`/instansi/${row.inst.slug}`}
                        prefetch={false}
                        className="group grid h-13 grid-cols-[34px_1fr_auto] items-center gap-x-3 px-4 transition-colors hover:bg-[#FAFAFB]"
                      >
                        <span className="inline-flex size-8.5 items-center justify-center rounded-xl bg-[#F5F5F7]">
                          <InstansiLogo nama={row.inst.nama} logo={row.inst.logo} singkatan={row.inst.singkatan} size={22} />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-medium text-ink transition-colors group-hover:text-maroon-600">
                            {row.inst.nama}
                          </span>
                          <span className="block truncate text-[11px] text-muted tabular-nums">
                            Gaji {gajiRange(row.gajiMin, row.gajiMax)}
                          </span>
                        </span>
                        <span className="text-right">
                          <span
                            className={`block text-[13px] font-extrabold tabular-nums ${
                              rasio < 15 ? "text-[#0F766E]" : rasio < 40 ? "text-maroon-700" : rasio < 80 ? "text-[#B45309]" : "text-maroon-600"
                            }`}
                          >
                            {fmtRasio(rasio)}
                          </span>
                          <span className="block text-[10.5px] text-slate-500 tabular-nums">
                            {num(row.pelamar ?? 0)} pelamar
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </Panel>
          </Reveal>
        )}
      </div>

      <Reveal className="mt-4">
        <Panel title="Komposisi jenis formasi" aside={`${num(totalKuota)} kuota`}>
          <div className="p-4 sm:p-5">
            <div aria-hidden className="flex h-4 w-full gap-[3px]">
              {jenisFormasi.map(([k, v], i) => (
                <span
                  key={k}
                  className="h-full origin-left scale-x-0 rounded-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[shown=true]/reveal:scale-x-100"
                  style={{ width: `${(v.kuota / Math.max(1, totalKuota)) * 100}%`, background: JENIS_COLORS[i % JENIS_COLORS.length], transitionDelay: `${150 + i * 80}ms` }}
                />
              ))}
            </div>
            <ul className="mt-4 grid grid-cols-1 gap-x-6 sm:grid-cols-2 lg:grid-cols-4">
              {jenisFormasi.map(([k, v], i) => (
                <li key={k}>
                  <Link href={`/cari?jenis=${encodeURIComponent(k)}`} prefetch={false} className="group flex items-center justify-between gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-[#FAFAFB]">
                    <span className="flex min-w-0 items-center gap-2">
                      <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: JENIS_COLORS[i % JENIS_COLORS.length] }} />
                      <span className="truncate text-[13px] font-medium text-ink group-hover:text-maroon-600">{titleCase(k)}</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="text-[13px] font-semibold text-ink tabular-nums">{num(v.kuota)}</span>
                      <span className="ml-1.5 text-[11px] text-muted tabular-nums">{((v.kuota / Math.max(1, totalKuota)) * 100).toFixed(1).replace(".", ",")}%</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </Panel>
      </Reveal>
    </div>
  );

  const statistikJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Beranda", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Statistik Pelamar & Persaingan", item: `${SITE_URL}/statistik` },
        ],
      },
      {
        "@type": "Dataset",
        name: `Statistik Jumlah Pelamar, Submit & Rasio Persaingan ${SEO_LABEL}`,
        description: `Rekapitulasi data resmi BKN untuk ${pelamarRows.length} instansi pusat (${num(totalPelamar)} pelamar, ${num(totalSubmit)} submit, rasio rata-rata ${avgRasio}) per ${PELAMAR_DATA.updatedLabel}.`,
        url: `${SITE_URL}/statistik`,
        dateModified: PELAMAR_DATA.updatedAt,
        inLanguage: "id-ID",
        creator: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
        isAccessibleForFree: true,
        keywords: [
          "jumlah pelamar CPNS 2026",
          "kuota CPNS 2026",
          "penerimaan CPNS 2026",
          "rekrutmen CPNS 2026",
          "rasio persaingan CPNS 2026",
          "statistik BKN CPNS 2026",
          "submit SSCASN 2026",
        ],
      },
    ],
  };

  return (
    <div className="bg-white">
      <JsonLd data={statistikJsonLd} />
      <PageBanner
        fullBleed
        photo="peserta"
        eyebrow={<Breadcrumbs items={[{ label: "Statistik" }]} />}
        title="Statistik CASN 2026."
        desc="Pelamar, rasio persaingan, tren peringkat, dan sebaran gaji dari data resmi BKN."
      >
        <dl className="mt-5 grid max-w-lg gap-1.5 min-[420px]:grid-cols-3 min-[420px]:divide-x min-[420px]:divide-slate-300/60">
          {[
            { k: "Total pelamar", v: num(totalPelamar), accent: true },
            { k: "Sudah submit", v: num(totalSubmit) },
            { k: "Total kuota", v: num(totalKuota) },
          ].map((m, i) => (
            <div key={m.k} className={`flex items-center justify-between min-[420px]:block ${i === 0 ? "sm:pr-5" : "min-[420px]:pl-2 sm:px-5"}`}>
              <dt className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-slate-500">{m.k}</dt>
              <dd className={`text-[16px] font-extrabold leading-none tracking-[-0.03em] tabular-nums min-[420px]:mt-1 sm:text-[22px] ${m.accent ? "text-maroon-600" : "text-ink"}`}>{m.v}</dd>
            </div>
          ))}
        </dl>
      </PageBanner>

      <div className="container-page space-y-12 pb-20 pt-8 lg:pb-24">
        <Suspense fallback={<div className="skeleton h-96 w-full rounded-2xl" />}>
          <StatistikTabs
            pelamarPanel={pelamarPanel}
            trenPanel={trenPanel}
            nasionalPanel={nasionalPanel}
            pelamarCount={pelamarRows.length}
            trenCount={trenSnapshots.length}
          />
        </Suspense>

        <PageFaq
          title="Pertanyaan seputar Statistik Pelamar & Kuota BKN"
          subtitle="Cara membaca rasio persaingan, kurva tren peringkat, dan data gaji nasional."
          items={[
            {
              q: "Dari mana sumber data jumlah pelamar dan submit di halaman Statistik?",
              a: "Data jumlah pelamar dan peserta yang sudah submit diambil dari rilis statistik resmi Badan Kepegawaian Negara (BKN) dan diperbarui berkala mengikuti setiap pengumuman terbaru BKN.",
            },
            {
              q: "Bagaimana cara membaca rasio persaingan (misalnya 1:3,3 atau 1:109)?",
              a: "Rasio dihitung dari total pelamar dibagi total kuota formasi instansi. 1:3,3 berarti satu kursi diperebutkan sekitar 3,3 pelamar. Semakin kecil angkanya (misalnya 1:2,9 sampai 1:5), semakin longgar persaingannya secara agregat. Namun tetap periksa persaingan spesifik di jabatan & prodi tujuanmu.",
            },
            {
              q: "Apa fungsi tab Tren & Peringkat?",
              a: "Tab Tren & Peringkat melacak pergerakan posisi 23 instansi dari rilis BKN pertama hingga terbaru dalam 5 sudut pandang (Peluang Tertinggi, Paling Ketat, Pelamar Terbanyak, Submit Terbanyak, dan % Submit Tertinggi) agar kamu bisa melihat instansi mana yang mendadak ramai atau tetap stabil.",
            },
            {
              q: "Kenapa jumlah submit masih lebih kecil dari jumlah pelamar?",
              a: "Pelamar yang tercatat baru membuat akun dan memilih instansi, tetapi belum menekan tombol akhiri pendaftaran (submit). Mendekati penutupan pendaftaran, persentase submit biasanya melonjak tajam.",
            },
          ] satisfies FaqItem[]}
        />
      </div>
    </div>
  );
}

function Panel({ title, aside, children }: { title: string; aside?: string; children: React.ReactNode }) {
  return (
    <section className="flex h-full flex-col overflow-hidden rounded-[20px] border border-slate-200/85 bg-white shadow-[0_2px_12px_-6px_rgba(15,23,42,0.05)]">
      <div className="flex items-baseline justify-between gap-3 border-b border-slate-100 bg-[#FAFBFD] px-4 py-3 sm:px-5">
        <h2 className="text-[14.5px] font-bold tracking-[-0.02em] text-ink">{title}</h2>
        {aside && <span className="truncate text-[11.5px] font-medium text-slate-500">{aside}</span>}
      </div>
      <div className="flex-1">{children}</div>
    </section>
  );
}
