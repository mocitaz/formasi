import type { Metadata } from "next";
import { Breadcrumbs, SectionTitle, Stat } from "@/components/ui";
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
  const badge =
    status === "ok"
      ? { text: "Normal", cls: "bg-success/10 text-success" }
      : status === "stale"
        ? { text: "Data basi: sinkronisasi terakhir gagal", cls: "bg-accent/10 text-accent" }
        : { text: "Belum ada data", cls: "bg-surface text-muted" };

  return (
    <div className="container-page py-6">
      <Breadcrumbs items={[{ label: "Status" }]} />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">Status sinkronisasi</h1>
        <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${badge.cls}`}>{badge.text}</span>
      </div>
      <p className="mt-1 text-sm text-muted">
        Sumber: <span className="num">{meta?.source ?? "-"}</span> · dijadwalkan tiap jam menit ke-5.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Cek terakhir berhasil" value={<RelativeTime iso={meta?.checkedAt ?? null} className="text-xl" />} sub={tanggalJam(meta?.checkedAt)} />
        <Stat label="Data terakhir berubah" value={<RelativeTime iso={meta?.syncedAt ?? null} className="text-xl" />} sub={tanggalJam(meta?.syncedAt)} />
        <Stat label="Jumlah baris" value={num(meta?.rows ?? 0)} sub={`${num(meta?.totalKuota ?? 0)} kuota`} />
        <Stat label="Sukses 24 jam" value={`${ok24}/${last24.length}`} sub={meta?.durationMs ? `durasi terakhir ${num(meta.durationMs)} ms` : undefined} />
      </div>
      {meta?.lastError && (
        <p className="mt-3 text-sm text-accent">
          Galat terakhir ({tanggalJam(meta.lastAttemptAt)}): {meta.lastError}
        </p>
      )}

      <section className="mt-10">
        <SectionTitle aside={`${log.length} entri`}>Riwayat sinkronisasi</SectionTitle>
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full text-sm">
            <thead className="bg-surface text-left text-xs text-muted">
              <tr>
                <th className="px-4 py-2 font-medium">Waktu</th>
                <th className="px-4 py-2 font-medium">Hasil</th>
                <th className="px-4 py-2 text-right font-medium">Baris</th>
                <th className="px-4 py-2 text-right font-medium">Kuota</th>
                <th className="px-4 py-2 text-right font-medium">Durasi</th>
                <th className="px-4 py-2 font-medium">Perubahan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {log.map((l) => (
                <tr key={l.at}>
                  <td className="num whitespace-nowrap px-4 py-2">{tanggalJam(l.at)}</td>
                  <td className="whitespace-nowrap px-4 py-2">
                    {l.ok ? (
                      <span className="text-success">{l.changed ? "Berhasil · data berubah" : "Berhasil · tidak berubah"}</span>
                    ) : (
                      <span className="text-accent" title={l.error ?? undefined}>
                        Gagal
                      </span>
                    )}
                  </td>
                  <td className="num px-4 py-2 text-right">{num(l.rows)}</td>
                  <td className="num px-4 py-2 text-right">{num(l.totalKuota)}</td>
                  <td className="num whitespace-nowrap px-4 py-2 text-right">{num(l.durationMs)} ms</td>
                  <td className="px-4 py-2 text-xs text-muted">
                    {l.diff ? `+${l.diff.baru} baru · −${l.diff.dihapus} dihapus · ${l.diff.kuota} kuota` : l.error ?? "–"}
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
