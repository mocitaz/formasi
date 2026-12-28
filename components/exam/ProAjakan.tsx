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

/** Ajakan membuka CASN Pro di hasil dan rapor. Hanya untuk akun gratis. */
export function ProAjakan({ attempt, offer }: { attempt: AttemptRecord; offer: ProOffer }) {
  const { title, detail } = offerCopy(attempt, offer);
  return (
    <section aria-label={`Buka ${offer.name}`} className="flex flex-col gap-4 rounded-2xl bg-maroon-50 p-5 print:hidden sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:px-6">
      <div className="min-w-0">
        <h2 className="text-[15px] leading-snug font-semibold tracking-tight">{title}</h2>
        <p className="mt-1 text-[13px] leading-relaxed text-slate-600">{detail}</p>
        <p className="mt-2 text-[13px] text-slate-600 tabular-nums">
          <strong className="text-[15px] font-semibold text-ink">Rp{num(offer.discount?.finalIdr ?? offer.priceIdr)}</strong>
          {offer.discount && <><s className="ml-2 text-slate-500">Rp{num(offer.priceIdr)}</s><span className="mt-0.5 block text-[12.5px]">{offer.discount.label}</span></>}
        </p>
      </div>
      <div className="shrink-0 text-center">
        <Link href={`/checkout/${offer.slug}`} className="flex h-11 items-center justify-center rounded-full bg-maroon-600 px-6 text-[14px] font-semibold text-white hover:bg-maroon-700">
          Buka {offer.name}
        </Link>
        <Link href="/paket" className="mt-1 inline-flex min-h-10 items-center text-[13px] font-medium text-slate-600 hover:text-maroon-700">Lihat semua paket</Link>
      </div>
    </section>
  );
}
