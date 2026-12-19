import { formasiForProdi, getDataset, sumKuota } from "@/lib/data";
import { jenjangLabel, num } from "@/lib/format";
import { titleCase } from "@/lib/normalize";
import { OG_SIZE, ogImage } from "@/lib/og";
import { wildcardFromSlug } from "@/lib/wildcard";

export const alt = "Formasi CASN 2026 per jurusan";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 86400;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ds = await getDataset();
  const wj = wildcardFromSlug(slug);
  if (wj) {
    const list = ds.list.filter((f) => f.terbukaSemuaJurusan.includes(wj));
    return ogImage({ eyebrow: "Formasi CASN 2026", title: `Semua Jurusan ${jenjangLabel(wj)}`, subtitle: `${num(list.length)} formasi`, stat: { value: num(sumKuota(list)), label: "kuota" } });
  }
  const p = ds.prodiBySlug.get(slug);
  if (!p) return ogImage({ title: "Jurusan tidak ditemukan" });
  const { direct } = formasiForProdi(ds, p.slug, p.jenjang);
  return ogImage({
    eyebrow: "Formasi CASN 2026 untuk lulusan",
    title: titleCase(p.label),
    subtitle: `${num(direct.length)} formasi di ${num(p.instansi.length)} instansi`,
    stat: { value: num(sumKuota(direct)), label: "kuota" },
  });
}
