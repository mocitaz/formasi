"use client";

import { useState } from "react";
import Link from "next/link";
import type { NoticeFeed } from "@/lib/tryout/notifications";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ExamDiagnosisPanel } from "./ExamDiagnosisPanel";
import { InstansiLogo } from "./InstansiLogo";
import { DashboardFrame } from "./dashboard/DashboardFrame";
import { TIER_META } from "./dashboard/format";
import type { SessionUser } from "@/lib/auth/session";
import { ResultDownloads } from "./exam/ResultDownloads";
import { ExamReview } from "./exam/ExamReview";
import { ResultSummary, ResultTabs } from "./exam/ResultSummary";
import { LogoutDialog } from "./dashboard/LogoutDialog";
import { useShortlist } from "@/lib/shortlist";
import { computeSubTopicRadar } from "@/lib/tryout/analytics";
import type { BankQuestion } from "@/lib/tryout/taxonomy";
import type { AttemptRecord } from "@/lib/tryout/runtime";
import type { SafeZonePrediction } from "@/lib/tryout/predictor";
import { fmtRasio, num } from "@/lib/format";

const panel = "rounded-[20px] bg-white shadow-[0_3px_18px_#401a2008]";

export function AttemptReportClient({
  user,
  attempt,
  questions,
  pkgTitle,
  prediction,
  instansiLogo = null,
  instansiSingkatan = null,
  proOffer = null,
  notices,
  rank = null,
}: {
  user: Pick<SessionUser, "name" | "email" | "avatarUrl" | "activeTier" | "role">;
  attempt: AttemptRecord;
  questions: BankQuestion[];
  pkgTitle: string;
  prediction: SafeZonePrediction;
  instansiLogo?: string | null;
  instansiSingkatan?: string | null;
  notices: NoticeFeed;
  rank?: { position: number; total: number } | null;
  proOffer?: { slug: string; name: string; priceIdr: number; durationDays: number } | null;
}) {
  const router = useRouter();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const isSkb = attempt.examType === "SKB" || (attempt.scoreSkb ?? 0) > 0;
  const [tab, setTab] = useState<"diagnosis" | "review">("diagnosis");
  const { saved, compare } = useShortlist(user.email.toLowerCase());
  const [downloading, setDownloading] = useState(false);

  const questionCount = Object.keys(attempt.answers).length || questions.length;
  const incomplete = questions.length < questionCount;
  const shownTab = incomplete ? "review" : tab;
  return (
    <>
      <DashboardFrame name={user.name} avatarUrl={user.avatarUrl} tier={TIER_META[user.activeTier].label}
        sidebar={{ activeTab: "riwayat", savedCount: saved.length, compareCount: compare.length,
          staff: user.role === "ADMIN" || user.role === "EDITOR", logout: () => setConfirmLogout(true) }}
        switchTab={tab => router.push(`/dashboard?tab=${tab}`)}
        search={query => router.push(`/dashboard?tab=tryout&q=${encodeURIComponent(query)}`)}
        notices={notices}>
        <div className="flex flex-wrap items-center justify-between gap-x-2 print:hidden">
          <Link href="/dashboard?tab=riwayat" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-maroon-600 hover:underline">
            <ArrowLeft size={17} /> Riwayat &amp; Rapor
          </Link>
        </div>

        <section className={`${panel} p-5 sm:p-8`}>
          <ResultSummary attempt={attempt} title={pkgTitle} rank={rank}>
            <button type="button" onClick={() => setDownloading(true)}
              className="flex h-11 w-full items-center justify-center rounded-full bg-maroon-600 text-[14px] font-semibold text-white hover:bg-maroon-700">
              Unduh hasil
            </button>
          </ResultSummary>
        </section>

        {!isSkb && (
          <section className={`${panel} px-5 py-4 sm:px-8 sm:py-5`}>
            <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
              <div className="flex min-w-0 items-center gap-3.5">
                {instansiLogo && <InstansiLogo logo={instansiLogo} nama={prediction.instansiNama} singkatan={instansiSingkatan ?? prediction.instansiNama} size={36} />}
                <div className="min-w-0">
                  <h2 className="text-[14px] font-semibold tracking-tight">{attempt.instansiNama ?? prediction.instansiNama}</h2>
                  <p className="text-[12.5px] text-slate-500">{prediction.status === "ZONA_AMAN" ? "Zona aman" : prediction.status === "PERBATASAN" ? "Perbatasan" : "Di bawah zona aman"}, estimasi 3× kuota</p>
                </div>
              </div>
              <dl className="flex shrink-0 gap-8 tabular-nums">
                {[[prediction.isProjected ? "Proyeksi SKD" : "Skor SKD", prediction.projectedSkd550], ["Target aman", `${prediction.safeScoreMin}–${prediction.safeScoreMax}`]].map(([label, value]) => (
                  <div key={label} className="flex flex-col-reverse">
                    <dt className="text-[12px] text-slate-500">{label}</dt>
                    <dd className="text-[17px] leading-snug font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <details className="mt-2 text-[13px] leading-relaxed text-slate-600">
              <summary className="cursor-pointer py-2 text-[12.5px] font-medium text-slate-500 hover:text-ink">Dasar estimasi</summary>
              {prediction.summary} {prediction.isProjected && "Skor diproyeksikan ke skala 550."}
              <p>Data pelamar {prediction.updatedLabel}{prediction.ratio ? ` · Rasio ${fmtRasio(prediction.ratio)}` : prediction.pelamar ? ` · ${num(prediction.pelamar)} pelamar` : ""}</p>
            </details>
          </section>
        )}
        {user.activeTier === "FREE" && user.role === "USER" && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[20px] bg-maroon-50 px-4 text-[13px] print:hidden">
            <Link className="inline-flex min-h-11 items-center font-semibold text-maroon-700" href={proOffer ? `/checkout/${proOffer.slug}` : "/paket"}>
              {proOffer ? `${proOffer.name} · Rp${num(proOffer.priceIdr)} untuk ${proOffer.durationDays} hari` : "Buka paket premium"}
            </Link>
            <Link href="/paket" className="inline-flex min-h-11 items-center text-slate-600 hover:underline">Semua paket →</Link>
          </div>
        )}

      {(incomplete || !attempt.examSessionId) && (
        <p className="px-1 text-xs leading-relaxed text-slate-500">
          {incomplete
            ? "Sebagian arsip soal tidak tersedia. Skor asli tetap tersimpan. Diagnosis lengkap belum dapat ditampilkan."
            : "Ujian ini berlangsung sebelum versi soal diarsipkan. Pembahasan mengikuti bank soal saat ini dan bisa berbeda dari soal saat ujian. Skor asli tetap tersimpan."}
        </p>
      )}

      {questions.length > 0 && (
        <section className={`${panel} px-5 pt-3 pb-6 sm:px-8 sm:pt-4 sm:pb-8 print:hidden`}>
          <ResultTabs<"diagnosis" | "review"> active={shownTab} onPick={setTab} tabs={incomplete ? [["review", "Pembahasan"]] : [["diagnosis", "Analisis"], ["review", "Pembahasan"]]} />
          <div className="mt-7">
            {shownTab === "diagnosis" ? <ExamDiagnosisPanel attempt={attempt} questions={questions} />
              : <ExamReview attempt={attempt} questions={questions} storageScope={user.email.toLowerCase()} />}
          </div>
        </section>
      )}
      </DashboardFrame>
      {downloading && (
        <ResultDownloads kinds={["report", "certificate", "card"]} onClose={() => setDownloading(false)}
          input={{ attempt, title: pkgTitle, rank, prediction, topics: incomplete ? [] : computeSubTopicRadar(attempt, questions) }} />
      )}
      {confirmLogout && (
        <LogoutDialog name={user.name} email={user.email} avatarUrl={user.avatarUrl}
          onDismiss={() => setConfirmLogout(false)} />
      )}
    </>
  );
}
