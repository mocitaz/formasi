import { useState } from "react";
import { UserAvatar } from "@/components/UserAvatar";
import { fmtClock } from "@/components/exam/clock";
import { briefingHeading } from "@/components/exam/briefing";
import type { ExamResult } from "@/components/exam/types";
import { LEADERBOARD_LIMIT } from "@/lib/tryout/taxonomy";

/** Peringkat nasional dan instansi untuk satu paket. */
export function ExamRanking({ result, isSkb, avatarUrl }: { result: ExamResult; isSkb: boolean; avatarUrl?: string | null }) {
  const { attempt } = result;
  const [scope, setScope] = useState<"NATIONAL" | "INSTANSI">("NATIONAL");
  const byInstansi = scope === "INSTANSI" && !!attempt.instansiSlug;
  const rows = byInstansi ? result.instansiLeaderboard : result.leaderboard;
  const total = byInstansi ? result.instansiTotal : result.leaderboardTotal;

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className={briefingHeading}>{byInstansi ? attempt.instansiNama : "Peringkat nasional"}</h2>
          <p aria-live="polite" className="mt-1 text-[13px] text-slate-500">
            {!attempt.isFirstAttempt ? "Hasil ini tersimpan di riwayat, tetapi tidak masuk peringkat." :
              total > LEADERBOARD_LIMIT ? `${LEADERBOARD_LIMIT} teratas dari ${total} peserta.` : `${total} peserta.`}
          </p>
        </div>
        {attempt.instansiSlug && (
          <div role="group" aria-label="Cakupan peringkat" className="flex gap-2">
            {([["NATIONAL", "Nasional"], ["INSTANSI", "Instansi"]] as const).map(([key, label]) => (
              <button key={key} type="button" aria-pressed={scope === key} onClick={() => setScope(key)}
                className={`min-h-10 rounded-full border px-4 text-[13px] font-medium ${scope === key ? "border-maroon-600 bg-maroon-600 text-white" : "border-slate-200 text-slate-600 hover:border-slate-400"}`}>
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {rows.length === 0 ? (
        <p className="mt-6 border-y border-slate-200 py-12 text-center text-[13.5px] text-slate-500">Belum ada peserta yang masuk peringkat.</p>
      ) : (
        <ol className="mt-6 divide-y divide-slate-100 border-y border-slate-200">
          {rows.map((row) => {
            const isMe = row.id === attempt.id;
            return (
              <li key={row.id} className={`flex items-center gap-3.5 py-3.5 ${isMe ? "-mx-3 rounded-lg bg-maroon-50/60 px-3" : ""}`}>
                <span className={`w-7 shrink-0 text-center text-[14px] font-semibold tabular-nums ${row.rank <= 3 ? "text-maroon-700" : "text-slate-500"}`}>{row.rank}</span>
                <UserAvatar name={row.userName} avatarUrl={isMe ? avatarUrl ?? row.avatarUrl : row.avatarUrl} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-medium">{row.userName}{isMe && <span className="ml-2 text-[12px] font-semibold text-maroon-700">Kamu</span>}</p>
                  <p className="truncate text-[12.5px] text-slate-500">{row.instansiNama ?? "Umum"}</p>
                </div>
                {!isSkb && (
                  <p className="text-[12.5px] text-slate-500 tabular-nums max-sm:hidden">TWK {row.scoreTwk} · TIU {row.scoreTiu} · TKP {row.scoreTkp}</p>
                )}
                <div className="w-20 shrink-0 text-right tabular-nums">
                  <p className="text-[16px] leading-snug font-semibold">{row.scoreTotal}</p>
                  <p className={`text-[12px] ${!isSkb && row.passedPg ? "text-emerald-700" : "text-slate-500"}`}>{!isSkb && row.passedPg ? "Lolos" : fmtClock(row.durationSec)}</p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {rows.length > 0 && (
        <p className="mt-4 text-[12.5px] text-slate-500">
          {isSkb ? "Urutan: skor total, lalu waktu tercepat." : "Urutan: lolos ambang batas, skor total, TKP, TIU, TWK, lalu waktu tercepat."}
        </p>
      )}
    </section>
  );
}
