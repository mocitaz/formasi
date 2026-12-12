import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { AttemptReportClient } from "@/components/AttemptReportClient";
import { getCurrentUser } from "@/lib/auth/session";
import { getDataset } from "@/lib/data";
import { readBankStore } from "@/lib/tryout/bank";
import { predictBknSafeZone } from "@/lib/tryout/predictor";
import { readRuntimeStore } from "@/lib/tryout/runtime";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Rapor & Pembahasan Tryout — Portal CPNS",
  robots: { index: false, follow: false },
};

export default async function AttemptReportPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const { attemptId } = await params;
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/masuk?next=${encodeURIComponent(`/dashboard/riwayat/${attemptId}`)}`);
  }

  const [runtime, bank, ds] = await Promise.all([readRuntimeStore(), readBankStore(), getDataset()]);
  const attempt = runtime.attempts.find((a) => a.id === attemptId);
  if (!attempt) notFound();

  const isOwner = attempt.userEmail.toLowerCase() === user.email.toLowerCase();
  if (!isOwner && user.role !== "ADMIN") {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F3F5F9] px-4 py-16">
        <div className="w-full max-w-md rounded-[24px] border border-slate-200/80 bg-white p-8 text-center shadow-xs">
          <span className="mx-auto inline-flex size-12 items-center justify-center rounded-2xl bg-red-50 text-[#DC2626]">
            <Lock aria-hidden className="size-5" />
          </span>
          <h1 className="mt-4 text-[19px] font-semibold text-ink">Akses Rapor Dibatasi</h1>
          <p className="mt-1.5 text-[13.5px] text-muted">
            Rapor simulasi ini hanya dapat diakses oleh pemilik akun yang mengerjakannya.
          </p>
          <Link
            href="/dashboard"
            className="mt-5 inline-flex h-10 items-center rounded-xl bg-ink px-5 text-[13px] font-semibold text-white"
          >
            Kembali ke Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const pkg = bank.packages.find((p) => p.id === attempt.packageId || p.slug === attempt.packageSlug);
  const qMap = new Map(bank.questions.map((q) => [q.id, q]));
  const answerIds = Object.keys(attempt.answers);
  const orderedIds = answerIds.length > 0 ? answerIds : (pkg?.questionIds ?? []);
  const questions = orderedIds.map((id) => qMap.get(id)).filter((q): q is NonNullable<typeof q> => Boolean(q));

  const instMatch = attempt.instansiSlug
    ? ds.instansi.find((i) => i.slug === attempt.instansiSlug)
    : attempt.instansiNama
      ? ds.instansi.find((i) => i.nama.toLowerCase() === attempt.instansiNama?.toLowerCase())
      : null;

  const prediction = predictBknSafeZone({
    scoreTotal: attempt.scoreTotal,
    maxPossibleScore: questions.length * 5,
    passedPg: attempt.passedPg,
    instansiNama: attempt.instansiNama ?? instMatch?.nama ?? null,
    kuotaInstansi: instMatch?.totalKuota ?? null,
  });

  return (
    <AttemptReportClient
      user={{
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
        activeTier: user.activeTier,
        role: user.role,
      }}
      attempt={attempt}
      questions={questions}
      pkgTitle={pkg?.title ?? attempt.packageTitle ?? attempt.packageSlug}
      prediction={prediction}
    />
  );
}
