import { STEPS, type ConversionSummary, type Ratio } from "@/lib/analytics/metrics";
import { num } from "@/lib/format";
import { CountList } from "./page";
import { Empty } from "./ui";

function rate(n: number, base: number) {
  return base ? (n / base).toLocaleString("id-ID", { style: "percent", maximumFractionDigits: 1 }) : "—";
}

export function ConversionPanel({ data, days, local }: { data: ConversionSummary | null; days: number; local: boolean }) {
  if (!data) return <Empty title={local ? "Laporan konversi memerlukan PostgreSQL" : "Data konversi belum tersedia"} />;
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
    <div className="space-y-8 px-5 pt-3 pb-7 sm:px-6">
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-2">
        <section>
          <h2 className="text-[13.5px] font-semibold text-slate-900">Perjalanan pengunjung</h2>
          <p className="mt-0.5 text-[12.5px] text-slate-500">{days} hari terakhir, persentase dari tahap sebelumnya</p>
          <CountList className="mt-2" rows={STEPS.map(([key, label], i) => ({
            key, label, note: i ? rate(data.steps[i], data.steps[i - 1]) : undefined, value: num(data.steps[i]),
          }))} />
        </section>
        <section>
          <h2 className="text-[13.5px] font-semibold text-slate-900">Rasio per aktivitas</h2>
          <p className="mt-0.5 text-[12.5px] text-slate-500">Tanda — berarti belum ada sampel</p>
          <CountList className="mt-2" rows={ratios.map(([label, { converted, eligible }]) => ({
            key: label, label, note: `${num(converted)} / ${num(eligible)}`, value: rate(converted, eligible),
          }))} />
        </section>
      </div>
      <section>
        <div className="flex justify-between gap-2 text-[13.5px] font-semibold text-slate-900 tabular-nums">
          <h2>Pendapatan per kanal</h2><span>Rp{num(revenue)}</span>
        </div>
        {data.channels.length === 0 ? <p className="mt-2 text-[12.5px] text-slate-500">Belum ada pembayaran pada periode ini.</p> : (
          <CountList className="mt-2 max-h-64 overflow-auto" rows={data.channels.map((row) => ({ key: row.channel, label: row.channel, note: `${num(row.orders)} pesanan`, value: `Rp${num(row.revenue)}` }))} />
        )}
      </section>
      <details className="text-[12.5px] leading-5 text-slate-500">
        <summary className="cursor-pointer font-medium text-slate-700">Cara menghitung</summary>
        <ul className="mt-2 list-disc space-y-1.5 pl-4">
          <li>Tiap tahap menghitung browser unik yang melewati semua tahap sebelumnya secara berurutan. Setelah daftar, aktivitas mengikuti akun yang sama.</li>
          <li>Hanya kunjungan dengan pengenal browser baru yang dapat ditautkan. Trafik lama dan kunjungan tanpa cookie tetap masuk statistik kunjungan.</li>
          <li>Rasio dihitung terpisah, termasuk peserta yang melewati tahap tertentu.</li>
          <li>Pesanan dihitung setelah 24 jam atau saat statusnya final. Retensi memakai akun yang mendaftar pada periode sebelumnya sehingga hari pengamatan sudah selesai.</li>
          <li>Kanal adalah sumber kunjungan pertama saat mendaftar. Nominalnya pesanan lunas menurut tanggal bayar, termasuk pembelian ulang. Pesanan uji yang teridentifikasi dan voucher gratis dikecualikan.</li>
        </ul>
      </details>
    </div>
  );
}
