import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Lock, Sparkles } from "lucide-react";
import { CatExamRoom } from "@/components/CatExamRoom";
import { getCurrentUser, hasPaidAccess } from "@/lib/auth/session";
import { getDataset } from "@/lib/data";
import { readBankStore } from "@/lib/tryout/bank";
import { readRuntimeStore } from "@/lib/tryout/runtime";
import { selectQuestionsForSession } from "@/lib/tryout/selector";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const store = await readBankStore();
  const pkg = store.packages.find((p) => p.slug === slug);
  return {
    title: pkg ? `${pkg.title} — Simulasi CAT` : "Simulasi Tryout CAT",
  };
}

export default async function TryoutRoomPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/masuk?next=${encodeURIComponent(`/tryout/${slug}`)}`);
  }

  const [store, runtime, ds] = await Promise.all([readBankStore(), readRuntimeStore(), getDataset()]);
  const pkg = store.packages.find((p) => p.slug === slug);
  if (!pkg) notFound();

  // Paywall enforcement untuk paket berbayar
  if (!pkg.isFree && !hasPaidAccess(user)) {
    return (
      <div className="flex min-h-dvh flex-col bg-[#F3F5F9]">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-[1160px] items-center justify-between px-4 sm:px-6">
            <Link
              href="/tryout"
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12.5px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-ink"
            >
              <ArrowLeft aria-hidden className="size-3.5" />
              <span>Kembali ke Tryout</span>
            </Link>
            <span className="text-[12px] font-semibold text-slate-400">Simulasi CAT BKN 2026</span>
          </div>
        </header>
        <div className="flex flex-1 items-center justify-center px-4 py-12">
          <div className="w-full max-w-lg rounded-[28px] border border-slate-200/80 bg-white p-8 text-center shadow-[0_20px_50px_-30px_rgba(15,23,42,0.18)]">
            <span className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl bg-red-50 text-[#DC2626]">
              <Lock aria-hidden className="size-6" />
            </span>
            <p className="mt-4 text-[11.5px] font-bold uppercase tracking-wider text-[#DC2626]">Paket Premium Terkunci</p>
            <h1 className="mt-1.5 text-[22px] font-semibold tracking-[-0.03em] text-ink">{pkg.title}</h1>
            <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
              Akun kamu (<strong className="text-ink">{user.email}</strong>) saat ini berada di paket <strong>FREE</strong>.
              Upgrade ke paket <strong>Eceran</strong>, <strong>SKD Intensif</strong>, atau <strong>All-Access</strong> untuk membuka paket tryout ini secara instan.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <Link
                href="/paket"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#DC2626] px-6 text-[14px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
              >
                <Sparkles aria-hidden className="size-4" /> Lihat Paket &amp; Buka Akses
              </Link>
              <Link
                href="/tryout"
                className="inline-flex h-11 items-center rounded-xl bg-[#F5F5F7] px-5 text-[14px] font-semibold text-ink transition-colors hover:bg-[#EDEDF0]"
              >
                Kembali ke Tryout
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Hitung riwayat soal yang pernah dikerjakan user agar retake menyajikan soal baru (anti-ulang)
  const userEmailLower = user.email.toLowerCase();
  const userAttempts = runtime.attempts.filter((a) => a.userEmail.toLowerCase() === userEmailLower);
  const priorAttemptsOnPkg = userAttempts.filter((a) => a.packageId === pkg.id || a.packageSlug === pkg.slug).length;
  const seenQuestionCounts = new Map<string, number>();
  for (const att of userAttempts) {
    for (const qid of Object.keys(att.answers ?? {})) {
      seenQuestionCounts.set(qid, (seenQuestionCounts.get(qid) ?? 0) + 1);
    }
  }

  const { questions: rawQuestions } = selectQuestionsForSession({
    pkg,
    allQuestions: store.questions,
    priorAttemptsOnPkg,
    seenQuestionCounts,
  });

  // ZERO-LEAK: tidak pernah mengirim skor opsi, kunci jawaban, atau pembahasan di payload awal halaman.
  const safeQuestions = rawQuestions.map((q) => ({
    id: q.id,
    examType: q.examType,
    category: q.category,
    subTopic: q.subTopic,
    difficulty: q.difficulty,
    stem: q.stem,
    imageUrl: q.imageUrl ?? null,
    status: q.status,
    options: q.options.map((o) => ({ key: o.key, text: o.text, imageUrl: o.imageUrl ?? null })),
  }));

  const instansiOptions = ds.instansi.map((i) => ({
    slug: i.slug,
    nama: i.nama,
    singkatan: i.singkatan,
  }));

  return (
    <CatExamRoom
      pkg={pkg}
      questions={safeQuestions}
      instansiOptions={instansiOptions}
      defaultUser={{
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
        jalur: user.jalurKebutuhan,
        instansiSlug: user.targetInstansiSlug ?? "",
      }}
    />
  );
}
