import Link from "next/link";
import { UserAvatar } from "@/components/UserAvatar";
import { type SkdRankRow, type SkdRanking } from "@/lib/tryout/skd-ranking";

/** Avatar orang lain selalu kartun (dipilih dari nama tersensor), bukan foto asli, karena halaman ini terbuka untuk umum. */
function Baris({ row, avatarUrl }: { row: SkdRankRow; avatarUrl: string | null }) {
  return (
    <>
      <span className={`w-6 shrink-0 text-[13px] tabular-nums ${row.rank <= 3 ? "font-semibold text-maroon-700" : "text-slate-400"}`}>{row.rank}</span>
      <UserAvatar name={row.name} avatarUrl={row.self ? avatarUrl : null} className="size-8" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13.5px] font-medium text-ink">
          {row.name}{row.self && <span className="ml-2 text-[12px] font-semibold text-maroon-700">Kamu</span>}
        </p>
        <p className="text-[12px] text-slate-500 tabular-nums">TWK {row.scoreTwk} · TIU {row.scoreTiu} · TKP {row.scoreTkp}</p>
      </div>
      <span className="shrink-0 text-[15px] font-semibold text-ink tabular-nums">{row.scoreTotal}</span>
    </>
  );
}

export function SkdRankingSection({ ranking, avatarUrl, signedIn, startHref }: {
  ranking: SkdRanking;
  avatarUrl: string | null;
  signedIn: boolean;
  startHref: string;
}) {
  const { total, top, me, min } = ranking;
  const mulai = "inline-flex h-11 items-center rounded-full border border-slate-300 px-5 text-sm font-medium text-ink transition-colors hover:bg-slate-50";

  return (
    <section id="peringkat" className="scroll-mt-24">
      <h2 className="text-[16px] font-semibold tracking-tight text-ink">Peringkat SKD</h2>
      <p className="mt-1 text-[13px] text-slate-500">
        Skor terbaik dari percobaan pertama paket SKD penuh{top.length > 0 && <span className="tabular-nums">, {total} peserta</span>}.
      </p>

      {top.length === 0 ? (
        <div className="mt-5 border-t border-slate-100 pt-5">
          <div className="flex items-baseline justify-between gap-4 text-[13.5px]">
            <p className="font-medium text-ink">Dibuka setelah {min} peserta</p>
            <p className="text-slate-500 tabular-nums">{total} dari {min}</p>
          </div>
          <div aria-hidden className="mt-3 h-1 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-maroon-600" style={{ width: `${Math.min(100, (total / min) * 100)}%` }} />
          </div>
          {me ? <p className="mt-4 text-[13px] text-slate-500">Skormu sudah tercatat.</p>
            : <Link href={startHref} className={`mt-6 ${mulai}`}>{signedIn ? "Ikut kerjakan" : "Daftar dan ikut"}</Link>}
        </div>
      ) : (
        <>
          <ol className="mt-4 divide-y divide-slate-100 border-t border-slate-100">
            {top.map((r) => <li key={r.rank} className="flex items-center gap-3 py-2.5"><Baris row={r} avatarUrl={avatarUrl} /></li>)}
          </ol>
          {me ? !top.some((r) => r.self) && (
            <div className="flex items-center gap-3 border-t border-slate-300 py-2.5"><Baris row={me} avatarUrl={avatarUrl} /></div>
          ) : (
            <Link href={startHref} className={`mt-5 ${mulai}`}>{signedIn ? "Ikut kerjakan" : "Daftar dan ikut"}</Link>
          )}
        </>
      )}
    </section>
  );
}
