"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, GraduationCap, Lock, Mail } from "lucide-react";
import { AuthDivider, AuthField, GoogleIcon, googleButton } from "@/components/AuthShell";
import { InstansiLogo } from "@/components/InstansiLogo";
import { goBack } from "@/lib/nav-back";
import { withNext } from "@/lib/next-path";
import { invalidateShortlistAuth } from "@/lib/shortlist";

type Props = {
  formasiId?: string;
  nextPath?: string;
  heading?: string;
  showLogo?: boolean;
  jabatan: string;
  instansi: string;
  instansiLogo?: string | null;
  instansiSingkatan?: string;
  kuota: number;
};

export function FormasiAuthModal({
  formasiId,
  nextPath,
  heading = "Buka Detail Formasi",
  showLogo = true,
  jabatan,
  instansi,
  instansiLogo,
  instansiSingkatan,
  kuota,
}: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<"daftar" | "masuk">("daftar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nextUrl = nextPath ?? (formasiId ? `/formasi/${formasiId}` : "/cari");
  const encodedNext = encodeURIComponent(nextUrl);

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
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="formasi-auth-title"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#090D16]/65 p-4 backdrop-blur-[6px]"
    >
      <div className="relative w-full max-w-[410px] overflow-hidden rounded-[28px] border border-white/70 bg-white shadow-[0_32px_90px_-20px_rgba(9,13,22,0.55)]">
        {/* Top bar: subtle back button */}
        <div className="flex items-center justify-between px-6 pt-5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.06em] text-slate-400 uppercase">
            Portal CPNS
          </span>
          <Link
            href="/cari"
            onClick={(e) => {
              e.preventDefault();
              goBack(router);
            }}
            className="inline-flex items-center gap-1 rounded-full bg-slate-100/90 px-2.5 py-1 text-[11.5px] font-medium text-slate-600 transition-colors hover:bg-slate-200/80 hover:text-slate-900"
          >
            <ArrowLeft aria-hidden className="size-3" />
            Kembali
          </Link>
        </div>

        {/* Centered Hero Header */}
        <div className="px-6 pt-4 pb-2 text-center">
          <h2
            id="formasi-auth-title"
            className="text-[22px] leading-tight font-bold tracking-[-0.025em] text-slate-900"
          >
            {heading}
          </h2>
          <p className="mt-1.5 text-[13px] text-slate-500">
            Masuk atau buat akun gratis untuk melihat data lengkapnya.
          </p>

          {/* Compact Context Card */}
          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-left">
            {showLogo ? (
              <InstansiLogo
                nama={instansi}
                logo={instansiLogo ?? null}
                singkatan={instansiSingkatan || instansi.slice(0, 3).toUpperCase()}
                size={36}
              />
            ) : (
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-maroon-50 text-maroon-600">
                <GraduationCap aria-hidden className="size-4.5" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-slate-900">{jabatan}</p>
              <p className="truncate text-[11.5px] text-slate-500">{instansi}</p>
            </div>
            <span className="shrink-0 rounded-lg bg-maroon-50 px-2 py-1 text-[11px] font-bold text-maroon-600 tabular-nums">
              {kuota.toLocaleString("id-ID")} kuota
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="px-6 pt-3 pb-6">
          {/* Segmented Tabs */}
          <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-slate-100/90 p-1 text-[12.5px] font-semibold">
            <button
              type="button"
              onClick={() => {
                setTab("daftar");
                setError(null);
              }}
              className={`rounded-lg py-2 transition-all ${
                tab === "daftar"
                  ? "bg-white text-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.08)]"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              Daftar Gratis
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("masuk");
                setError(null);
              }}
              className={`rounded-lg py-2 transition-all ${
                tab === "masuk"
                  ? "bg-white text-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.08)]"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              Masuk Akun
            </button>
          </div>

          {/* Google 1-Click */}
          <a
            href={`/api/auth/google?next=${encodedNext}`}
            className={googleButton}
          >
            <GoogleIcon />
            <span>Lanjut dengan Google</span>
          </a>

          <div className="my-2.5"><AuthDivider>atau</AuthDivider></div>

          {tab === "daftar" ? (
            <div className="space-y-3">
              <Link
                href={`/daftar?next=${encodedNext}`}
                className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-maroon-600 px-4 text-sm font-semibold text-white hover:bg-maroon-700"
              >
                <span>Daftar dengan Email</span>
                <ArrowRight aria-hidden className="size-4" />
              </Link>

              <p className="pt-1 text-center text-[12px] text-slate-500">
                Sudah punya akun?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setTab("masuk");
                    setError(null);
                  }}
                  className="font-semibold text-slate-900 underline decoration-slate-300 underline-offset-2 transition-colors hover:text-maroon-600"
                >
                  Masuk sekarang
                </button>
              </p>
            </div>
          ) : (
            <form onSubmit={(e) => void handleLogin(e)} className="space-y-2.5">
              <AuthField id="modal-login-email" label="Email" icon={Mail} type="email" required autoComplete="email"
                value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
              <AuthField id="modal-login-password" label="Kata sandi" icon={Lock} type="password" required autoComplete="current-password"
                value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Kata sandi" />
              <div className="text-right">
                <Link href={withNext("/lupa-password", nextUrl)} className="text-xs font-medium text-maroon-600 hover:underline">Lupa kata sandi?</Link>
              </div>

              {error && (
                <p className="rounded-xl bg-maroon-50 px-3 py-2 text-[12px] font-medium text-maroon-600">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-maroon-600 px-4 text-sm font-semibold text-white hover:bg-maroon-700 disabled:opacity-60"
              >
                <span>{busy ? "Memproses…" : "Masuk & Buka Formasi"}</span>
                {!busy && <ArrowRight aria-hidden className="size-4" />}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
