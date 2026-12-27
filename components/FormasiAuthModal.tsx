"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Mail, X } from "lucide-react";
import { AuthField, GoogleIcon } from "@/components/AuthShell";
import { InstansiLogo } from "@/components/InstansiLogo";
import { goBack } from "@/lib/nav-back";
import { withNext } from "@/lib/next-path";
import { invalidateShortlistAuth } from "@/lib/shortlist";

type Props = {
  formasiId: string;
  instansi: string;
  instansiLogo: string | null;
  instansiSingkatan: string;
};

export function FormasiAuthModal({ formasiId, instansi, instansiLogo, instansiSingkatan }: Props) {
  const router = useRouter();
  const panel = useRef<HTMLDivElement>(null);
  const [withEmail, setWithEmail] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nextUrl = `/formasi/${formasiId}`;

  useEffect(() => {
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") goBack(router); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        setError(data?.error || "Email atau kata sandi belum cocok.");
        setBusy(false);
        return;
      }
      invalidateShortlistAuth();
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server. Coba lagi.");
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-slate-900/20 p-5 backdrop-blur-[3px]">
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="formasi-auth-title"
        className="relative w-full max-w-[348px] rounded-3xl bg-white px-7 pt-9 pb-7 text-center shadow-[0_20px_60px_-24px_rgba(15,23,42,0.35)] outline-none">
        <button type="button" onClick={() => goBack(router)} aria-label="Kembali"
          className="absolute top-3 right-3 grid size-10 place-items-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-ink">
          <X aria-hidden className="size-4.5" />
        </button>

        <span className="inline-flex">
          <InstansiLogo nama={instansi} logo={instansiLogo} singkatan={instansiSingkatan} size={44} />
        </span>
        <h2 id="formasi-auth-title" className="mt-4 text-[19px] font-semibold tracking-tight text-ink">Masuk dulu, yuk</h2>
        <p className="mt-2 text-[13.5px] leading-relaxed text-balance text-slate-500">
          Gratis, dan detail formasinya langsung terbuka.
        </p>

        {withEmail ? (
          <form onSubmit={(e) => void handleLogin(e)} className="mt-6 space-y-2.5 text-left">
            <AuthField id="modal-login-email" label="Email" icon={Mail} type="email" required autoFocus autoComplete="email"
              value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
            <AuthField id="modal-login-password" label="Kata sandi" icon={Lock} type="password" required autoComplete="current-password"
              value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Kata sandi" />
            {error && <p role="alert" className="text-[12.5px] leading-relaxed text-maroon-700">{error}</p>}
            <button type="submit" disabled={busy} className={`mt-2 bg-maroon-600 text-white hover:bg-maroon-700 disabled:opacity-60 ${BUTTON}`}>
              {busy ? "Sebentar…" : "Masuk"}
            </button>
            <div className="flex justify-between text-[12.5px] text-slate-500">
              <button type="button" onClick={() => { setWithEmail(false); setError(null); }} className="min-h-9 hover:text-ink">Cara lain</button>
              <Link href={withNext("/lupa-password", nextUrl)} className="inline-flex min-h-9 items-center hover:text-ink">Lupa kata sandi?</Link>
            </div>
          </form>
        ) : (
          <div className="mt-6 space-y-2.5">
            <a href={`/api/auth/google?next=${encodeURIComponent(nextUrl)}`} className={`border border-slate-200 text-ink hover:bg-slate-50 ${BUTTON}`}>
              <GoogleIcon /> Lanjut dengan Google
            </a>
            <button type="button" onClick={() => setWithEmail(true)} className={`bg-maroon-600 text-white hover:bg-maroon-700 ${BUTTON}`}>
              Masuk dengan email
            </button>
          </div>
        )}

        <p className={`text-[13px] text-slate-500 ${withEmail ? "mt-3" : "mt-5"}`}>
          Belum punya akun?{" "}
          <Link href={withNext("/daftar", nextUrl)} className="font-semibold text-maroon-700 hover:underline">Daftar</Link>
        </p>
      </div>
    </div>
  );
}

const BUTTON = "inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-full text-[14px] font-medium transition-colors";
