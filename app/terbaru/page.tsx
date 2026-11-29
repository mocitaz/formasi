import type { Metadata } from "next";
import { Rss } from "lucide-react";
import { ChangeList, type LogoInfo, type SyncDiff } from "@/components/ChangeList";
import { Breadcrumbs } from "@/components/ui";
import { RelativeTime } from "@/components/RelativeTime";
import { getChanges, getDataset, getMeta, getSyncLog } from "@/lib/data";
import { num } from "@/lib/format";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Perubahan formasi terbaru",
  description: "Changelog formasi CASN: formasi baru, kuota berubah, dan formasi dihapus dari SSCASN BKN, terbaru di atas.",
  alternates: {
    canonical: "/terbaru",
    types: { "application/rss+xml": "/terbaru/feed.xml" },
  },
};

export default async function TerbaruPage() {
  const [changes, meta, ds, syncLog] = await Promise.all([getChanges(), getMeta(), getDataset(), getSyncLog()]);
  const logos: Record<string, LogoInfo> = Object.fromEntries(ds.instansi.map((i) => [i.nama, { logo: i.logo, singkatan: i.singkatan }]));
  const syncDiffs: Record<string, SyncDiff> = {};
  for (const entry of syncLog) {
    if (entry.diff) syncDiffs[entry.at] = entry.diff;
  }

  const batchTimes = [...new Set(changes.map((c) => c.at))];
  let totalBaru = 0;
  let totalKuota = 0;
  let totalDihapus = 0;
  for (const at of batchTimes) {
    const d = syncDiffs[at];
    if (d) {
      totalBaru += d.baru;
      totalKuota += d.kuota;
      totalDihapus += d.dihapus;
    } else {
      for (const c of changes) {
        if (c.at !== at) continue;
        if (c.type === "baru") totalBaru++;
        else if (c.type === "kuota") totalKuota++;
        else if (c.type === "dihapus") totalDihapus++;
      }
    }
  }
  const actualTotal = totalBaru + totalKuota + totalDihapus;
  const isTruncated = actualTotal > changes.length;
  const kuotaBaru = changes.filter((c) => c.type === "baru").reduce((a, c) => a + (c.after ?? 0), 0);

  return (
    <div className="container-page pb-20 pt-6 sm:pt-8">
      <Breadcrumbs items={[{ label: "Terbaru" }]} />

      <header className="mt-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="min-w-0">
          <h1 className="text-[28px] font-semibold leading-[1.1] tracking-[-0.035em] text-ink sm:text-[36px]">Perubahan terbaru</h1>
          <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-muted">
            Dicatat otomatis setiap sinkronisasi per jam dari API SSCASN BKN. Terbaru di atas.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[13px] text-muted">
          <span>
            Data terakhir berubah <RelativeTime iso={meta?.syncedAt ?? null} className="font-semibold text-ink" />
          </span>
          <a
            href="/terbaru/feed.xml"
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-white px-3 text-[12px] font-medium text-ink transition-colors hover:bg-surface"
          >
            <Rss aria-hidden className="size-3.5 text-[#DC2626]" />
            RSS Feed
          </a>
        </div>
      </header>

      {/* Ringkasan: angka polos dengan pemisah */}
      <dl className="mt-6 grid grid-cols-2 gap-y-4 border-y border-[#F0F0F3] py-4 sm:grid-cols-4 sm:divide-x sm:divide-[#F0F0F3]">
        {[
          { k: "Formasi baru", v: totalBaru, c: "text-emerald-600" },
          { k: "Kuota ditambahkan", v: kuotaBaru, c: "text-ink", note: isTruncated ? `dari ${num(changes.length)} rincian` : undefined },
          { k: "Kuota berubah", v: totalKuota, c: "text-[#DC2626]" },
          { k: "Dihapus", v: totalDihapus, c: "text-muted" },
        ].map((m, i) => (
          <div key={m.k} className={i === 0 ? "sm:pr-6" : "sm:px-6"}>
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">{m.k}</dt>
            <dd className={`mt-1 text-[26px] font-semibold leading-none tracking-[-0.04em] tabular-nums sm:text-[30px] ${m.v > 0 ? m.c : "text-[#C7C7CC]"}`}>{num(m.v)}</dd>
            {m.note && <p className="mt-1 text-[11px] text-muted">{m.note}</p>}
          </div>
        ))}
      </dl>
      {isTruncated && (
        <p className="mt-3 text-[12px] text-muted">
          Daftar rincian di bawah dibatasi maksimal {num(changes.length)} perubahan terbaru dari total {num(actualTotal)} perubahan tercatat.
        </p>
      )}

      <div className="mt-6">
        {changes.length ? (
          <ChangeList changes={changes} logos={logos} syncDiffs={syncDiffs} />
        ) : (
          <div className="rounded-[24px] bg-[#F5F5F7] px-6 py-12 text-center">
            <p className="text-[15px] font-semibold text-ink">Belum ada perubahan.</p>
            <p className="mt-1 text-[13px] text-muted">Formasi baru, kuota yang berubah, dan formasi yang dihapus akan muncul di sini setelah sinkronisasi berikutnya.</p>
          </div>
        )}
      </div>
    </div>
  );
}
