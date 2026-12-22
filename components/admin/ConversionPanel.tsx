import { STEPS, type ConversionSummary, type Ratio } from "@/lib/analytics/metrics";
import { num } from "@/lib/format";
import { Panel, PanelHeader } from "./ui";

function rate(n: number, base: number) {
  return base ? (n / base).toLocaleString("id-ID", { style: "percent", maximumFractionDigits: 1 }) : "—";
}

export function ConversionPanel({ data, days, local }: { data: ConversionSummary | null; days: number; local: boolean }) {
  if (!data) return (
    <Panel>
      <p className="p-5 text-sm text-slate-600">{local ? "Laporan konversi memerlukan PostgreSQL." : "Data konversi belum tersedia. Coba muat ulang."}</p>
    </Panel>
  );
  const ratios: [string, Ratio][] = [
    ["Pengunjung → daftar", data.registration],
    ["Daftar → tryout gratis", data.tryout],
    ["Sesi gratis selesai", data.completion],
    ["Peserta gratis → pembeli", data.paid],
    ["Pesanan ditinggalkan", data.abandonment],
    ...data.retention.map(r => [`Kembali pada hari ke-${r.day}`, r] as [string, Ratio]),
  ];
  const revenue = data.channels.reduce((sum, row) => sum + row.revenue, 0);
  return (
    <Panel>
      <PanelHeader title={`Konversi · ${days} hari terakhir (WIB)`}
        desc="Setiap tahap menghitung browser unik yang melewati semua tahap sebelumnya secara berurutan. Setelah daftar, aktivitas mengikuti akun yang sama." />
      <div className="grid gap-6 px-5 py-5 sm:px-6 xl:grid-cols-2">
        <div>
          <div className="flex justify-between text-xs font-medium text-slate-500">
            <span>Tahap</span><span>Jumlah · dari tahap sebelumnya</span>
          </div>
          <ol className="mt-2 space-y-2">
            {STEPS.map(([key, label], i) => {
              const n = data.steps[i];
              return (
                <li key={key} className="relative overflow-hidden rounded-md bg-slate-50">
                  <div aria-hidden className="absolute inset-y-0 left-0 bg-slate-200/70" style={{ width: rateWidth(n, data.steps[0]) }} />
                  <div className="relative flex items-center gap-2 p-2 text-xs font-medium tabular-nums sm:text-[13px]">
                    <span className="w-5 text-slate-500">{i + 1}</span>
                    <span className="flex-1">{label}</span>
                    <strong>{num(n)}</strong>
                    <span className="w-14 text-right text-slate-600">{i ? rate(n, data.steps[i - 1]) : "—"}</span>
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="mt-3 text-xs leading-5 text-slate-500">Hanya kunjungan dengan pengenal browser baru yang dapat ditautkan. Trafik lama dan kunjungan tanpa cookie tetap masuk statistik kunjungan.</p>
        </div>
        <div>
          <h3 className="text-sm font-semibold">Rasio per aktivitas</h3>
          <p className="mt-1 text-xs leading-5 text-slate-500">Dihitung terpisah, termasuk peserta yang melewati tahap tertentu. Tanda — berarti belum ada sampel.</p>
          <dl className="mt-2 divide-y divide-slate-100">
            {ratios.map(([label, { converted, eligible }]) => (
              <div key={label} className="flex justify-between gap-2 py-2 text-[13px]">
                <dt>{label}</dt>
                <dd className="shrink-0 text-right tabular-nums">
                  <span className="mr-2 text-xs text-slate-500">{num(converted)} / {num(eligible)}</span>
                  <strong>{rate(converted, eligible)}</strong>
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs leading-5 text-slate-500">Pesanan dihitung setelah 24 jam atau saat statusnya final. Retensi memakai akun yang mendaftar pada periode sebelumnya sehingga hari pengamatan sudah selesai.</p>
        </div>
      </div>
      <div className="border-t border-slate-100 px-5 py-4 sm:px-6">
        <div className="flex flex-wrap justify-between gap-2 text-sm font-semibold">
          <h3>Pendapatan per kanal akuisisi</h3><span>Rp{num(revenue)}</span>
        </div>
        <p className="mt-1 text-xs leading-5 text-slate-500">Sumber kunjungan pertama saat mendaftar. Nominal pesanan lunas menurut tanggal bayar, termasuk pembelian ulang. Pesanan uji yang teridentifikasi dan voucher gratis dikecualikan.</p>
        {data.channels.length === 0 ? <p className="mt-3 text-sm text-slate-500">Belum ada pembayaran pada periode ini.</p> : (
          <div className="mt-3 max-h-64 overflow-auto">
            {data.channels.map(row => (
              <div key={row.channel} className="flex items-center gap-3 border-t border-slate-100 py-2 text-[13px] tabular-nums">
                <span className="flex-1 truncate">{row.channel}</span>
                <span className="text-slate-500">{num(row.orders)} pesanan</span>
                <span className="font-semibold">Rp{num(row.revenue)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </Panel>
  );
}

function rateWidth(n: number, base: number) {
  return base ? `${n * 100 / base}%` : "0%";
}
