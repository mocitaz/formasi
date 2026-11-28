import type { Metadata } from "next";
import { ChangeList } from "@/components/ChangeList";
import { Breadcrumbs } from "@/components/ui";
import { getChanges, getMeta } from "@/lib/data";
import { num, tanggalJam } from "@/lib/format";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Perubahan formasi terbaru",
  description: "Changelog formasi CASN 2026: formasi baru, kuota berubah, dan formasi dihapus dari SSCASN BKN, terbaru di atas.",
  alternates: { canonical: "/terbaru" },
};

export default async function TerbaruPage() {
  const [changes, meta] = await Promise.all([getChanges(), getMeta()]);
  const count = (t: string) => changes.filter((c) => c.type === t).length;
  return (
    <div className="container-page py-6">
      <Breadcrumbs items={[{ label: "Terbaru" }]} />
      <h1 className="mt-4 text-2xl font-semibold tracking-[-0.02em]">Perubahan terbaru</h1>
      <p className="mt-1 text-sm text-muted">
        Dicatat setiap sinkronisasi per jam. Data terakhir berubah {tanggalJam(meta?.syncedAt)}
        {changes.length > 0 && (
          <>
            {" "}
            · <span className="text-success">{num(count("baru"))} baru</span> · <span className="text-primary">{num(count("kuota"))} kuota berubah</span> ·{" "}
            {num(count("dihapus"))} dihapus (500 entri terakhir)
          </>
        )}
      </p>
      <div className="mt-6">
        {changes.length ? (
          <ChangeList changes={changes} />
        ) : (
          <p className="card p-4 text-sm text-muted">
            Belum ada perubahan sejak sinkronisasi pertama. Formasi baru tampil hijau, kuota berubah biru, dan formasi yang dihapus abu-abu dicoret.
          </p>
        )}
      </div>
    </div>
  );
}
