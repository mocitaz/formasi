import type { Metadata } from "next";
import { Breadcrumbs, PageHeader, SectionTitle, Stat, StatStrip } from "@/components/ui";
import { RelativeTime } from "@/components/RelativeTime";
import { getMeta, getSyncLog } from "@/lib/data";
import { num, tanggalJam } from "@/lib/format";

export const revalidate = 600;

export const metadata: Metadata = {
  title: "Status sinkronisasi",
  description: "Waktu sinkronisasi terakhir data formasi dari SSCASN BKN, durasi, jumlah baris, dan riwayat 24 jam.",
  alternates: { canonical: "/status" },
  robots: { index: false },
};

export default async function StatusPage() {
  const [meta, log] = await Promise.all([getMeta(), getSyncLog()]);
  const since = Date.now() - 24 * 3600 * 1000;
  const last24 = log.filter((l) => new Date(l.at).getTime() >= since);
  const ok24 = last24.filter((l) => l.ok).length;
  const status = meta?.status ?? "empty";
  const tone =
    status === "ok"
      ? { text: "Normal", dot: "bg-success", cls: "text-success" }
      : status === "stale"
        ? { text: "Data basi, sinkronisasi terakhir gagal", dot: "bg-[#B91C1C]", cls: "text-[#B91C1C]" }
        : { text: "Belum ada data", dot: "bg-muted", cls: "text-muted" };

  return (
    <div className="container-page pb-16 pt-6">
      <Breadcrumbs items={[{ label: "Status" }]} />
      <PageHeader
        title="Status sinkronisasi"
        desc={
          <>
            <span className={`inline-flex items-center gap-1.5 font-medium ${tone.cls}`}>
              <span aria-hidden className={`size-1.5 rounded-full ${tone.dot}`} />
              {tone.text}
            </span>
            <span className="ml-2">Diambil dari API SSCASN BKN setiap jam, menit ke-5.</span>
          </>
        }
      />

      <StatStrip className="mt-6">
        <Stat label="Cek terakhir berhasil" value={<RelativeTime iso={meta?.checkedAt ?? null} className="text-xl" />} sub={tanggalJam(meta?.checkedAt)} />
        <Stat label="Data terakhir berubah" value={<RelativeTime iso={meta?.syncedAt ?? null} className="text-xl" />} sub={tanggalJam(meta?.syncedAt)} />
        <Stat label="Jumlah baris" value={num(meta?.rows ?? 0)} sub={`${num(meta?.totalKuota ?? 0)} kuota`} />
        <Stat label="Sukses 24 jam" value={`${ok24}/${last24.length}`} sub={meta?.durationMs ? `durasi terakhir ${num(meta.durationMs)} ms` : undefined} />
      </StatStrip>
      {meta?.lastError && (
        <p className="mt-3 text-sm text-[#B91C1C]">
          Galat terakhir ({tanggalJam(meta.lastAttemptAt)}): {meta.lastError}
        </p>
      )}

      <section className="mt-12">
        <SectionTitle aside={`${log.length} entri`}>Riwayat sinkronisasi</SectionTitle>
        <div className="overflow-x-auto">
          <table className="w-full text-sm [&_tr>*:nth-child(n+3)]:hidden sm:[&_tr>*:nth-child(n+3)]:table-cell">
            <thead className="text-left text-xs text-muted">
              <tr className="border-b border-line">
                <th className="py-2.5 pr-4 font-normal">Waktu</th>
                <th className="py-2.5 pr-4 font-normal">Hasil</th>
                <th className="py-2.5 pr-4 text-right font-normal">Baris</th>
                <th className="py-2.5 pr-4 text-right font-normal">Kuota</th>
                <th className="py-2.5 pr-4 text-right font-normal">Durasi</th>
                <th className="py-2.5 pr-4 font-normal">Perubahan</th>
              </tr>
            </thead>
            <tbody>
              {log.map((l) => (
                <tr key={l.at} className="border-b border-line">
                  <td className="num whitespace-nowrap py-2.5 pr-4 text-xs sm:text-sm">{tanggalJam(l.at)}</td>
                  <td className="whitespace-nowrap py-2.5 pr-4">
                    {l.ok ? (
                      <span className="text-success">{l.changed ? "Berhasil · data berubah" : "Berhasil · tidak berubah"}</span>
                    ) : (
                      <span className="font-medium text-[#B91C1C]" title={l.error ?? undefined}>
                        Gagal
                      </span>
                    )}
                  </td>
                  <td className="num py-2.5 pr-4 text-right">{num(l.rows)}</td>
                  <td className="num py-2.5 pr-4 text-right">{num(l.totalKuota)}</td>
                  <td className="num whitespace-nowrap py-2.5 pr-4 text-right">{num(l.durationMs)} ms</td>
                  <td className="whitespace-nowrap py-2.5 pr-4 text-xs text-muted">
                    {l.diff
                      ? l.diff.baru === 0 && l.diff.dihapus === 0 && l.diff.kuota === 0
                        ? "Pembaruan detail (gaji/syarat/metadata)"
                        : `${num(l.diff.baru)} baru · ${num(l.diff.dihapus)} dihapus · ${num(l.diff.kuota)} kuota berubah`
                      : l.error ?? "–"}
                  </td>
                </tr>
              ))}
              {!log.length && (
                <tr>
                  <td colSpan={6} className="px-4 py-3 text-muted">
                    Belum ada riwayat.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
