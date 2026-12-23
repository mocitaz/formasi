"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Eye, EyeOff, GraduationCap } from "lucide-react";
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
  const [showPwd, setShowPwd] = useState(false);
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
            className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200/90 bg-white px-4 text-[13.5px] font-semibold text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-slate-300 hover:bg-slate-50"
          >
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.9z" />
              <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
              <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
              <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
            </svg>
            <span>Lanjut dengan Google</span>
          </a>

          <div className="my-3.5 flex items-center gap-3 text-[11.5px] font-medium text-slate-400">
            <span className="h-px flex-1 bg-slate-200/80" />
            <span>atau</span>
            <span className="h-px flex-1 bg-slate-200/80" />
          </div>

          {tab === "daftar" ? (
            <div className="space-y-3">
              <Link
                href={`/daftar?next=${encodedNext}`}
                className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-maroon-500 to-maroon-600 px-4 text-[13.5px] font-semibold text-white shadow-[0_12px_24px_-10px_rgba(166,51,60,0.65)] transition-all hover:brightness-105"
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
            <form onSubmit={(e) => void handleLogin(e)} className="space-y-3">
              <div>
                <label htmlFor="modal-login-email" className="block text-[12px] font-semibold text-slate-900">
                  Email
                </label>
                <input
                  id="modal-login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-[13.5px] text-slate-900 placeholder:text-slate-400 transition-colors focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="modal-login-password" className="block text-[12px] font-semibold text-slate-900">
                    Kata Sandi
                  </label>
                  <Link href={withNext("/lupa-password", nextUrl)} className="text-[11.5px] font-medium text-maroon-600 hover:underline">
                    Lupa sandi?
                  </Link>
                </div>
                <div className="relative mt-1">
                  <input
                    id="modal-login-password"
                    type={showPwd ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white pr-10 pl-3 text-[13.5px] text-slate-900 placeholder:text-slate-400 transition-colors focus:border-slate-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    aria-label={showPwd ? "Sembunyikan sandi" : "Lihat sandi"}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                  >
                    {showPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <p className="rounded-xl bg-maroon-50 px-3 py-2 text-[12px] font-medium text-maroon-600">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-maroon-600 px-4 text-[13.5px] font-semibold text-white shadow-[0_10px_22px_-10px_rgba(15,23,42,0.55)] transition-colors hover:bg-maroon-700 disabled:opacity-60"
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
