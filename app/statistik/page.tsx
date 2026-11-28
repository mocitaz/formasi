import type { Metadata } from "next";
import Link from "next/link";
import { InstansiLogo } from "@/components/InstansiLogo";
import { Reveal } from "@/components/Reveal";
import { Breadcrumbs, PageHeader, SectionTitle, Stat, StatStrip } from "@/components/ui";
import { getDataset, groupCount, sumKuota } from "@/lib/data";
import { gajiRange, jenjangLabel, num } from "@/lib/format";
import { prettyJabatan, titleCase } from "@/lib/normalize";
import { SELEKSI_LABEL } from "@/lib/site";
import { JENJANG_ORDER, type Jenjang } from "@/lib/types";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: `Statistik Gaji & Kuota ${SELEKSI_LABEL}`,
  description: `Analitik kisaran gaji tertinggi per instansi dan jabatan, distribusi kuota per jenjang, dan komposisi formasi ${SELEKSI_LABEL}.`,
  alternates: { canonical: "/statistik" },
};

function Bar({ value, max, color = "bg-[#B91C1C]" }: { value: number; max: number; color?: string }) {
  return (
    <span aria-hidden className="mt-1.5 block h-1.5 w-full overflow-hidden rounded-full bg-surface">
      <span className={`block h-full rounded-full ${color}`} style={{ width: `${Math.max(2, (value / Math.max(1, max)) * 100)}%` }} />
    </span>
  );
}

