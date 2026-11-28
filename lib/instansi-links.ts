import linksJson from "@/data/instansi-links.json";

export type InstansiLink = { url: string; label: string };

const MAP = (linksJson as { instansi: Record<string, InstansiLink> }).instansi;

export function getInstansiLink(nama: string): InstansiLink | null {
  return MAP[nama] ?? null;
}
