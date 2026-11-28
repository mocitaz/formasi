import Link from "next/link";
import type { Change } from "@/lib/types";
import { num, tanggalJam } from "@/lib/format";

const STYLE: Record<Change["type"], { label: string; dot: string; text: string }> = {
  baru: { label: "Baru", dot: "bg-success", text: "text-success" },
  kuota: { label: "Kuota berubah", dot: "bg-primary", text: "text-primary" },
  dihapus: { label: "Dihapus", dot: "bg-muted", text: "text-muted" },
};

export function ChangeList({ changes }: { changes: Change[] }) {
  return (
    <ol className="divide-y divide-line rounded-lg border border-line">
      {changes.map((c, i) => {
        const s = STYLE[c.type];
        const removed = c.type === "dihapus";
        return (
          <li key={`${c.formasiId}-${c.at}-${i}`} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-4 py-3 text-sm">
            <span className={`inline-flex w-28 shrink-0 items-center gap-2 text-xs font-medium ${s.text}`}>
              <span aria-hidden className={`size-1.5 rounded-full ${s.dot}`} />
              {s.label}
            </span>
            <span className={`min-w-0 flex-1 ${removed ? "text-muted line-through" : "text-ink"}`}>
              {removed ? (
                c.jabatan
              ) : (
                <Link href={`/formasi/${c.formasiId}`} className="font-medium hover:text-primary">
                  {c.jabatan}
                </Link>
              )}
              <span className="text-muted">
                {" "}
                · {c.instansi} · {c.lokasi}
              </span>
            </span>
            <span className="num shrink-0 text-sm">
              {c.type === "kuota" ? (
                <>
                  {num(c.before)} → <strong className="font-semibold">{num(c.after)}</strong>
                </>
              ) : c.type === "baru" ? (
                <>+{num(c.after)} kuota</>
              ) : (
                <>{num(c.before)} kuota</>
              )}
            </span>
            <time dateTime={c.at} className="w-full text-xs text-muted sm:w-auto">
              {tanggalJam(c.at)}
            </time>
          </li>
        );
      })}
    </ol>
  );
}
