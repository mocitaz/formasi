import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AttemptReportClient } from "@/components/AttemptReportClient";
import { ErrorStateView } from "@/components/ErrorStateView";
import { getCurrentUser } from "@/lib/auth/session";
import { loadNoticeFeed } from "@/lib/tryout/notification-feed";
import { getDataset } from "@/lib/data";
import { attemptQuestions, ExamFlowError } from "@/lib/tryout/question-versions";
import { readBankStore } from "@/lib/tryout/bank";
import { predictBknSafeZone } from "@/lib/tryout/predictor";
import { findAttemptById } from "@/lib/tryout/attempts";
import { getPackageLeaderboard } from "@/lib/tryout/leaderboard";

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

  const [attempt, bank, ds] = await Promise.all([findAttemptById(attemptId), readBankStore(), getDataset()]);
  if (!attempt) notFound();

  const isOwner = attempt.userEmail.toLowerCase() === user.email.toLowerCase();
  if (!isOwner && user.role !== "ADMIN") {
    return (
      <ErrorStateView
        standalone
        imageSrc="/images/errors/error-403.png"
        imageAlt="Ilustrasi 403 — Akses rapor dibatasi"
        title="Maaf, rapor ini bersifat pribadi."
        description="Rapor dan pembahasan simulasi CAT hanya dapat dibuka oleh pemilik akun yang mengerjakannya."
        actions={[
          { label: "Kembali ke Dashboard", href: "/dashboard", variant: "primary" },
          { label: "Ke Beranda", href: "/", variant: "secondary" },
        ]}
      />
    );
  }

  const pkg = bank.packages.find((p) => p.id === attempt.packageId || p.slug === attempt.packageSlug);
  const questions = await attemptQuestions(attempt, bank.questions, pkg?.questionIds).catch(error => {
    if (!(error instanceof ExamFlowError)) throw error;
    // Tetap tampilkan nilai asli bila arsip rusak, tanpa menggantinya dengan soal terbaru.
    console.error("[riwayat] Arsip tidak lengkap", attempt.id);
    return [];
  });
  const questionCount = Object.keys(attempt.answers).length || questions.length;

  const instMatch = attempt.instansiSlug
    ? ds.instansi.find((i) => i.slug === attempt.instansiSlug)
    : attempt.instansiNama
      ? ds.instansi.find((i) => i.nama.toLowerCase() === attempt.instansiNama?.toLowerCase())
      : user.targetInstansiSlug
        ? ds.instansi.find((i) => i.slug === user.targetInstansiSlug)
        : null;

  const prediction = predictBknSafeZone({
    scoreTotal: attempt.scoreTotal,
    maxPossibleScore: questionCount * 5,
    passedPg: attempt.passedPg,
    instansiNama: attempt.instansiNama ?? instMatch?.nama ?? null,
    kuotaInstansi: instMatch?.totalKuota ?? null,
  });

  const notices = await loadNoticeFeed(user, bank);
  // Hanya percobaan pertama yang ikut peringkat
  const board = attempt.isFirstAttempt ? await getPackageLeaderboard(attempt) : null;
  const position = board?.leaderboard.find((r) => r.id === attempt.id)?.rank;
  const rank = board && position ? { position, total: board.leaderboardTotal } : null;
  const proProduct =
    bank.products.find((p) => p.isActive && p.tier === "SKD_INTENSIF") ??
    bank.products.find((p) => p.isActive) ??
    null;

  return (
    <AttemptReportClient
      notices={notices}
      rank={rank}
      user={{
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
        activeTier: user.activeTier,
        role: user.role,
      }}
      attempt={attempt}
      questions={questions}
      pkgTitle={attempt.packageTitle || pkg?.title || attempt.packageSlug}
      prediction={prediction}
      instansiLogo={instMatch?.logo ?? null}
      instansiSingkatan={instMatch?.singkatan ?? null}
      proOffer={
        proProduct
          ? {
              slug: proProduct.slug,
              name: proProduct.name,
              priceIdr: proProduct.priceIdr,
              durationDays: proProduct.durationDays,
            }
          : null
      }
    />
  );
}
