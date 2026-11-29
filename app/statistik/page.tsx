import type { Metadata } from "next";
import Link from "next/link";
import { InstansiLogo } from "@/components/InstansiLogo";
import { Reveal } from "@/components/Reveal";
import { BarChart3, Wallet } from "lucide-react";
import { PageBanner } from "@/components/PageBanner";
import { Breadcrumbs } from "@/components/ui";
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
  const topJabatanGaji = [...jabMap.values()].sort((a, b) => b.max - a.max || b.kuota - a.kuota).slice(0, 12);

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
  // Jumlah baris disamakan per pasangan panel agar tinggi kartu seimbang
  const ROW1 = Math.min(12, instansiGaji.length, topJabatanGaji.length);
  const instansiRows = instansiGaji.slice(0, ROW1);
  const jabatanRows = topJabatanGaji.slice(0, ROW1);
  const topProdi = [...ds.prodi].sort((a, b) => b.totalKuota - a.totalKuota).slice(0, jenjangStats.length);
  const gajiScale = Math.max(1, topInstMax);
  const JENIS_COLORS = ["#0F172A", "#DC2626", "#64748B", "#94A3B8", "#CBD5E1", "#475569"];

  return (
    <div className="container-page pb-20 pt-5 sm:pt-6">
      <PageBanner
        eyebrow={<Breadcrumbs items={[{ label: "Statistik" }]} />}
        title={
          <>
            Analitik gaji & kuota
            <br className="hidden sm:block" /> CASN 2026.
          </>
        }
        desc={`Kisaran penghasilan, sebaran jenjang, dan komposisi formasi ${SELEKSI_LABEL} dari data resmi SSCASN BKN.`}
        card={{
          icon: <Wallet aria-hidden className="size-5" />,
          iconClass: "bg-emerald-500",
          title: <>Gaji tertinggi {gajiRange(null, highestGaji) ?? "–"}</>,
          tag: "Per bulan",
          tagClass: "text-emerald-700",
          foot: [
            <>
              Median <span className="font-semibold text-ink tabular-nums">{gajiRange(null, medianGaji) ?? "–"}</span>
            </>,
            <>
              <span className="font-semibold text-ink tabular-nums">{num(instansiGaji.length)}</span> instansi
            </>,
          ],
        }}
        card2={{
          icon: <BarChart3 aria-hidden className="size-4" />,
          iconClass: "bg-ink",
          title: (
            <>
              <span className="tabular-nums">{num(totalKuota)}</span> kuota
            </>
          ),
          tag: `${num(ds.list.length)} formasi`,
          tagClass: "text-[#DC2626]",
        }}
      >
        <dl className="mt-5 grid max-w-lg grid-cols-3 divide-x divide-ink/10">
          {[
            { k: "Total kuota", v: num(totalKuota), red: true },
            { k: "Butuh STR", v: num(butuhStr.length) },
            { k: "Ramah disabilitas", v: num(ramahDis.length) },
          ].map((m, i) => (
            <div key={m.k} className={i === 0 ? "pr-4" : "px-4"}>
              <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink/50">{m.k}</dt>
              <dd className={`mt-1 text-[22px] font-semibold leading-none tracking-[-0.04em] tabular-nums sm:text-[26px] ${m.red ? "text-[#DC2626]" : "text-ink"}`}>{m.v}</dd>
            </div>
          ))}
        </dl>
      </PageBanner>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Gaji per instansi: bar rentang min–maks */}
        <Reveal className="h-full">
          <Panel title="Kisaran gaji per instansi" aside="Batas atas tertinggi">
            <ol>
              {instansiRows.map(({ inst, min, max }, i) => (
                <li key={inst.slug} className="border-b border-[#F5F5F7] last:border-b-0">
                  <Link href={`/instansi/${inst.slug}`} className="group grid h-14 grid-cols-[36px_1fr_auto] items-center gap-x-3 px-4 transition-colors hover:bg-[#FAFAFB]">
                    <span className="inline-flex size-9 items-center justify-center rounded-xl bg-[#F5F5F7]">
                      <InstansiLogo nama={inst.nama} logo={inst.logo} singkatan={inst.singkatan} size={24} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium text-ink transition-colors group-hover:text-[#DC2626]">{inst.nama}</span>
                      <span aria-hidden className="relative mt-1.5 block h-1.5 w-full rounded-full bg-[#F0F0F3]">
                        <span
                          className={`absolute inset-y-0 origin-left scale-x-0 rounded-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[shown=true]/reveal:scale-x-100 ${i < 3 ? "bg-[#DC2626]" : "bg-ink/80"}`}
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

        {/* Jabatan gaji tertinggi */}
        <Reveal delay={80} className="h-full">
          <Panel title="Jabatan dengan gaji tertinggi" aside={`Top ${jabatanRows.length}`}>
            <ol>
              {jabatanRows.map((j, idx) => (
                <li key={j.slug} className="border-b border-[#F5F5F7] last:border-b-0">
                  <Link href={`/jabatan/${j.slug}`} className="group grid h-14 grid-cols-[26px_1fr_auto] items-center gap-x-3 px-4 transition-colors hover:bg-[#FAFAFB]">
                    <span
                      className={`inline-flex size-[26px] items-center justify-center rounded-full text-[11px] font-semibold tabular-nums ${idx < 3 ? "bg-[#DC2626] text-white" : "bg-[#F5F5F7] text-muted"}`}
                    >
                      {idx + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium text-ink transition-colors group-hover:text-[#DC2626]">{prettyJabatan(j.nama)}</span>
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

        {/* Jenjang */}
        <Reveal className="h-full">
          <Panel title="Distribusi per jenjang" aside="Formasi yang menerima jenjang">
            <ul>
              {jenjangStats.map((x, i) => (
                <li key={x.jenjang} className="border-b border-[#F5F5F7] last:border-b-0">
                  <Link
                    href={`/cari?jenjang=${encodeURIComponent(x.jenjang)}`}
                    className="group flex h-14 items-center gap-3 px-4 transition-colors hover:bg-[#FAFAFB]"
                  >
                    <span className="w-[72px] shrink-0 truncate text-[13px] font-semibold text-ink transition-colors group-hover:text-[#DC2626]">{jenjangLabel(x.jenjang)}</span>
                    <span aria-hidden className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[#F0F0F3]">
                      <span
                        className={`block h-full origin-left scale-x-0 rounded-full transition-[transform,background-color] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:bg-[#DC2626] group-data-[shown=true]/reveal:scale-x-100 ${x.kuota === maxJenKuota ? "bg-[#DC2626]" : "bg-ink/85"}`}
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

        {/* Top prodi */}
        <Reveal delay={80} className="h-full">
          <Panel title="Prodi dengan kuota terbanyak" aside="Teks persis SSCASN">
            <ol>
              {topProdi.map((p, i) => (
                <li key={p.slug} className="border-b border-[#F5F5F7] last:border-b-0">
                  <Link href={`/jurusan/${p.slug}`} className="group grid h-14 grid-cols-[26px_1fr_auto] items-center gap-x-3 px-4 transition-colors hover:bg-[#FAFAFB]">
                    <span
                      className={`inline-flex size-[26px] items-center justify-center rounded-full text-[11px] font-semibold tabular-nums ${i < 3 ? "bg-[#DC2626] text-white" : "bg-[#F5F5F7] text-muted"}`}
                    >
                      {i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium text-ink transition-colors group-hover:text-[#DC2626]">{titleCase(p.label)}</span>
                      <span aria-hidden className="mt-1.5 block h-1 overflow-hidden rounded-full bg-[#F0F0F3]">
                        <span
                          className={`block h-full origin-left scale-x-0 rounded-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[shown=true]/reveal:scale-x-100 ${i < 3 ? "bg-[#DC2626]" : "bg-ink/80"}`}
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

      {/* Komposisi jenis formasi: bar bertumpuk + legenda */}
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
                  <Link href={`/cari?jenis=${encodeURIComponent(k)}`} className="group flex items-center justify-between gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-[#FAFAFB]">
                    <span className="flex min-w-0 items-center gap-2">
                      <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: JENIS_COLORS[i % JENIS_COLORS.length] }} />
                      <span className="truncate text-[13px] font-medium text-ink group-hover:text-[#DC2626]">{titleCase(k)}</span>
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
}

function Panel({ title, aside, children }: { title: string; aside?: string; children: React.ReactNode }) {
  return (
    <section className="flex h-full flex-col rounded-[24px] bg-[#F5F5F7] p-3">
      <div className="flex items-baseline justify-between gap-3 px-2 pb-2.5 pt-1">
        <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-ink">{title}</h2>
        {aside && <span className="truncate text-[12px] text-muted">{aside}</span>}
      </div>
      <div className="flex-1 overflow-hidden rounded-2xl bg-white">{children}</div>
    </section>
  );
}
