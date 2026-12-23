import type { Metadata } from "next";
import { Activity, AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { PageBanner } from "@/components/PageBanner";
import { Panel } from "@/components/Panel";
import { RelativeTime } from "@/components/RelativeTime";
import { Breadcrumbs } from "@/components/ui";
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
      ? { text: "Normal", icon: <CheckCircle2 aria-hidden className="size-5" />, iconClass: "bg-emerald-500", tagClass: "text-emerald-700" }
      : status === "stale"
        ? { text: "Data basi", icon: <AlertTriangle aria-hidden className="size-5" />, iconClass: "bg-maroon-600", tagClass: "text-maroon-600" }
        : { text: "Belum ada data", icon: <Activity aria-hidden className="size-5" />, iconClass: "bg-ink", tagClass: "text-muted" };

  return (
    <div className="container-page pb-20 pt-5 sm:pt-6">
      <PageBanner
        eyebrow={<Breadcrumbs items={[{ label: "Status" }]} />}
        title={
          <>
            Status sinkronisasi
            <br className="hidden sm:block" /> SSCASN BKN.
          </>
        }
        desc="Pemantauan otomatis penarikan data dari API publik SSCASN BKN setiap jam pada menit ke-5, lengkap dengan riwayat perubahan dan durasi."
        card={{
          icon: tone.icon,
          iconClass: tone.iconClass,
          title: <>Sistem {tone.text}</>,
          tag: status === "ok" ? "Berjalan lancar" : status === "stale" ? "Sinkronisasi terakhir gagal" : "Menunggu sync pertama",
          tagClass: tone.tagClass,
          foot: [
            <>
              <span className="font-semibold text-ink tabular-nums">{num(meta?.rows ?? 0)}</span> formasi
            </>,
            <>
              <span className="font-semibold text-ink tabular-nums">{num(meta?.totalKuota ?? 0)}</span> kuota
            </>,
          ],
        }}
        card2={{
          icon: <Clock aria-hidden className="size-4" />,
          iconClass: "bg-ink",
          title: (
            <>
              <span className="tabular-nums">
                {ok24}/{last24.length}
              </span>{" "}
              sukses
            </>
          ),
          tag: "24 jam terakhir",
          tagClass: "text-emerald-700",
        }}
        mobileStats={
          <>
            <span className="font-semibold text-ink">{tone.text}</span> ·{" "}
            <span className="font-semibold text-ink tabular-nums">
              {ok24}/{last24.length}
            </span>{" "}
            sukses (24 jam) · <span className="font-semibold text-ink tabular-nums">{num(meta?.rows ?? 0)}</span> baris
          </>
        }
      >
        <dl className="mt-5 grid max-w-2xl grid-cols-2 gap-y-3 divide-ink/10 sm:grid-cols-3 sm:divide-x">
          <div className="pr-4">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink/50">Cek terakhir</dt>
            <dd className="mt-1 text-[16px] font-semibold leading-snug text-ink">
              <RelativeTime iso={meta?.checkedAt ?? null} />
            </dd>
            <p className="text-[11px] text-ink/55">{tanggalJam(meta?.checkedAt)}</p>
          </div>
          <div className="sm:px-4">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink/50">Terakhir berubah</dt>
            <dd className="mt-1 text-[16px] font-semibold leading-snug text-ink">
              <RelativeTime iso={meta?.syncedAt ?? null} />
            </dd>
            <p className="text-[11px] text-ink/55">{tanggalJam(meta?.syncedAt)}</p>
          </div>
          <div className="col-span-2 sm:col-span-1 sm:pl-4">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink/50">Durasi terakhir</dt>
            <dd className="mt-1 text-[16px] font-semibold leading-snug tabular-nums text-ink">
              {meta?.durationMs ? `${num(meta.durationMs)} ms` : "–"}
            </dd>
            <p className="text-[11px] text-ink/55">Interval tiap 60 menit</p>
          </div>
        </dl>
      </PageBanner>

      {meta?.lastError && (
        <div role="alert" className="mt-5 flex items-start gap-2.5 rounded-2xl border border-maroon-200 bg-maroon-50 px-4 py-3 text-[13px] text-maroon-800">
          <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0 text-maroon-600" />
          <p>
            <strong>Galat terakhir ({tanggalJam(meta.lastAttemptAt)}):</strong> {meta.lastError}
          </p>
        </div>
      )}

      <div className="mt-6">
        <Panel title="Riwayat sinkronisasi" aside={`${num(log.length)} entri terakhir`}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm [&_tr>*:nth-child(n+3)]:hidden sm:[&_tr>*:nth-child(n+3)]:table-cell">
              <thead className="border-b border-[#F0F0F3] text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Waktu</th>
                  <th className="px-4 py-3 font-semibold">Hasil</th>
                  <th className="px-4 py-3 text-right font-semibold">Baris</th>
                  <th className="px-4 py-3 text-right font-semibold">Kuota</th>
                  <th className="px-4 py-3 text-right font-semibold">Durasi</th>
                  <th className="px-4 py-3 font-semibold">Perubahan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5F5F7]">
                {log.map((l) => (
                  <tr key={l.at} className="transition-colors hover:bg-[#FAFAFB]">
                    <td className="whitespace-nowrap px-4 py-3 text-xs font-medium tabular-nums text-ink sm:text-[13px]">{tanggalJam(l.at)}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {l.ok ? (
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium ${
                            l.changed ? "bg-emerald-50 text-emerald-700" : "bg-[#F5F5F7] text-ink/75"
                          }`}
                        >
                          <span aria-hidden className={`size-1.5 rounded-full ${l.changed ? "bg-emerald-500" : "bg-ink/40"}`} />
                          {l.changed ? "Data berubah" : "Tidak berubah"}
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full bg-maroon-50 px-2.5 py-0.5 text-[12px] font-medium text-maroon-700"
                          title={l.error ?? undefined}
                        >
                          <span aria-hidden className="size-1.5 rounded-full bg-maroon-600" />
                          Gagal
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-ink">{num(l.rows)}</td>
                    <td className="px-4 py-3 text-right font-medium tabular-nums text-ink">{num(l.totalKuota)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-muted">{num(l.durationMs)} ms</td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-muted">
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
                    <td colSpan={6} className="px-4 py-8 text-center text-[13px] text-muted">
                      Belum ada riwayat sinkronisasi.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </div>
  );
}
