"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { PackageIcon } from "@/components/exam/briefing";

const STEP_MS = 900;
/** Lama layar ini tampil. Saat mulai, soal baru diminta sesudahnya; saat selesai, jawaban sudah dikirim sejak awal. */
export const LOADING_MS = STEP_MS * 3;

/** Transisi masuk ruang ujian dan saat mengumpulkan jawaban. Langkah terakhir menunggu sampai server selesai. */
export function ExamLoading({ slug, isSkb, title, heading: headingText, steps, note }: {
  slug: string;
  isSkb: boolean;
  title: string;
  heading: string;
  steps: [string, string, string];
  note: string;
}) {
  const [step, setStep] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const last = steps.length - 1;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (step >= last) return;
    const timer = setTimeout(() => setStep(step + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [step, last]);

  return (
    <div className="grid min-h-dvh select-none place-items-center bg-white px-6 py-12 text-slate-900 print:hidden">
      <div className="w-full max-w-[320px] motion-safe:animate-[exam-rise_.45s_ease-out]">
        <div className="flex flex-col items-center text-center">
          <span className="motion-safe:animate-[exam-breathe_1.8s_ease-in-out_infinite]"><PackageIcon slug={slug} isSkb={isSkb} /></span>
          <h1 ref={heading} tabIndex={-1} className="mt-6 text-[19px] leading-snug font-semibold tracking-tight focus:outline-none">{headingText}</h1>
          <p className="mt-1 text-[13px] leading-snug text-slate-500">{title.replace(/\s*\(Gratis\)$/, "")}</p>
        </div>

        <div aria-hidden className="mt-8 h-1 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full origin-left rounded-full bg-maroon-600 motion-safe:animate-[exam-load_var(--lama)_cubic-bezier(.3,.6,.4,1)_both]"
            style={{ "--lama": `${LOADING_MS}ms`, transform: "scaleX(.94)" } as React.CSSProperties} />
        </div>

        <ol className="mt-6 space-y-3 text-[13.5px]">
          {steps.map((label, i) => (
            <li key={label} className={`flex items-center gap-3 transition-colors duration-300 ${i < step ? "text-slate-500" : i === step ? "font-medium text-ink" : "text-slate-400"}`}>
              <span className="grid size-5 shrink-0 place-items-center">
                {i < step ? (
                  <span className="grid size-5 place-items-center rounded-full bg-maroon-600 text-white motion-safe:animate-[exam-pop_.3s_ease-out]"><Check aria-hidden className="size-3" strokeWidth={3} /></span>
                ) : i === step ? (
                  <span className="size-4.5 rounded-full border-2 border-slate-200 border-t-maroon-600 motion-safe:animate-spin" />
                ) : (
                  <span className="size-1.5 rounded-full bg-slate-300" />
                )}
              </span>
              {label}
            </li>
          ))}
        </ol>
        <p role="status" className="sr-only">{steps[step]}</p>
        <p className="mt-8 text-center text-[12px] text-slate-500">{note}</p>
      </div>
    </div>
  );
}
