import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/Logo";
import { ExamDiagnosisPanel } from "@/components/ExamDiagnosisPanel";
import { ExamFooter } from "@/components/exam/ExamFooter";
import { ExamRanking } from "@/components/exam/ExamRanking";
import { ProAjakan } from "@/components/exam/ProAjakan";
import { ExamReview } from "@/components/exam/ExamReview";
import { ResultDownloads } from "@/components/exam/ResultDownloads";
import { ResultSummary, ResultTabs } from "@/components/exam/ResultSummary";
import type { ExamPackage, ExamResult, ExamUser } from "@/components/exam/types";
import type { ProOffer } from "@/lib/tryout/offer";

type Tab = "diagnosis" | "review" | "ranking";

const quiet = "inline-flex min-h-10 items-center justify-center text-[13px] font-medium text-slate-600 hover:text-maroon-700";

/** Layar hasil tepat setelah ujian: skor, lalu analisis, pembahasan, dan peringkat. */
export function ExamResults({ pkg, defaultUser, isSkb, result, storageScope, proOffer = null }: {
  pkg: ExamPackage;
  defaultUser: ExamUser;
  isSkb: boolean;
  result: ExamResult;
  storageScope: string;
  proOffer?: ProOffer | null;
}) {
  const [tab, setTab] = useState<Tab>("diagnosis");
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, []);
  const [downloading, setDownloading] = useState(false);
  const { attempt, questions } = result;
  const position = result.leaderboard.find((r) => r.id === attempt.id)?.rank;
  const rank = position ? { position, total: result.leaderboardTotal } : null;

  return (
    <div className="flex min-h-dvh select-none flex-col bg-white text-slate-900 print:hidden" style={{ WebkitTouchCallout: "none" }}>
      <header className="border-b border-slate-200/80">
        <div className="mx-auto flex h-14 max-w-[1040px] items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/tryout" className="-ml-2.5 inline-flex min-h-10 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-ink">
            <ArrowLeft aria-hidden className="size-3.5" /> Daftar tryout
          </Link>
          <Logo size="sm" />
        </div>
      </header>

      <div className="mx-auto w-full max-w-[1040px] flex-1 px-4 pt-7 pb-16 sm:px-6 sm:pt-12">
        <ResultSummary attempt={attempt} title={pkg.title} rank={rank} ajakan={proOffer && <ProAjakan attempt={attempt} offer={proOffer} />}>
          <Link href={`/dashboard/riwayat/${attempt.id}`} className={`flex h-11 items-center justify-center rounded-full text-[14px] font-semibold ${proOffer ? "border border-slate-300 text-ink hover:bg-slate-50" : "bg-maroon-600 text-white hover:bg-maroon-700"}`}>
            Rapor dan sertifikat
          </Link>
          <div className="mt-2 grid grid-cols-2">
            <button type="button" onClick={() => setDownloading(true)} className={quiet}>Kartu skor</button>
            <Link href="/dashboard?tab=tryout&section=buku-salah" className={quiet}>Buku Salah</Link>
          </div>
        </ResultSummary>

        <div className="mt-12">
          <ResultTabs<Tab> active={tab} onPick={setTab} tabs={[["diagnosis", "Analisis"], ["review", "Pembahasan"], ["ranking", "Peringkat"]]} />
        </div>
        <div className="mt-8">
          {tab === "diagnosis" && <ExamDiagnosisPanel attempt={attempt} questions={questions} />}
          {tab === "review" && <ExamReview attempt={attempt} questions={questions} storageScope={storageScope} />}
          {tab === "ranking" && <ExamRanking result={result} isSkb={isSkb} avatarUrl={defaultUser?.avatarUrl} />}
        </div>
      </div>
      <ExamFooter />
      {downloading && <ResultDownloads kinds={["card"]} input={{ attempt, title: pkg.title, rank }} onClose={() => setDownloading(false)} />}
    </div>
  );
}
