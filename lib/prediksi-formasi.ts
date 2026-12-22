import pelamarData from "@/data/pelamar.json";
import type { Dataset } from "@/lib/data";
import type { Formasi } from "@/lib/types";
import type { PrediksiPersaingan, AlternatifFormasi } from "@/lib/prediksi/types";
import { getOrBuildCache } from "@/lib/prediksi/model";
import { getConfidence, buildRingkasan } from "@/lib/prediksi/summary";
import { round1, classifyZona, targetSkdFromRatio } from "@/lib/prediksi/metrics";
import { PENDAFTARAN_WINDOW } from "@/lib/jadwal";
import { lokasiLabel } from "@/lib/card";

export type {
  ZonaPersaingan,
  TingkatKeyakinan,
  ArahFaktor,
  MomentumTren,
  StabilitasFormasi,
  FaktorPersaingan,
  TrenPoint,
  AlternatifFormasi,
  PrediksiPersaingan,
} from "@/lib/prediksi/types";
export { classifyZona } from "@/lib/prediksi/metrics";

/**
 * Menghitung analisis & informasi persaingan murni berbasis data resmi BKN
 * (Gravity Allocation Model + akselerasi tren historis + 8 faktor struktural).
 */
export function getPrediksiFormasi(ds: Dataset, f: Formasi): PrediksiPersaingan {
  const { instansiMap: cache, byProdiSlug } = getOrBuildCache(ds);
  const instCache = cache.get(f.instansi.slug);
  const entry = instCache?.byFormasiId.get(f.id);

  const hasBknData = Boolean(instCache && instCache.pelamar !== null && instCache.rasioInstansi !== null);
  const formasiCount = instCache?.formasiCount ?? 1;
  const { keyakinan, marginPersen } = getConfidence(formasiCount);
  const margin = marginPersen / 100;

  const estRasioMid = entry?.estRasioMid ?? null;
  const estPelamarMid = entry?.estPelamarMid ?? null;
  const estSubmitMid = entry?.estSubmitMid ?? null;
  const estSubmitRasioMid = entry?.estSubmitRasioMid ?? null;
  const indeksStruktural = entry?.eval.indeks ?? 1;
  const faktor = entry?.eval.faktor ?? [];
  const stabilitas = entry?.eval.stabilitas ?? "SEDANG";
  const lebihLonggarDariPersen = entry?.lebihLonggarDariPersen ?? 50;

  const rasioMin = estRasioMid !== null ? Math.max(0.5, round1(estRasioMid * (1 - margin))) : null;
  const rasioMax = estRasioMid !== null ? Math.max(rasioMin ?? 1, round1(estRasioMid * (1 + margin))) : null;
  const pelamarMin = estPelamarMid !== null ? Math.max(1, Math.round(estPelamarMid * (1 - margin))) : null;
  const pelamarMax = estPelamarMid !== null ? Math.max(pelamarMin ?? 1, Math.round(estPelamarMid * (1 + margin))) : null;

  const growthMultiplier =
    instCache && instCache.rasioInstansi && instCache.proyeksiRasioTutup
      ? instCache.proyeksiRasioTutup / instCache.rasioInstansi
      : 1;
  const proyeksiRasioTutupMid = estRasioMid !== null ? round1(estRasioMid * growthMultiplier) : null;
  const proyeksiPelamarTutupMid = estPelamarMid !== null ? Math.max(1, Math.round(estPelamarMid * growthMultiplier)) : null;

  const zona = classifyZona(estRasioMid, indeksStruktural);

  const slotSkb = Math.max(1, f.jumlah) * 3;
  const peluangLolosSkbPct =
    estPelamarMid !== null && estPelamarMid > 0 ? Math.min(100, round1((slotSkb / estPelamarMid) * 100)) : null;
  const skdBand = targetSkdFromRatio(estRasioMid ?? instCache?.rasioInstansi ?? null);

  const updatedTs = Date.parse(pelamarData.updatedAt);
  const endTs = PENDAFTARAN_WINDOW.end.getTime();
  const pendaftaranTutup = Date.now() > endTs;
  const sisaHariTutup = Math.max(0, Math.ceil((endTs - updatedTs) / (1000 * 60 * 60 * 24)));

  // Cari hingga 3 alternatif relevan & terdiversifikasi via index byProdiSlug (O(k) cepat di VPS)
  const alternatif: AlternatifFormasi[] = [];
  if (hasBknData && estRasioMid !== null && estRasioMid >= 6 && f.prodi.length > 0) {
    const currentGroups = new Set(f.groupPendidikan.map((g) => g.toUpperCase()));
    const currentIsUmum = f.jenisFormasi.toUpperCase() === "UMUM";
    const currentNeedsFisik = entry?.eval.hasFisikRequirement ?? false;
    const currentNeedsStr = f.butuhStr;

    const seenCandidateIds = new Set<string>([f.id]);
    const candidates: (AlternatifFormasi & { sameInstansi: boolean })[] = [];
    for (const p of f.prodi) {
      const bucket = byProdiSlug.get(p.slug);
      if (!bucket) continue;
      for (const other of bucket) {
        if (seenCandidateIds.has(other.id)) continue;
        seenCandidateIds.add(other.id);
        if (currentIsUmum && other.jenisFormasi.toUpperCase() !== "UMUM") continue;
        if (currentGroups.size > 0 && !other.groupPendidikan.some((g) => currentGroups.has(g.toUpperCase()))) continue;
        // Jangan rekomendasikan formasi wajib STR untuk formasi non-STR
        if (!currentNeedsStr && other.butuhStr) continue;

        const oInst = cache.get(other.instansi.slug);
        const oEntry = oInst?.byFormasiId.get(other.id);
        if (!oInst || !oEntry || oEntry.estRasioMid === null) continue;
        // Jangan rekomendasikan formasi tes fisik / Polhut / Manggala Agni untuk formasi non-fisik
        if (!currentNeedsFisik && oEntry.eval.hasFisikRequirement) continue;
        if (oEntry.estRasioMid >= estRasioMid * 0.85) continue;

        const oConf = getConfidence(oInst.formasiCount);
        const om = oConf.marginPersen / 100;
        const oPelMid = oEntry.estPelamarMid ?? Math.round(oEntry.estRasioMid * Math.max(1, other.jumlah));
        candidates.push({
          id: other.id,
          jabatan: other.jabatan.nama,
          instansi: other.instansi.nama,
          instansiSingkatan: other.instansi.singkatan ?? null,
          instansiLogo: other.instansi.logo ?? null,
          lokasi: lokasiLabel(other.lokasi.nama, other.instansi.nama),
          kuota: other.jumlah,
          estPelamarMin: Math.max(1, Math.round(oPelMid * (1 - om))),
          estPelamarMax: Math.max(1, Math.round(oPelMid * (1 + om))),
          estRasioMin: Math.max(0.5, round1(oEntry.estRasioMid * (1 - om))),
          estRasioMax: round1(oEntry.estRasioMid * (1 + om)),
          estRasioMid: round1(oEntry.estRasioMid),
          zona: classifyZona(oEntry.estRasioMid, oEntry.eval.indeks),
          sameInstansi: other.instansi.slug === f.instansi.slug,
        });
      }
    }

    candidates.sort((a, b) => a.estRasioMid - b.estRasioMid || b.kuota - a.kuota);

    // Diversifikasi: maksimal 1 alternatif per instansi agar user melihat opsi lintas instansi
    const usedInstansi = new Set<string>();
    for (const c of candidates) {
      if (usedInstansi.has(c.instansi)) continue;
      usedInstansi.add(c.instansi);
      alternatif.push({
        id: c.id,
        jabatan: c.jabatan,
        instansi: c.instansi,
        instansiSingkatan: c.instansiSingkatan,
        instansiLogo: c.instansiLogo,
        lokasi: c.lokasi,
        kuota: c.kuota,
        estPelamarMin: c.estPelamarMin,
        estPelamarMax: c.estPelamarMax,
        estRasioMin: c.estRasioMin,
        estRasioMax: c.estRasioMax,
        estRasioMid: c.estRasioMid,
        zona: c.zona,
      });
      if (alternatif.length >= 3) break;
    }
  }

  const ringkasan = buildRingkasan({
    hasBknData,
    rasioMid: estRasioMid,
    rasioInstansi: instCache?.rasioInstansi ?? null,
    instansiShort: f.instansi.singkatan || f.instansi.nama,
    faktor,
  });

  return {
    hasBknData,
    updatedLabel: pelamarData.updatedLabel,
    updatedAt: pelamarData.updatedAt,
    instansi: {
      nama: f.instansi.nama,
      singkatan: f.instansi.singkatan ?? null,
      logo: f.instansi.logo ?? null,
      totalKuota: instCache?.totalKuota ?? f.jumlah,
      pelamar: instCache?.pelamar ?? null,
      submit: instCache?.submit ?? null,
      persenSubmit: instCache?.persenSubmit !== null && instCache?.persenSubmit !== undefined ? round1(instCache.persenSubmit) : null,
      rasio: instCache?.rasioInstansi !== null && instCache?.rasioInstansi !== undefined ? round1(instCache.rasioInstansi) : null,
      rasioSubmit:
        instCache?.rasioSubmitInstansi !== null && instCache?.rasioSubmitInstansi !== undefined
          ? round1(instCache.rasioSubmitInstansi)
          : null,
      deltaPelamar: instCache?.deltaPelamar ?? null,
      deltaRatio: instCache?.deltaRatio ?? null,
      prevLabel: instCache?.prevLabel ?? null,
      velocityHarian: instCache?.velocityHarian ?? null,
      momentum: instCache?.momentum ?? "STABIL",
      proyeksiRasioTutup:
        instCache?.proyeksiRasioTutup !== null && instCache?.proyeksiRasioTutup !== undefined
          ? round1(instCache.proyeksiRasioTutup)
          : null,
      sisaHariTutup,
      pendaftaranTutup,
      tren: instCache?.tren ?? [],
    },
    estimasi: {
      rasioMin,
      rasioMax,
      rasioMid: estRasioMid !== null ? round1(estRasioMid) : null,
      rasioSubmitMid: estSubmitRasioMid !== null ? round1(estSubmitRasioMid) : null,
      pelamarMin,
      pelamarMax,
      pelamarMid: estPelamarMid !== null ? Math.round(estPelamarMid) : null,
      pelamarSubmitMid: estSubmitMid !== null ? Math.max(1, Math.round(estSubmitMid)) : null,
      proyeksiPelamarTutupMid,
      proyeksiRasioTutupMid,
      lebihLonggarDariPersen,
      jumlahFormasiSeinstansi: formasiCount,
      indeksStruktural: round1(indeksStruktural),
      zona,
      stabilitas,
      keyakinan,
      marginPersen,
    },
    skb: {
      slotSkb,
      peluangLolosSkbPct,
      targetSkdMin: skdBand.min,
      targetSkdMax: skdBand.max,
    },
    faktor,
    ringkasan,
    alternatif,
  };
}
