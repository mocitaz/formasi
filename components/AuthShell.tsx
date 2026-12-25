"use client";

import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, type LucideIcon } from "lucide-react";

export const authButton = "inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-maroon-600 text-sm font-semibold text-white transition-colors hover:bg-maroon-700 disabled:cursor-not-allowed disabled:opacity-50";
export const authLink = "font-semibold text-slate-900 hover:text-maroon-600 hover:underline underline-offset-4";

/** Logo sembilan titik dengan lingkaran titik-titik halus di sekelilingnya. */
export function AuthMark() {
  return (
    <span className="relative grid size-24 place-items-center">
      <svg aria-hidden viewBox="0 0 96 96" className="absolute inset-0 size-full text-slate-300" fill="none" stroke="currentColor" strokeLinecap="round">
        <circle cx="48" cy="48" r="34" strokeWidth="1.6" strokeDasharray="0 7.12" />
        <circle cx="48" cy="48" r="45" strokeWidth="1.3" strokeDasharray="0 7.07" opacity="0.6" />
      </svg>
      <span className="relative grid size-12 place-items-center rounded-2xl bg-maroon-600 shadow-[0_8px_18px_-8px_#401a20aa]">
        <svg aria-hidden viewBox="0 0 18 18" className="size-5 fill-white">
          {[3, 9, 15].flatMap((y) => [3, 9, 15].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.7" opacity={x === 15 && y === 15 ? 1 : 0.55} />))}
        </svg>
      </span>
    </span>
  );
}

/** Bingkai halaman masuk, daftar, dan reset sandi: satu kartu di tengah layar. */
export function AuthShell({ title, subtitle, back, footer, after, children }: {
  title: string;
  subtitle: ReactNode;
  back: { href: string; label: string };
  /** Kalimat di kaki kartu, mis. ajakan mendaftar. */
  footer?: ReactNode;
  /** Tambahan di bawah kartu (akses demo lokal). */
  after?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-white px-4 py-4">
      <Link href={back.href} className="inline-flex min-h-10 items-center gap-1.5 self-start rounded-full px-3 text-[13px] font-medium text-slate-500 hover:bg-slate-100 hover:text-ink">
        <ArrowLeft aria-hidden className="size-4" /> {back.label}
      </Link>
      <main className="m-auto w-full max-w-[392px] py-4">
        <div className="rounded-[26px] bg-slate-100 p-1.5">
          <div className="rounded-[21px] bg-white px-5 pt-4 pb-6 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.1)] sm:px-6">
            <div className="flex flex-col items-center text-center">
              <Link href="/" aria-label="Portal CPNS Beranda"><AuthMark /></Link>
              <h1 className="mt-1 text-[22px] font-bold tracking-[-0.025em] text-ink">{title}</h1>
              <p className="mt-1 text-[13.5px] leading-relaxed text-slate-500 [overflow-wrap:anywhere]">{subtitle}</p>
            </div>
            <div className="mt-5 space-y-3">{children}</div>
          </div>
          {footer && <p className="px-4 pt-3.5 pb-2 text-center text-[13px] text-slate-500">{footer}</p>}
        </div>
        {after}
      </main>
      <p className="mx-auto max-w-sm text-center text-[11.5px] leading-relaxed text-slate-400">
        Dengan melanjutkan, kamu menyetujui ketentuan penggunaan Portal CPNS, platform independen.
      </p>
    </div>
  );
}

/** Kolom isian abu-abu dengan ikon; label tetap ada untuk pembaca layar. */
export function AuthField({ label, icon: Icon, type = "text", ...input }: InputHTMLAttributes<HTMLInputElement> & { label: string; icon: LucideIcon; id: string }) {
  const [show, setShow] = useState(false);
  const password = type === "password";
  return (
    <div className="relative">
      <label htmlFor={input.id} className="sr-only">{label}</label>
      <Icon aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
      <input {...input} type={password && show ? "text" : type}
        className={`h-11 w-full rounded-xl border border-transparent bg-slate-100 pl-10 text-sm text-ink placeholder:text-slate-500 focus:border-maroon-600 focus:bg-white focus:outline-none max-sm:text-base ${password ? "pr-11" : "pr-3.5"}`} />
      {password && (
        <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
          className="absolute top-1/2 right-1 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:text-ink">
          {show ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
        </button>
      )}
    </div>
  );
}

/** Pemisah titik-titik seperti "atau". */
export function AuthDivider({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 py-1 text-xs text-slate-400">
      <span aria-hidden className="flex-1 border-t border-dashed border-slate-200" />
      {children}
      <span aria-hidden className="flex-1 border-t border-dashed border-slate-200" />
    </div>
  );
}

export function GoogleIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-[18px] shrink-0">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.65Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.88-3c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.76-2.1-6.7-4.93H1.3v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.3 14.31A7.22 7.22 0 0 1 4.92 12c0-.8.14-1.58.38-2.31V6.59H1.3A12 12 0 0 0 0 12c0 1.94.46 3.77 1.3 5.41l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.69 1.3 6.59l4 3.1c.94-2.83 3.58-4.93 6.7-4.93Z" />
    </svg>
  );
}

export const googleButton = "flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-ink shadow-[0_2px_8px_-4px_rgba(15,23,42,0.15)] hover:bg-slate-50";
