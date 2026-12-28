import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Momen } from "@/lib/momen";

/** Satu baris, satu aksi. */
export function MomenBanner({ momen }: { momen: Momen }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl bg-maroon-50 px-4 py-3 sm:px-5">
      <p className="min-w-0 text-[13.5px] leading-snug text-slate-600">
        <b className="font-semibold text-slate-900">{momen.title}.</b> {momen.detail}
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <Link href={momen.href} className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-maroon-600 px-4 text-[13px] font-semibold text-white hover:bg-maroon-700">
          {momen.action} <ArrowRight aria-hidden className="size-3.5" />
        </Link>
        {momen.other && (
          <Link href={momen.other.href} className="inline-flex min-h-9 items-center text-[13px] font-medium text-maroon-700 hover:underline">{momen.other.label}</Link>
        )}
      </div>
    </div>
  );
}
