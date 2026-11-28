import type { Metadata } from "next";
import Link from "next/link";
import { InstansiLogo } from "@/components/InstansiLogo";
import { Breadcrumbs, PageHeader, SectionTitle, Stat, StatStrip } from "@/components/ui";
import { getDataset, sumKuota } from "@/lib/data";
import { gajiRange, num } from "@/lib/format";
import { getUpcomingInstansi, TOTAL_INSTANSI_TARGET } from "@/lib/instansi-catalog";
import { getInstansiLink } from "@/lib/instansi-links";
import { SELEKSI_LABEL } from "@/lib/site";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: `Daftar Instansi ${SELEKSI_LABEL}`,
  description: `Daftar lengkap instansi pembuka formasi ${SELEKSI_LABEL}: total kuota, jumlah jabatan, kisaran gaji, dan tautan portal resmi.`,
  alternates: { canonical: "/instansi" },
};

export default async function InstansiDirectoryPage() {
  const ds = await getDataset();
  const totalKuota = sumKuota(ds.list);

  const rows = ds.instansi.map((inst) => {
    const list = ds.list.filter((f) => f.instansi.slug === inst.slug);
    const mins = list.map((f) => f.gaji.min).filter((v): v is number => v !== null && v > 0);
    const maxs = list.map((f) => f.gaji.max ?? f.gaji.min).filter((v): v is number => v !== null && v > 0);
    const gajiMin = mins.length ? Math.min(...mins) : null;
    const gajiMax = maxs.length ? Math.max(...maxs) : null;
    const prodiCount = new Set(list.flatMap((f) => f.prodi.map((p) => p.slug))).size;
    return { inst, gajiMin, gajiMax, prodiCount, link: getInstansiLink(inst.nama) };
  });

  const maxKuota = rows[0]?.inst.totalKuota ?? 1;
  const upcoming = getUpcomingInstansi(ds.instansi);

  return (
    <div className="container-page pb-16 pt-8">
      <Breadcrumbs items={[{ label: "Instansi" }]} />
      <PageHeader
        title="Direktori instansi"
        desc={
          <>
            Daftar {TOTAL_INSTANSI_TARGET} instansi {SELEKSI_LABEL}. Saat ini <strong className="font-medium text-ink">{num(ds.instansi.length)} instansi</strong>{" "}
            sudah merilis formasi di SSCASN, sementara <strong className="font-medium text-ink">{num(upcoming.length)} instansi</strong> lainnya masih menunggu update BKN.
          </>
        }
      />

      <StatStrip className="mt-7">
        <Stat label="Sudah rilis" value={`${num(ds.instansi.length)} / ${TOTAL_INSTANSI_TARGET}`} sub={upcoming.length ? `${num(upcoming.length)} belum update` : "Lengkap"} />
        <Stat label="Total kuota" value={<span className="text-[#B91C1C]">{num(totalKuota)}</span>} />
        <Stat label="Total formasi" value={num(ds.list.length)} />
        <Stat label="Jabatan unik" value={num(ds.jabatan.length)} />
      </StatStrip>

      <div className="mt-8 overflow-x-auto rounded-3xl border border-line/80 bg-white p-6 sm:p-8">
        <table className="w-full min-w-[680px] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              <th scope="col" className="pb-2.5 font-normal">Instansi</th>
              <th scope="col" className="pb-2.5 text-right font-normal">Jabatan</th>
              <th scope="col" className="pb-2.5 text-right font-normal">Prodi</th>
              <th scope="col" className="pb-2.5 text-right font-normal">Kisaran gaji</th>
              <th scope="col" className="pb-2.5 text-right font-normal">Kuota</th>
              <th scope="col" className="pb-2.5 text-right font-normal">Portal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map(({ inst, gajiMin, gajiMax, prodiCount, link }) => (
              <tr key={inst.slug} className="group">
                <td className="py-3.5 pr-4">
                  <Link href={`/instansi/${inst.slug}`} className="flex items-center gap-3">
                    <InstansiLogo nama={inst.nama} logo={inst.logo} singkatan={inst.singkatan} size={32} />
                    <div className="min-w-0 flex-1">
                      <span className="block font-medium text-ink group-hover:text-[#B91C1C]">{inst.nama}</span>
                      <span aria-hidden className="mt-1.5 block h-1 w-40 max-w-full overflow-hidden rounded-full bg-surface">
                        <span className="block h-full rounded-full bg-[#B91C1C]" style={{ width: `${Math.max(3, (inst.totalKuota / maxKuota) * 100)}%` }} />
                      </span>
                    </div>
                  </Link>
                </td>
                <td className="num py-3.5 pl-4 text-right text-muted">{num(inst.jabatanCount)}</td>
                <td className="num py-3.5 pl-4 text-right text-muted">{num(prodiCount)}</td>
                <td className="num py-3.5 pl-4 text-right text-ink">{gajiRange(gajiMin, gajiMax) ?? "–"}</td>
                <td className="num py-3.5 pl-4 text-right font-semibold text-ink">
                  {num(inst.totalKuota)}
                  <span className="block text-[11px] font-normal text-muted">{num(inst.totalFormasi)} formasi</span>
                </td>
                <td className="py-3.5 pl-4 text-right">
                  {link ? (
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-muted underline underline-offset-4 hover:text-[#B91C1C]"
                    >
                      Resmi ↗
                    </a>
                  ) : (
                    <span className="text-xs text-muted">–</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {upcoming.length > 0 && (
        <section className="mt-10 rounded-3xl border border-dashed border-line bg-surface/40 p-6 sm:p-8">
          <SectionTitle aside={`${num(upcoming.length)} instansi`}>Belum update di SSCASN</SectionTitle>
          <p className="-mt-2 mb-5 text-xs leading-relaxed text-muted">
            Instansi berikut termasuk dalam daftar {TOTAL_INSTANSI_TARGET} instansi {SELEKSI_LABEL}, namun formasinya belum dipublikasikan di API SSCASN BKN. Data akan muncul otomatis maksimal 1 jam setelah BKN merilisnya.
          </p>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((u) => (
              <li key={u.slug} className="flex items-center justify-between gap-3 rounded-2xl border border-line/70 bg-white px-3.5 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <InstansiLogo nama={u.nama} logo={u.logo} singkatan={u.singkatan} size={32} className="opacity-80" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-ink" title={u.nama}>
                      {u.nama}
                    </div>
                    <div className="text-[11px] text-muted">{u.singkatan}</div>
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-line bg-white px-2 py-0.5 text-[11px] font-medium text-muted">Belum update</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
