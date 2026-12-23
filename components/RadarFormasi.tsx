"use client";

import Link from "next/link";
import { useState } from "react";
import { BellRing } from "lucide-react";
import { useRadar } from "@/lib/shortlist";
import { prettyJabatan } from "@/lib/normalize";

/** Perubahan pada formasi tersimpan. Tidak tampil sama sekali bila tidak ada yang berubah. */
export function RadarFormasi({ email }: { email: string }) {
  const { items, tandaiDibaca } = useRadar(email);
  const [busy, setBusy] = useState(false);
  if (!items.length) return null;

  return (
    <section aria-label="Perubahan formasi tersimpan" className="rounded-2xl border border-maroon-200/80 bg-maroon-50/70 px-4 py-3.5 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-[13.5px] font-semibold text-maroon-950">
          <BellRing aria-hidden className="size-4 text-maroon-700" />
          {items.length} formasi tersimpan berubah
        </h2>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await tandaiDibaca();
            setBusy(false);
          }}
          className="h-8 rounded-full bg-white px-3.5 text-[12px] font-medium text-maroon-900 ring-1 ring-maroon-200 hover:bg-maroon-100 disabled:opacity-60"
        >
          Tandai sudah dibaca
        </button>
      </div>
      <ul className="mt-2.5 space-y-2 text-[13px]">
        {items.slice(0, 8).map((r) => (
          <li key={r.formasiId}>
            {r.jabatan ? (
              <Link href={`/formasi/${r.formasiId}`} className="font-medium text-ink hover:text-maroon-600">
                {prettyJabatan(r.jabatan)}
              </Link>
            ) : (
              <span className="font-medium text-ink">Formasi yang dihapus</span>
            )}
            {r.instansi && <span className="text-muted"> · {r.instansi}</span>}
            <span className="block text-[12.5px] text-maroon-900">{r.perubahan.join(" · ")}</span>
          </li>
        ))}
      </ul>
      {items.length > 8 && <p className="mt-2 text-[12px] text-maroon-900">dan {items.length - 8} lainnya</p>}
    </section>
  );
}
