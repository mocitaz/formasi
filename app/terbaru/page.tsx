import type { Metadata } from "next";
import { ChangeList } from "@/components/ChangeList";
import { Breadcrumbs, PageHeader, Stat, StatStrip } from "@/components/ui";
import { RelativeTime } from "@/components/RelativeTime";
import { getChanges, getMeta } from "@/lib/data";
import { num } from "@/lib/format";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Perubahan formasi terbaru",
  description: "Changelog formasi CASN: formasi baru, kuota berubah, dan formasi dihapus dari SSCASN BKN, terbaru di atas.",
  alternates: { canonical: "/terbaru" },
};

export default async function TerbaruPage() {
  const [changes, meta] = await Promise.all([getChanges(), getMeta()]);
  const count = (t: string) => changes.filter((c) => c.type === t).length;
  return (
    <div className="container-page pb-16 pt-8">
      <Breadcrumbs items={[{ label: "Terbaru" }]} />
      <PageHeader title="Perubahan terbaru" desc="Dicatat otomatis setiap sinkronisasi per jam dari API SSCASN BKN. Terbaru di atas." />

      <StatStrip className="mt-7">
        <Stat label="Formasi baru" value={<span className="text-success">{num(count("baru"))}</span>} />
        <Stat label="Kuota berubah" value={<span className="text-[#B91C1C]">{num(count("kuota"))}</span>} />
        <Stat label="Dihapus" value={num(count("dihapus"))} />
        <Stat label="Data terakhir berubah" value={<RelativeTime iso={meta?.syncedAt ?? null} className="text-lg sm:text-xl" />} />
      </StatStrip>

      <div className="mt-8 rounded-3xl border border-line/80 bg-white px-5 py-3 sm:px-7">
        {changes.length ? (
          <ChangeList changes={changes} />
        ) : (
          <div className="py-10 text-center">
            <p className="text-base font-medium text-ink">Belum ada perubahan.</p>
            <p className="mt-1 text-sm text-muted">Formasi baru, kuota yang berubah, dan formasi yang dihapus akan muncul di sini setelah sinkronisasi berikutnya.</p>
          </div>
        )}
      </div>
    </div>
  );
}
