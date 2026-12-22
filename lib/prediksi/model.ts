import pelamarData from "@/data/pelamar.json";
import pelamarHistory from "@/data/pelamar-history.json";
import type { MomentumTren, TrenPoint } from "@/lib/prediksi/types";
import { type StructuralEval, evaluateStructural } from "@/lib/prediksi/heuristics";
import type { Formasi } from "@/lib/types";
import { normName, round1, clamp, formasiGajiMid, median } from "@/lib/prediksi/metrics";
import type { Dataset } from "@/lib/data";
import { PENDAFTARAN_WINDOW } from "@/lib/jadwal";

type InstansiModelCache = {
  totalKuota: number;
  sumWeight: number;
  pelamar: number | null;
  submit: number | null;
  rasioInstansi: number | null;
  rasioSubmitInstansi: number | null;
  persenSubmit: number | null;
  deltaPelamar: number | null;
  deltaRatio: number | null;
  prevLabel: string | null;
  velocityHarian: number | null;
  momentum: MomentumTren;
  proyeksiRasioTutup: number | null;
  tren: TrenPoint[];
  formasiCount: number;
  byFormasiId: Map<
    string,
    {
      eval: StructuralEval;
      estPelamarMid: number | null;
      estSubmitMid: number | null;
      estRasioMid: number | null;
      estSubmitRasioMid: number | null;
      lebihLonggarDariPersen: number;
    }
  >;
};

type GlobalPrediksiCache = {
  key: string;
  instansiMap: Map<string, InstansiModelCache>;
  byProdiSlug: Map<string, Formasi[]>;
};

const globalForPrediksi = globalThis as unknown as { __prediksiCache?: GlobalPrediksiCache };

function findPelamarEntry(instansiNama: string) {
  const target = normName(instansiNama);
  return (
    pelamarData.instansi.find((item) => {
      const n = normName(item.nama);
      return n === target || n.includes(target) || target.includes(n);
    }) ?? null
  );
}

function buildInstansiTren(instansiNama: string, totalKuota: number): {
  tren: TrenPoint[];
  deltaPelamar: number | null;
  deltaRatio: number | null;
  prevLabel: string | null;
  velocityHarian: number | null;
  accelFactor: number;
  momentum: MomentumTren;
} {
  const target = normName(instansiNama);
  const points: (TrenPoint & { ts: number })[] = [];

  for (const snap of pelamarHistory.snapshots) {
    const row = snap.instansi.find((item) => {
      const n = normName(item.nama);
      return n === target || n.includes(target) || target.includes(n);
    });
    if (!row) continue;
    points.push({
      date: snap.date,
      shortLabel: snap.shortLabel,
      pelamar: row.pelamar,
      submit: row.submit,
      ratio: totalKuota > 0 ? round1(row.pelamar / totalKuota) : 0,
      ts: Date.parse(snap.updatedAt),
    });
  }

  let deltaPelamar: number | null = null;
  let deltaRatio: number | null = null;
  let prevLabel: string | null = null;
  let velocityHarian: number | null = null;
  let accelFactor = 1.08;
  let momentum: MomentumTren = "STABIL";

  if (points.length >= 2) {
    const last = points[points.length - 1];
    const prev = points[points.length - 2];
    deltaPelamar = last.pelamar - prev.pelamar;
    deltaRatio = totalKuota > 0 ? round1((last.pelamar - prev.pelamar) / totalKuota) : null;
    prevLabel = prev.shortLabel;

    const latestDays = Math.max(0.25, (last.ts - prev.ts) / (1000 * 60 * 60 * 24));
    const latestRate = Math.max(0, (last.pelamar - prev.pelamar) / latestDays);

    if (points.length >= 3) {
      const prev2 = points[points.length - 3];
      const prevDays = Math.max(0.25, (prev.ts - prev2.ts) / (1000 * 60 * 60 * 24));
      const prevRate = Math.max(1, (prev.pelamar - prev2.pelamar) / prevDays);

      // Laju tertimbang (bobot 2 untuk interval terbaru, 1 untuk interval sebelumnya)
      velocityHarian = Math.round((latestRate * 2 + prevRate) / 3);

      // Akselerasi nyata per instansi
      const accelRatio = clamp(latestRate / prevRate, 0.7, 1.5);
      accelFactor = clamp(0.95 + (accelRatio - 1) * 0.45, 0.88, 1.32);

      if (accelRatio >= 1.18) {
        momentum = "LONJAKAN_CEPAT";
      } else if (accelRatio <= 0.88) {
        momentum = "MELANDAI";
      } else {
        momentum = "STABIL";
      }
    } else {
      velocityHarian = Math.round(latestRate);
    }
  }

  return {
    tren: points.map(({ date, shortLabel, pelamar, submit, ratio }) => ({ date, shortLabel, pelamar, submit, ratio })),
    deltaPelamar,
    deltaRatio,
    prevLabel,
    velocityHarian,
    accelFactor,
    momentum,
  };
}

