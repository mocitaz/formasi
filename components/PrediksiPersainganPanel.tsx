import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { PELUANG, Peluang } from "@/components/Peluang";
import { fmtRasio, num } from "@/lib/format";
import type { PrediksiPersaingan, ZonaPersaingan } from "@/lib/prediksi-formasi";
import type { PeluangKey } from "@/lib/search-engine";

const TIER: Record<ZonaPersaingan, PeluangKey> = { LONGGAR: "longgar", SEDANG: "sedang", KETAT: "ketat", SANGAT_KETAT: "sangat-ketat" };

function fmtDec(v: number) {
  return v.toFixed(1).replace(".", ",");
}

function fmtPeluangPct(rasio: number) {
  const pct = Math.min(100, 100 / Math.max(1, rasio));
  if (pct >= 10) return `${Math.round(pct)}%`;
  if (pct >= 1) return `${pct.toFixed(1).replace(".", ",")}%`;
  return "<1%";
}

function fmtPeluangRange(rasioMin: number, rasioMax: number) {
  const low = fmtPeluangPct(rasioMax);
  const high = fmtPeluangPct(rasioMin);
  return low === high ? low : `${low}–${high}`;
}

/** Isi bagian "Persaingan" di halaman formasi; judul dan garis pemisahnya dari halaman. */
export function PrediksiPersainganPanel({ data }: { data: PrediksiPersaingan }) {
  const tier = TIER[data.estimasi.zona];
  const hasRange = data.hasBknData && data.estimasi.pelamarMin !== null && data.estimasi.pelamarMax !== null;
  const inst = data.instansi.singkatan || data.instansi.nama;
  const kuota = Math.max(1, Math.round(data.skb.slotSkb / 3));

  const angka = hasRange
    ? [
        {
          label: "Estimasi pelamar",
          value: `${num(data.estimasi.pelamarMin!)}–${num(data.estimasi.pelamarMax!)}`,
          sub: kuota > 1
            ? `Rasio ${fmtRasio(data.estimasi.rasioMin!)}–${fmtRasio(data.estimasi.rasioMax!)}`
            : `Peluang ${fmtPeluangRange(data.estimasi.rasioMin!, data.estimasi.rasioMax!)}`,
          cls: PELUANG[tier].text,
        },
        { label: "Skor SKD aman", value: `${data.skb.targetSkdMin}–${data.skb.targetSkdMax}`, sub: `${num(data.skb.slotSkb)} teratas lolos ke SKB` },
        {
          label: `Pelamar ${inst}`,
          value: num(data.instansi.pelamar!),
          sub: `Rasio ${fmtRasio(data.instansi.rasio!)}${data.instansi.persenSubmit !== null ? `, ${fmtDec(data.instansi.persenSubmit)}% submit` : ""}`,
        },
        { label: "Lebih longgar dari", value: `${data.estimasi.lebihLonggarDariPersen}%`, sub: `${num(data.estimasi.jumlahFormasiSeinstansi)} formasi ${inst}` },
      ]
    : [];

  return (
    <>
      <p className="mt-2 max-w-[68ch] text-[13.5px] leading-relaxed text-slate-600">
        <Peluang tier={tier} className="mr-2" />
        {data.ringkasan}
      </p>
      {hasRange ? (
        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-4">
          {angka.map((x) => (
            <div key={x.label} className="min-w-0">
              <dt className="truncate text-[12px] text-slate-500" title={x.label}>{x.label}</dt>
              <dd className={`mt-1.5 text-[19px] leading-none font-semibold tracking-tight tabular-nums ${x.cls ?? "text-ink"}`}>{x.value}</dd>
              <dd className="mt-2 text-[12px] leading-snug text-slate-500 tabular-nums">{x.sub}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-3 text-[13.5px] leading-relaxed text-slate-600">
          BKN belum merilis data pelamar instansi ini. Indeks keketatan formasi{" "}
          <strong className="font-semibold text-ink tabular-nums">{fmtDec(data.estimasi.indeksStruktural)}×</strong>.
        </p>
      )}
      {data.faktor.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-slate-700">
          {data.faktor.map((x) => {
            const ringan = x.arah === "meringankan";
            const Icon = ringan ? ArrowDownRight : ArrowUpRight;
            return (
              <li key={x.id} title={x.alasan} className="flex items-center gap-1.5">
                <Icon aria-hidden className={`size-3.5 shrink-0 ${ringan ? "text-emerald-600" : "text-maroon-600"}`} />
                {x.label}
                <span className="sr-only">({ringan ? "meringankan" : "memperketat"} persaingan)</span>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-6 text-[12px] leading-relaxed text-slate-500">
        Estimasi per formasi dihitung proporsional (±{data.estimasi.marginPersen}%) dari data pelamar BKN, {data.updatedLabel}.
      </p>
    </>
  );
}
