import Link from "next/link";
import { skdChecks } from "@/components/dashboard/useDashboardProgress";
import { isStandardSkd } from "@/components/dashboard/recommendation";
import { num } from "@/lib/format";
import { summarizeAttempt } from "@/lib/tryout/attempt-summary";
import type { ProOffer } from "@/lib/tryout/offer";
import type { AttemptRecord } from "@/lib/tryout/runtime";

/** Kalimat ajakan mengikuti hasil peserta: subtes yang paling jauh dari ambang disebut lebih dulu. */
export function offerCopy(attempt: AttemptRecord, offer: Pick<ProOffer, "name" | "premium">): { title: string; detail: string } {
  const isSkb = attempt.examType === "SKB" || (attempt.scoreSkb ?? 0) > 0;
  const summary = summarizeAttempt(attempt);
  const isi = `${offer.name} membuka ${offer.premium.skd} tryout SKD premium`;
  if (isSkb) return { title: "Lanjut latihan SKB sesuai jabatanmu", detail: `${offer.name} membuka 4 tryout SKB premium pilihanmu dan semua tryout SKD.` };
  if (!isStandardSkd(summary)) return { title: "Lanjut ke simulasi penuh", detail: `${isi}, masing-masing 110 soal.` };
  const gap = skdChecks(summary, attempt.jalurKebutuhan)
    .filter((c) => !c.ok)
    .sort((a, b) => (b.pg - b.score) / b.pg - (a.pg - a.score) / a.pg)[0];
  if (!gap) return { title: "Kamu sudah lolos ambang batas", detail: `Naikkan lagi skormu untuk bersaing di peringkat. ${isi}.` };
  return {
    title: gap.code === "TOTAL" ? `Skor totalmu kurang ${gap.pg - gap.score} poin` : `${gap.code} kamu kurang ${gap.pg - gap.score} poin`,
    detail: `Kejar dengan soal baru. ${isi}.`,
  };
}

/** Ajakan membuka CASN Pro di hasil dan rapor. Hanya untuk akun gratis, dan sengaja tipis supaya hasil tetap jadi fokus. */
export function ProAjakan({ attempt, offer }: { attempt: AttemptRecord; offer: ProOffer }) {
  const { title, detail } = offerCopy(attempt, offer);
  return (
    <section aria-label={`Buka ${offer.name}`} className="flex flex-col gap-x-8 text-[13px] leading-relaxed print:hidden sm:flex-row sm:items-center sm:justify-between">
      <p className="min-w-0 text-slate-500"><span className="font-medium text-ink">{title}.</span> {detail}</p>
      <Link href={`/checkout/${offer.slug}`} className="group inline-flex min-h-10 shrink-0 items-center gap-2 tabular-nums">
        <span className="font-semibold text-maroon-700 group-hover:underline">Buka {offer.name}</span>
        <span className="text-slate-500">
          Rp{num(offer.discount?.finalIdr ?? offer.priceIdr)}
          {offer.discount && <s className="ml-1.5 text-slate-400">Rp{num(offer.priceIdr)}</s>}
        </span>
      </Link>
    </section>
  );
}