export function getOrBuildCache(ds: Dataset): {
  instansiMap: Map<string, InstansiModelCache>;
  byProdiSlug: Map<string, Formasi[]>;
} {
  const key = `v2.3|${ds.hash ?? "none"}|${pelamarData.updatedAt}|${pelamarHistory.snapshots.length}`;
  if (globalForPrediksi.__prediksiCache?.key === key) {
    return {
      instansiMap: globalForPrediksi.__prediksiCache.instansiMap,
      byProdiSlug: globalForPrediksi.__prediksiCache.byProdiSlug,
    };
  }

  const byInstansi = new Map<string, Formasi[]>();
  const byProdiSlug = new Map<string, Formasi[]>();
  for (const f of ds.list) {
    const arr = byInstansi.get(f.instansi.slug);
    if (arr) arr.push(f);
    else byInstansi.set(f.instansi.slug, [f]);

    for (const p of f.prodi) {
      const pArr = byProdiSlug.get(p.slug);
      if (pArr) pArr.push(f);
      else byProdiSlug.set(p.slug, [f]);
    }
  }

  const updatedTs = Date.parse(pelamarData.updatedAt);
  const endTs = PENDAFTARAN_WINDOW.end.getTime();
  const sisaHari = Math.max(0, (endTs - updatedTs) / (1000 * 60 * 60 * 24));

  const instansiMap = new Map<string, InstansiModelCache>();

  for (const [slug, list] of byInstansi.entries()) {
    const instansiNama = list[0].instansi.nama;
    const totalKuota = list.reduce((s, f) => s + Math.max(0, f.jumlah), 0);
    const gajiVals = list.map(formasiGajiMid).filter((v): v is number => v !== null && v > 0);
    const gajiMed = median(gajiVals);

    const pelEntry = findPelamarEntry(instansiNama);
    const pelamar = pelEntry?.pelamar ?? null;
    const submit = pelEntry?.submit ?? null;
    const rasioInstansi = pelamar !== null && totalKuota > 0 ? pelamar / totalKuota : null;
    const rasioSubmitInstansi = submit !== null && totalKuota > 0 ? submit / totalKuota : null;
    const persenSubmit = pelamar && submit !== null ? (submit / pelamar) * 100 : null;

    const { tren, deltaPelamar, deltaRatio, prevLabel, velocityHarian, accelFactor, momentum } = buildInstansiTren(
      instansiNama,
      totalKuota,
    );

    let proyeksiRasioTutup: number | null = null;
    if (pelamar !== null && totalKuota > 0) {
      if (sisaHari <= 0 || velocityHarian === null) {
        proyeksiRasioTutup = pelamar / totalKuota;
      } else {
        const projectedPelamar = Math.min(pelamar * 1.65, pelamar + velocityHarian * sisaHari * accelFactor);
        proyeksiRasioTutup = projectedPelamar / totalKuota;
      }
    }

    const evals = list.map((f) => ({ f, ev: evaluateStructural(f, gajiMed) }));
    const sumWeight = evals.reduce((s, x) => s + x.ev.gravityWeight, 0);

    const computed = evals.map(({ f, ev }) => {
      const share = sumWeight > 0 ? ev.gravityWeight / sumWeight : 0;
      const kuota = Math.max(1, f.jumlah);
      const estPelamarMid = pelamar !== null ? pelamar * share : null;
      const estSubmitMid = submit !== null ? submit * share : null;
      const estRasioMid = estPelamarMid !== null ? estPelamarMid / kuota : null;
      const estSubmitRasioMid = estSubmitMid !== null ? estSubmitMid / kuota : null;
      return { f, ev, estPelamarMid, estSubmitMid, estRasioMid, estSubmitRasioMid };
    });

    const scoreArr = computed.map((c) => c.estRasioMid ?? c.ev.indeks).sort((a, b) => a - b);
    const byFormasiId = new Map<string, InstansiModelCache["byFormasiId"] extends Map<string, infer V> ? V : never>();

    for (const c of computed) {
      const val = c.estRasioMid ?? c.ev.indeks;
      const strictlyHigher = scoreArr.filter((x) => x > val).length;
      const lebihLonggarDariPersen = scoreArr.length > 1 ? Math.round((strictlyHigher / (scoreArr.length - 1)) * 100) : 50;
      byFormasiId.set(c.f.id, {
        eval: c.ev,
        estPelamarMid: c.estPelamarMid,
        estSubmitMid: c.estSubmitMid,
        estRasioMid: c.estRasioMid,
        estSubmitRasioMid: c.estSubmitRasioMid,
        lebihLonggarDariPersen,
      });
    }

    instansiMap.set(slug, {
      totalKuota,
      sumWeight,
      pelamar,
      submit,
      rasioInstansi,
      rasioSubmitInstansi,
      persenSubmit,
      deltaPelamar,
      deltaRatio,
      prevLabel,
      velocityHarian,
      momentum,
      proyeksiRasioTutup,
      tren,
      formasiCount: list.length,
      byFormasiId,
    });
  }

  globalForPrediksi.__prediksiCache = { key, instansiMap, byProdiSlug };
  return { instansiMap, byProdiSlug };
}
