import type { TingkatKeyakinan, FaktorPersaingan } from "@/lib/prediksi/types";

export function getConfidence(formasiCount: number): { keyakinan: TingkatKeyakinan; marginPersen: number } {
  if (formasiCount <= 30) return { keyakinan: "TINGGI", marginPersen: 15 };
  if (formasiCount <= 250) return { keyakinan: "SEDANG", marginPersen: 22 };
  return { keyakinan: "LUAS", marginPersen: 28 };
}

export function buildRingkasan(input: {
  hasBknData: boolean;
  rasioMid: number | null;
  rasioInstansi: number | null;
  instansiShort: string;
  faktor: FaktorPersaingan[];
}): string {
  const topMeringankan = input.faktor.find((x) => x.arah === "meringankan");
  const topMemperketat = input.faktor.find((x) => x.arah === "memperketat");

  if (!input.hasBknData || input.rasioMid === null || input.rasioInstansi === null) {
    if (topMeringankan) {
      return `Dari struktur formasi, peluang terbantu oleh ${topMeringankan.label.toLowerCase()}. Pantau terus pembaruan pelamar resmi BKN.`;
    }
    return "Ringkasan disusun dari profil struktural formasi sambil menunggu rilis statistik pelamar resmi BKN untuk instansi ini.";
  }

  const ratioStr = input.rasioMid.toFixed(1).replace(".", ",");
  const instStr = input.rasioInstansi.toFixed(1).replace(".", ",");

  if (input.rasioMid < input.rasioInstansi * 0.85) {
    const sebab = topMeringankan ? ` terutama karena ${topMeringankan.label.toLowerCase()}` : "";
    return `Diperkirakan lebih longgar (~${ratioStr} pelamar/kursi) dibanding rata-rata ${input.instansiShort} (${instStr}×)${sebab}.`;
  }
  if (input.rasioMid > input.rasioInstansi * 1.15) {
    const sebab = topMemperketat ? ` dipicu oleh ${topMemperketat.label.toLowerCase()}` : "";
    return `Diperkirakan lebih padat (~${ratioStr} pelamar/kursi) dibanding rata-rata ${input.instansiShort} (${instStr}×)${sebab}.`;
  }
  return `Kepadatan diperkirakan sejalan dengan rata-rata ${input.instansiShort} (~${ratioStr} vs ${instStr} pelamar/kursi).`;
}
