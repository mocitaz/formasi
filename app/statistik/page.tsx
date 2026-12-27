import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import pelamarJson from "@/data/pelamar.json";
import pelamarHistoryJson from "@/data/pelamar-history.json";
import { Facts } from "@/components/Facts";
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
import { Peluang, peluangOf } from "@/components/Peluang";
import { StatistikTabs, StatistikTabsView } from "@/components/StatistikTabs";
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
    const peluangSubmitPct = kuota > 0 && item.submit > 0 ? Math.min(100, (kuota / item.submit) * 100) : null;
    const peluangPelamarPct = kuota > 0 && item.pelamar > 0 ? Math.min(100, (kuota / item.pelamar) * 100) : null;
    const rasioPelamarKuota = kuota > 0 ? item.pelamar / kuota : null;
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
      pelamar: item.pelamar,
      submit: item.submit,
      peluangSubmitPct,
      peluangPelamarPct,
      rasioPelamarKuota,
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
      // Rumus dan urutan yang sama dengan PelamarTable
      const peluang = (q: number, n: number) => (q > 0 && n > 0 ? Math.min(100, (q / n) * 100) : -1);
      return peluang(qb, b.submit) - peluang(qa, a.submit) || peluang(qb, b.pelamar) - peluang(qa, a.pelamar) || qb - qa;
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
            row.kuota > 0 && hit.submit > 0
              ? Number(Math.min(100, (row.kuota / hit.submit) * 100).toFixed(2))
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
  const topJabatanGaji = [...jabMap.values()].sort((a, b) => b.max - a.max || b.kuota - a.kuota).slice(0, 10);

  const jenjangStats = JENJANG_ORDER.map((j) => {
    const list = ds.list.filter((f) => f.terbukaSemuaJurusan.includes(j) || f.prodi.some((p) => p.jenjang === j));
    return { jenjang: j as Jenjang, formasi: list.length, kuota: sumKuota(list) };
  }).filter((x) => x.formasi > 0);
  const maxJenKuota = Math.max(1, ...jenjangStats.map((x) => x.kuota));

  const jenisFormasi = groupCount(ds.list, (f) => f.jenisFormasi);
  const butuhStr = ds.list.filter((f) => f.butuhStr);
  const ramahDis = ds.list.filter((f) => f.disabilitas === true || f.jenisFormasi === "PENYANDANG DISABILITAS");
  const topProdi = [...ds.prodi].sort((a, b) => b.totalKuota - a.totalKuota).slice(0, jenjangStats.length);

  // Sebaran kuota per provinsi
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

  const rasioBySlug = new Map(pelamarRows.map((r) => [r.slug, r.rasioPelamarKuota]));

  const pelamarPanel = (
    <div className="space-y-8">
      <Facts items={[
        { label: "Pelamar", value: num(totalPelamar) },
        { label: "Submit", value: num(totalSubmit), note: `${submitRate}% dari pelamar` },
        { label: "Kuota", value: num(totalKuota) },
        { label: "Persaingan rata-rata", value: avgRasio },
      ]} />
      <PelamarTable rows={pelamarRows} prevLabel={prevSnap?.shortLabel} updatedLabel={PELAMAR_DATA.updatedLabel} />
    </div>
  );

  const nasionalPanel = (
    <div className="space-y-10">
      <Facts items={[
        { label: "Gaji tertinggi", value: gajiRange(null, highestGaji) ?? "–", note: "Per bulan" },
        { label: "Median gaji", value: gajiRange(null, medianGaji) ?? "–", note: "Batas atas tiap formasi" },
        { label: "Butuh STR", value: num(butuhStr.length), note: "Formasi" },
        { label: "Ramah disabilitas", value: num(ramahDis.length), note: "Formasi" },
      ]} />

      <div className="grid grid-cols-1 gap-x-16 gap-y-10 md:grid-cols-2 lg:gap-x-20">
        <Daftar title="Gaji per instansi">
          {instansiGaji.slice(0, 10).map(({ inst, min, max }) => {
            const rasio = rasioBySlug.get(inst.slug) ?? null;
            const tier = peluangOf(rasio);
            return (
              <Baris key={inst.slug} href={`/instansi/${inst.slug}`} label={inst.nama} value={gajiRange(min, max)}
                logo={<InstansiLogo nama={inst.nama} logo={inst.logo} singkatan={inst.singkatan} size={28} />}
                note={rasio !== null && tier ? <>Persaingan <Peluang tier={tier} className="ml-1">{fmtRasio(rasio)}</Peluang></> : null} />
            );
          })}
        </Daftar>
        <Daftar title="Jabatan bergaji tertinggi">
          {topJabatanGaji.map((j) => (
            <Baris key={j.slug} href={`/jabatan/${j.slug}`} label={prettyJabatan(j.nama)} value={gajiRange(j.min, j.max)} note={`${j.instansi}, ${num(j.kuota)} kuota`} />
          ))}
        </Daftar>
        <Daftar title="Kuota per jenjang" note={`Satu formasi bisa menerima beberapa jenjang, jadi angkanya tidak bisa dijumlahkan. Total unik ${num(totalKuota)} kuota.`}>
          {jenjangStats.map((x) => (
            <Baris key={x.jenjang} href={`/cari?jenjang=${encodeURIComponent(x.jenjang)}`} label={jenjangLabel(x.jenjang)} value={num(x.kuota)} pct={(x.kuota / maxJenKuota) * 100} />
          ))}
        </Daftar>
        <Daftar title="Prodi dengan kuota terbanyak" note="Kuota dihitung penuh untuk setiap prodi yang diterima formasi.">
          {topProdi.map((p) => (
            <Baris key={p.slug} href={`/cari?jurusan=${p.slug}`} label={titleCase(p.label)} value={num(p.totalKuota)} pct={(p.totalKuota / Math.max(1, topProdi[0]?.totalKuota ?? 1)) * 100} />
          ))}
        </Daftar>
        {topProvinsi.length > 0 && (
          <Daftar title="Provinsi dengan kuota terbanyak">
            {topProvinsi.map(([slug, v]) => (
              <Baris key={slug} href={`/lokasi/${slug}`} label={v.nama} value={num(v.kuota)} pct={(v.kuota / maxProvKuota) * 100} />
            ))}
          </Daftar>
        )}
        <Daftar title="Jenis formasi">
          {jenisFormasi.map(([k, v]) => (
            <Baris key={k} href={`/cari?jenis=${encodeURIComponent(k)}`} label={titleCase(k)} value={num(v.kuota)} pct={(v.kuota / Math.max(1, totalKuota)) * 100} />
          ))}
        </Daftar>
      </div>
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
        compact
        fullBleed
        photo="peserta"
        eyebrow={<Breadcrumbs items={[{ label: "Statistik" }]} />}
        title="Statistik CPNS 2026"
        desc="Pelamar, persaingan, dan gaji dari data resmi BKN."
      />

      <div className="container-page space-y-14 pt-4 pb-16">
        <Suspense fallback={<StatistikTabsView active="pelamar" panels={{ pelamar: pelamarPanel }} />}>
          <StatistikTabs panels={{ pelamar: pelamarPanel, tren: trenPanel, nasional: nasionalPanel }} />
        </Suspense>

        <PageFaq
          plain
          title="Pertanyaan umum"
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
              q: "Apa fungsi tab Tren?",
              a: "Tab Tren melacak pergerakan posisi 23 instansi dari rilis BKN pertama hingga terbaru dalam 5 sudut pandang (peluang tertinggi, paling ketat, pelamar terbanyak, submit terbanyak, dan persentase submit) agar kamu bisa melihat instansi mana yang mendadak ramai atau tetap stabil.",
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

function Daftar({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0">
      <h2 className="border-b border-slate-200 pb-3 text-[16px] font-semibold tracking-tight text-ink">{title}</h2>
      <ul className="divide-y divide-slate-100">{children}</ul>
      {note && <p className="mt-3 text-[12.5px] leading-relaxed text-slate-500">{note}</p>}
    </section>
  );
}

function Baris({ href, label, value, note, logo, pct }: {
  href: string;
  label: string;
  value: React.ReactNode;
  note?: React.ReactNode;
  logo?: React.ReactNode;
  /** Panjang batang 0 sampai 100; kosong berarti tanpa batang. */
  pct?: number;
}) {
  return (
    <li>
      <Link href={href} prefetch={false} className="group flex items-center gap-3 py-3 text-[13.5px]">
        {logo}
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-4">
            <span className="min-w-0 truncate font-medium text-ink group-hover:text-maroon-700">{label}</span>
            <span className="shrink-0 font-semibold text-ink tabular-nums">{value}</span>
          </span>
          {note && <span className="mt-0.5 block truncate text-[12px] text-slate-500 tabular-nums">{note}</span>}
          {pct !== undefined && (
            <span aria-hidden className="mt-2 block h-1 overflow-hidden rounded-full bg-slate-100">
              <span className={`block h-full rounded-full ${pct >= 100 ? "bg-maroon-600" : "bg-slate-400"}`} style={{ width: `${Math.max(1, pct)}%` }} />
            </span>
          )}
        </span>
      </Link>
    </li>
  );
}
