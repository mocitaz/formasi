import type { Metadata } from "next";
import { SEO_LABEL } from "@/lib/site";
import Link from "next/link";
import { ChevronRight, GraduationCap, Layers } from "lucide-react";
import { JurusanDirectory, type PackedDirRow } from "@/components/JurusanDirectory";
import { FormasiHubTabs } from "@/components/FormasiHubTabs";
import { BannerLinks, PageBanner } from "@/components/PageBanner";
import { PageFaq, type FaqItem } from "@/components/PageFaq";
import { Breadcrumbs, EmptyData } from "@/components/ui";
import { getDataset, sumKuota } from "@/lib/data";
import { jenjangLabel, num } from "@/lib/format";
import { titleCase } from "@/lib/normalize";
import { wildcardSlug } from "@/lib/wildcard";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const ds = await getDataset();
  return {
    title: `Direktori ${num(ds.prodi.length)} jurusan formasi ${SEO_LABEL}`,
    description: "Semua program studi yang dibuka di formasi CASN 2026, dikelompokkan per jenjang A–Z, lengkap dengan jumlah formasi dan total kuota.",
    alternates: { canonical: "/jurusan" },
  };
}

export default async function JurusanIndex() {
  const ds = await getDataset();
  if (!ds.list.length) return <EmptyData />;
  const rows = ds.prodi.map((p): PackedDirRow => [p.slug, titleCase(p.label), titleCase(p.nama), p.jenjang, p.totalFormasi, p.totalKuota]);
  const top = [...ds.prodi].sort((a, b) => b.totalKuota - a.totalKuota).slice(0, 15);
  const totalWild = sumKuota(ds.list.filter((f) => f.terbukaSemuaJurusan.length > 0));
  const maxTop = top[0]?.totalKuota ?? 1;
  const jenjangList = [...new Set(ds.prodi.map((p) => p.jenjang))];
  const jenjangCount = jenjangList.length;
  const totalKuotaUnik = sumKuota(ds.list);
  const jenjangKuota: Record<string, number> = {
    ALL: sumKuota(ds.list.filter((f) => f.prodi.length > 0)),
  };
  for (const j of jenjangList) {
    jenjangKuota[j] = sumKuota(ds.list.filter((f) => f.prodi.some((p) => p.jenjang === j)));
  }

  return (
    <div className="bg-white">
      <PageBanner
        fullBleed
        eyebrow={<Breadcrumbs items={[{ label: "Jurusan" }]} />}
        title={`Direktori ${num(ds.prodi.length)} Jurusan.`}
        desc="Dipisah 1-to-1 persis sesuai teks resmi SSCASN BKN agar aman dari TMS administrasi."
        card={{
          icon: <GraduationCap aria-hidden className="size-5" />,
          iconClass: "bg-emerald-500",
          title: (
            <>
              <span className="tabular-nums">{num(ds.prodi.length)}</span> jurusan kanonik
            </>
          ),
          tag: "Prodi 1-to-1 SSCASN",
          tagClass: "text-emerald-700",
          foot: [
            <>
              <span className="font-semibold text-ink tabular-nums">{num(jenjangCount)}</span> jenjang
            </>,
            <>
              <span className="font-semibold text-ink tabular-nums">{num(totalKuotaUnik)}</span> kuota total
            </>,
          ],
        }}
        card2={{
          icon: <Layers aria-hidden className="size-4" />,
          iconClass: "bg-ink",
          title: (
            <>
              <span className="tabular-nums">{num(totalWild)}</span> kuota
            </>
          ),
          tag: "Semua jurusan",
          tagClass: "text-[#DC2626]",
        }}
        mobileStats={
          <>
            <span className="font-semibold text-ink tabular-nums">{num(jenjangCount)}</span> jenjang ·{" "}
            <span className="font-semibold text-ink tabular-nums">{num(totalWild)}</span> kuota terbuka semua jurusan
          </>
        }
      >
        {ds.wildcard.length > 0 && (
          <BannerLinks label="Semua jurusan:">
            {ds.wildcard.map((w) => (
              <Link key={w.jenjang} href={`/jurusan/${wildcardSlug(w.jenjang)}`} className="group font-semibold text-ink transition-colors hover:text-[#DC2626]">
                {jenjangLabel(w.jenjang)} <span className="font-normal text-muted tabular-nums group-hover:text-[#DC2626]/70">{num(w.totalKuota)}</span>
              </Link>
            ))}
          </BannerLinks>
        )}
      </PageBanner>

      <div className="container-page space-y-10 pb-20 pt-8">
        <FormasiHubTabs active="jurusan" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <JurusanDirectory rows={rows} jenjangKuota={jenjangKuota} />

        <aside className="min-w-0">
          <div className="rounded-[26px] bg-[#F5F5F7] p-4 lg:sticky lg:top-20">
            <div className="flex items-baseline justify-between px-2 pb-1 pt-1">
              <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-ink">Kuota terbanyak</h2>
              <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Top {top.length}</span>
            </div>
            <p className="px-2 pb-2 text-[11.5px] leading-snug text-muted">Kuota dihitung penuh untuk tiap prodi yang diterima.</p>
            <ol className="space-y-1">
              {top.map((p, i) => (
                <li key={p.slug}>
                  <Link
                    href={`/jurusan/${p.slug}`}
                    className="group grid grid-cols-[26px_1fr_auto] items-center gap-x-2.5 rounded-xl bg-white px-2.5 py-2 transition-all duration-200 hover:-translate-y-px hover:shadow-[0_10px_24px_-14px_rgba(15,23,42,0.3)]"
                  >
                    <span
                      className={`inline-flex size-[26px] items-center justify-center rounded-full text-[11px] font-semibold tabular-nums ${i < 3 ? "bg-[#DC2626] text-white" : "bg-[#F5F5F7] text-muted"}`}
                    >
                      {i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium text-ink">{titleCase(p.label)}</span>
                      <span aria-hidden className="mt-1 block h-[3px] w-full overflow-hidden rounded-full bg-[#F0F0F3]">
                        <span className={`block h-full rounded-full ${i < 3 ? "bg-[#DC2626]" : "bg-ink"}`} style={{ width: `${(p.totalKuota / maxTop) * 100}%` }} />
                      </span>
                    </span>
                    <span className="text-[13px] font-semibold tracking-[-0.02em] text-ink tabular-nums">{num(p.totalKuota)}</span>
                  </Link>
                </li>
              ))}
            </ol>
            <Link href="/cari?sort=kuota" className="group mt-2 flex items-center justify-center gap-1 rounded-xl py-2 text-[13px] font-medium text-[#DC2626]">
              Cari formasi per kuota
              <ChevronRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </aside>
      </div>

      <PageFaq
        title="Pertanyaan seputar Direktori Jurusan CPNS"
        subtitle="Cara membaca kecocokan prodi 1-to-1 dan formasi terbuka semua jurusan."
        items={[
          {
            q: "Kenapa prodi dengan nama mirip (mis. S-1 Hukum dan S-1 Ilmu Hukum) dipisah?",
            a: "Di sistem SSCASN BKN, penulisan nomenklatur prodi dibedakan secara ketat. Portal CPNS memisahkannya 1-to-1 sesuai teks resmi SSCASN agar Anda tidak keliru melamar dan terhindar dari TMS administrasi.",
          },
          {
            q: "Bagaimana jika jurusan saya tidak muncul di direktori ini?",
            a: "Periksa formasi berkategori Semua Jurusan sesuai jenjang Anda (misalnya Semua Jurusan SLTA, D-III, atau S-1) karena banyak instansi membuka formasi lintas jurusan.",
          },
          {
            q: "Apakah angka kuota di tiap jurusan berarti khusus untuk 1 prodi saja?",
            a: "Kuota ditampilkan penuh untuk setiap formasi yang menerima jurusan tersebut. Satu formasi bisa diperebutkan bersama oleh beberapa prodi yang tercantum pada kualifikasi pendidikannya.",
          },
        ] satisfies FaqItem[]}
      />
      </div>
    </div>
  );
}
