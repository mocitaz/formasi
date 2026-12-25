import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import { SKD_RANKING_MIN, type SkdRankRow, type SkdRanking } from "@/lib/tryout/skd-ranking";

const panel = "rounded-[20px] border border-slate-200/85 bg-white";
const detail = (r: SkdRankRow) => `TWK ${r.scoreTwk} · TIU ${r.scoreTiu} · TKP ${r.scoreTkp}`;

/** Avatar orang lain selalu kartun (dipilih dari nama tersensor), bukan foto asli, karena halaman ini terbuka untuk umum. */
function Avatar({ row, avatarUrl, className }: { row: SkdRankRow; avatarUrl: string | null; className?: string }) {
  return <UserAvatar name={row.name} avatarUrl={row.self ? avatarUrl : null} className={className} />;
}

export function SkdRankingSection({ ranking, avatarUrl, signedIn, startHref }: {
  ranking: SkdRanking;
  avatarUrl: string | null;
  signedIn: boolean;
  startHref: string;
}) {
  const { total, top, me } = ranking;
  const podium = top.slice(0, 3);
  const rest = top.slice(3);

  return (
    <section id="peringkat" className="scroll-mt-24">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-[19px] font-bold tracking-[-0.025em] text-ink sm:text-[24px]">Peringkat SKD</h2>
          <p className="text-[12.5px] text-slate-500">Skor terbaik dari percobaan pertama paket SKD 110 soal. Urutan mengikuti tie-breaker BKN.</p>
        </div>
        {top.length > 0 && <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11.5px] font-semibold text-slate-600 tabular-nums">{total} peserta</span>}
      </div>

      {top.length === 0 ? (
        <div className={`${panel} flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5`}>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-ink">Peringkat dibuka setelah {SKD_RANKING_MIN} peserta</p>
            <p className="mt-0.5 text-[12.5px] text-slate-500 tabular-nums">
              Sekarang {total} dari {SKD_RANKING_MIN}.{me && " Skormu sudah tercatat."}
            </p>
            <div aria-hidden className="mt-2.5 h-2 max-w-xs overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-maroon-600" style={{ width: `${(total / SKD_RANKING_MIN) * 100}%` }} />
            </div>
          </div>
          {!me && (
            <Link href={startHref} className="inline-flex h-11 items-center gap-1.5 rounded-full bg-maroon-600 px-5 text-[13px] font-semibold text-white hover:bg-maroon-700">
              Ikut kerjakan <ArrowRight aria-hidden className="size-4" />
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {/* Podium: urutan baca 1-2-3, di layar peringkat 1 ada di tengah */}
          <ol className="grid grid-cols-3 items-end gap-2 sm:gap-4">
            {podium.map((r) => (
              <li key={r.rank} className={`flex min-w-0 flex-col items-center rounded-[20px] p-3 text-center sm:p-5 ${
                r.rank === 1 ? "order-2 bg-maroon-800 py-5 text-white sm:py-8" : `${panel} ${r.rank === 2 ? "order-1" : "order-3"}`
              }`}>
                <span className={`grid size-7 place-items-center rounded-full text-[12px] font-bold ${r.rank === 1 ? "bg-amber-400 text-amber-950" : "bg-maroon-50 text-maroon-700"}`}>{r.rank}</span>
                <Avatar row={r} avatarUrl={avatarUrl} className="mt-2 size-12 sm:size-16" />
                <p className="mt-2 w-full truncate text-[12px] font-semibold sm:text-sm">{r.name}</p>
                {r.self && <span className="mt-1 rounded-full bg-maroon-600 px-1.5 py-0.5 text-[10px] font-bold text-white">Kamu</span>}
                <p className="mt-1 text-2xl leading-tight font-bold tabular-nums sm:text-3xl">{r.scoreTotal}</p>
                <p className={`text-[10.5px] tabular-nums max-sm:hidden ${r.rank === 1 ? "text-maroon-100" : "text-slate-500"}`}>{detail(r)}</p>
              </li>
            ))}
          </ol>

          {rest.length > 0 && (
            <ol className={`${panel} divide-y divide-slate-100 px-3 sm:px-4`}>
              {rest.map((r) => (
                <li key={r.rank} className={`flex items-center gap-3 py-2.5 ${r.self ? "font-semibold" : ""}`}>
                  <span className="w-7 shrink-0 text-center text-[13px] font-bold text-slate-500 tabular-nums">{r.rank}</span>
                  <Avatar row={r} avatarUrl={avatarUrl} className="size-9" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold text-ink">
                      {r.name}{r.self && <span className="ml-1.5 rounded-full bg-maroon-600 px-1.5 py-0.5 text-[10px] font-bold text-white">Kamu</span>}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">{detail(r)}</p>
                  </div>
                  <span className="shrink-0 text-lg font-bold tabular-nums">{r.scoreTotal}</span>
                </li>
              ))}
            </ol>
          )}

          {/* Posisi sendiri menempel di bawah selama bagian peringkat terlihat */}
          <div className="sticky bottom-3 z-10 flex items-center gap-3 rounded-[20px] bg-maroon-600 px-4 py-3 text-white shadow-lg">
            {me ? (
              <>
                <Avatar row={me} avatarUrl={avatarUrl} className="size-9" />
                <p className="min-w-0 flex-1 text-[13.5px] font-semibold tabular-nums">Kamu #{me.rank} dari {total}</p>
                <span className="text-lg font-bold tabular-nums">{me.scoreTotal}</span>
              </>
            ) : (
              <>
                <p className="min-w-0 flex-1 text-[12.5px] leading-snug">{signedIn ? "Kerjakan satu paket SKD penuh untuk masuk peringkat." : "Daftar dan kerjakan SKD untuk tahu posisimu."}</p>
                <Link href={startHref} className="inline-flex h-10 shrink-0 items-center rounded-full bg-white px-4 text-[13px] font-semibold text-maroon-700">
                  {signedIn ? "Mulai" : "Daftar"}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
