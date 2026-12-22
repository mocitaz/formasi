export type ZonaPersaingan = "LONGGAR" | "SEDANG" | "KETAT" | "SANGAT_KETAT";
export type TingkatKeyakinan = "TINGGI" | "SEDANG" | "LUAS";
export type ArahFaktor = "meringankan" | "memperketat" | "netral";
export type MomentumTren = "LONJAKAN_CEPAT" | "STABIL" | "MELANDAI";
export type StabilitasFormasi = "STABIL" | "SEDANG" | "RAWAN_LONJAKAN";

export type FaktorPersaingan = {
  id: string;
  label: string;
  alasan: string;
  arah: ArahFaktor;
  pengali: number;
};

export type TrenPoint = {
  date: string;
  shortLabel: string;
  pelamar: number;
  submit: number;
  ratio: number;
};

export type AlternatifFormasi = {
  id: string;
  jabatan: string;
  instansi: string;
  instansiSingkatan: string | null;
  instansiLogo: string | null;
  lokasi: string;
  kuota: number;
  estPelamarMin: number;
  estPelamarMax: number;
  estRasioMin: number;
  estRasioMax: number;
  estRasioMid: number;
  zona: ZonaPersaingan;
};

export type PrediksiPersaingan = {
  /** True bila instansi memiliki data resmi BKN di pelamar.json */
  hasBknData: boolean;
  updatedLabel: string;
  updatedAt: string;

  /** Fakta resmi BKN tingkat instansi */
  instansi: {
    nama: string;
    singkatan: string | null;
    logo: string | null;
    totalKuota: number;
    pelamar: number | null;
    submit: number | null;
    persenSubmit: number | null;
    rasio: number | null;
    rasioSubmit: number | null;
    deltaPelamar: number | null;
    deltaRatio: number | null;
    prevLabel: string | null;
    velocityHarian: number | null;
    momentum: MomentumTren;
    proyeksiRasioTutup: number | null;
    sisaHariTutup: number;
    pendaftaranTutup: boolean;
    tren: TrenPoint[];
  };

  /** Estimasi Gravity Allocation khusus formasi ini */
  estimasi: {
    rasioMin: number | null;
    rasioMax: number | null;
    rasioMid: number | null;
    rasioSubmitMid: number | null;
    pelamarMin: number | null;
    pelamarMax: number | null;
    pelamarMid: number | null;
    pelamarSubmitMid: number | null;
    proyeksiPelamarTutupMid: number | null;
    proyeksiRasioTutupMid: number | null;
    /** 0..100: lebih longgar dari X% formasi lain di instansi yang sama */
    lebihLonggarDariPersen: number;
    jumlahFormasiSeinstansi: number;
    indeksStruktural: number;
    zona: ZonaPersaingan;
    stabilitas: StabilitasFormasi;
    keyakinan: TingkatKeyakinan;
    marginPersen: number;
  };

  /** Peluang matematis masuk Top 3× kuota SKB & target SKD */
  skb: {
    slotSkb: number;
    peluangLolosSkbPct: number | null;
    targetSkdMin: number;
    targetSkdMax: number;
  };

  /** Breakdown faktor pembentuk estimasi (transparan) */
  faktor: FaktorPersaingan[];

  /** 1 kalimat kesimpulan lugas yang mudah dipahami user */
  ringkasan: string;

  /** Maks 3 formasi alternatif lintas instansi di prodi & jenjang yang cocok */
  alternatif: AlternatifFormasi[];
};