export default async function StatistikPage() {
  const ds = await getDataset();
  const totalKuota = sumKuota(ds.list);

  // Statistik gaji keseluruhan
  const allGajiMax = ds.list.map((f) => f.gaji.max ?? f.gaji.min).filter((v): v is number => v !== null && v > 0);
  const highestGaji = allGajiMax.length ? Math.max(...allGajiMax) : null;
  const sortedGaji = [...allGajiMax].sort((a, b) => a - b);
  const medianGaji = sortedGaji.length ? sortedGaji[Math.floor(sortedGaji.length / 2)] : null;

  // Ranking gaji per instansi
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

  // Top 15 jabatan dengan gaji tertinggi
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
  const topJabatanGaji = [...jabMap.values()].sort((a, b) => b.max - a.max || b.kuota - a.kuota).slice(0, 15);
  const topJabMax = topJabatanGaji[0]?.max ?? 1;

  // Distribusi kuota per jenjang (formasi yang menerima jenjang tsb)
  const jenjangStats = JENJANG_ORDER.map((j) => {
    const list = ds.list.filter((f) => f.terbukaSemuaJurusan.includes(j) || f.prodi.some((p) => p.jenjang === j));
    return { jenjang: j as Jenjang, formasi: list.length, kuota: sumKuota(list) };
  }).filter((x) => x.formasi > 0);
  const maxJenKuota = Math.max(1, ...jenjangStats.map((x) => x.kuota));

  // Komposisi jenis formasi, STR, disabilitas
  const jenisFormasi = groupCount(ds.list, (f) => f.jenisFormasi);
  const butuhStr = ds.list.filter((f) => f.butuhStr);
  const ramahDis = ds.list.filter((f) => f.disabilitas === true || f.jenisFormasi === "PENYANDANG DISABILITAS");
  const topProdi = [...ds.prodi].sort((a, b) => b.totalKuota - a.totalKuota).slice(0, 12);

  return (
    <div className="container-page pb-16 pt-8">
      <Breadcrumbs items={[{ label: "Statistik" }]} />
      <PageHeader
        title="Analitik gaji & kuota"
        desc={`Ringkasan kisaran penghasilan, sebaran jenjang pendidikan, dan komposisi formasi ${SELEKSI_LABEL} berdasarkan data SSCASN BKN.`}
      />

      <StatStrip className="mt-7">
        <Stat label="Total kuota" value={<span className="text-[#B91C1C]">{num(totalKuota)}</span>} sub={`${num(ds.list.length)} formasi`} />
        <Stat label="Gaji tertinggi" value={gajiRange(null, highestGaji) ?? "–"} sub="per bulan" />
        <Stat label="Median batas atas gaji" value={gajiRange(null, medianGaji) ?? "–"} sub="per bulan" />
        <Stat label="Butuh STR" value={num(butuhStr.length)} sub={`${num(ramahDis.length)} ramah disabilitas`} />
      </StatStrip>

      <Reveal>
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-3xl border border-line/80 bg-white p-6 sm:p-7">
            <SectionTitle aside="Diurutkan dari batas atas tertinggi">Kisaran gaji per instansi</SectionTitle>
            <ol className="divide-y divide-line/70 border-t border-line/70">
              {instansiGaji.map(({ inst, min, max }) => (
                <li key={inst.slug} className="py-3">
                  <Link href={`/instansi/${inst.slug}`} className="group block">
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex min-w-0 items-center gap-2.5">
                        <InstansiLogo nama={inst.nama} logo={inst.logo} singkatan={inst.singkatan} size={24} />
                        <span className="truncate text-sm font-medium text-ink group-hover:text-[#B91C1C]">{inst.nama}</span>
                      </span>
                      <span className="num shrink-0 text-sm font-semibold text-ink">{gajiRange(min, max)}</span>
                    </div>
                    <Bar value={max ?? 0} max={topInstMax} />
                  </Link>
                </li>
              ))}
            </ol>
          </section>

          <section className="rounded-3xl border border-line/80 bg-white p-6 sm:p-7">
            <SectionTitle aside="15 tertinggi">Jabatan dengan gaji tertinggi</SectionTitle>
            <ol className="divide-y divide-line/70 border-t border-line/70">
              {topJabatanGaji.map((j, idx) => (
                <li key={j.slug} className="py-2.5">
                  <Link href={`/jabatan/${j.slug}`} className="group block">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="min-w-0 truncate text-sm font-medium text-ink group-hover:text-[#B91C1C]">
                        <span className="num mr-2 text-xs text-muted">{String(idx + 1).padStart(2, "0")}</span>
                        {prettyJabatan(j.nama)}
                      </span>
                      <span className="num shrink-0 text-sm font-semibold text-ink">{gajiRange(j.min, j.max)}</span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between text-xs text-muted">
                      <span className="truncate pl-6">{j.instansi}</span>
                      <span className="num shrink-0">{num(j.kuota)} kuota</span>
                    </div>
                    <Bar value={j.max} max={topJabMax} color="bg-ink/80" />
                  </Link>
                </li>
              ))}
            </ol>
          </section>

          <section className="rounded-3xl border border-line/80 bg-white p-6 sm:p-7">
            <SectionTitle aside="Formasi yang menerima jenjang tersebut">Distribusi per jenjang pendidikan</SectionTitle>
            <ul className="divide-y divide-line/70 border-t border-line/70">
              {jenjangStats.map((x) => (
                <li key={x.jenjang} className="py-2.5">
                  <Link href={`/cari?jenjang=${encodeURIComponent(x.jenjang)}`} className="group block">
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="font-medium text-ink group-hover:text-[#B91C1C]">{jenjangLabel(x.jenjang)}</span>
                      <span className="num text-xs text-muted">
                        {num(x.formasi)} formasi · <strong className="font-semibold text-ink">{num(x.kuota)}</strong> kuota
                      </span>
                    </div>
                    <Bar value={x.kuota} max={maxJenKuota} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-3xl border border-line/80 bg-white p-6 sm:p-7">
            <SectionTitle aside="Berdasarkan teks persis SSCASN">12 prodi dengan kuota terbanyak</SectionTitle>
            <ol className="divide-y divide-line/70 border-t border-line/70">
              {topProdi.map((p, i) => (
                <li key={p.slug} className="py-2.5">
                  <Link href={`/jurusan/${p.slug}`} className="group block">
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="min-w-0 truncate font-medium text-ink group-hover:text-[#B91C1C]">
                        <span className="num mr-2 text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
                        {titleCase(p.label)}
                      </span>
                      <span className="num shrink-0 font-semibold text-ink">{num(p.totalKuota)}</span>
                    </div>
                    <Bar value={p.totalKuota} max={topProdi[0]?.totalKuota ?? 1} />
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </Reveal>

      <Reveal>
        <section className="mt-10 rounded-3xl border border-line/80 bg-surface/50 p-6 sm:p-8">
          <SectionTitle>Komposisi jenis formasi</SectionTitle>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {jenisFormasi.map(([k, v]) => (
              <Link
                key={k}
                href={`/cari?jenis=${encodeURIComponent(k)}`}
                className="rounded-2xl border border-line/80 bg-white p-4 transition-all duration-150 hover:-translate-y-0.5 hover:border-ink/30"
              >
                <div className="text-xs text-muted">{titleCase(k)}</div>
                <div className="num mt-1.5 text-2xl font-semibold text-ink">{num(v.kuota)}</div>
                <div className="num mt-0.5 text-xs text-muted">
                  {num(v.formasi)} formasi ({((v.kuota / Math.max(1, totalKuota)) * 100).toFixed(1).replace(".", ",")}%)
                </div>
              </Link>
            ))}
          </div>
        </section>
      </Reveal>
    </div>
  );
}
