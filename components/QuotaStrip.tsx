import { Ticket } from "lucide-react";
import type { PackageQuota } from "@/lib/tryout/quota";

/** Sisa jatah paket premium CASN Basic/Pro di atas katalog. Tidak tampil bila akses tidak dibatasi jatah. */
export function QuotaStrip({ quota }: { quota: PackageQuota }) {
  const items = (["SKD", "SKB"] as const).flatMap((type) => {
    const slot = quota[type];
    return slot ? [{ type, ...slot }] : [];
  });
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border border-slate-200/85 bg-white px-3.5 py-2.5 text-[12.5px] text-slate-600">
      <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
        <Ticket aria-hidden className="size-4 text-maroon-600" /> Jatah paket premium
      </span>
      {items.map((x) => (
        <span
          key={x.type}
          className={`rounded-md px-2 py-0.5 font-semibold tabular-nums ${x.left > 0 ? "bg-slate-100 text-ink" : "bg-amber-50 text-amber-800"}`}
        >
          {x.left > 0 ? `Sisa ${x.left} dari ${x.total} ${x.type}` : `Jatah ${x.type} habis (${x.total} terpakai)`}
        </span>
      ))}
      <span className="text-[11.5px] text-slate-500">Jatah terpakai saat paket premium dimulai.</span>
    </div>
  );
}
