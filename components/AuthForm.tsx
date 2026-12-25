"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Info, Lock, Mail, ShieldCheck, UserCheck, UserRound } from "lucide-react";
import { AuthDivider, AuthField, AuthShell, GoogleIcon, authButton, authLink, googleButton } from "@/components/AuthShell";
import { safeNextPath, withNext } from "@/lib/next-path";
import { invalidateShortlistAuth } from "@/lib/shortlist";

type Mode = "login" | "register";

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  oauth_state: "Sesi login Google kedaluwarsa atau tidak valid. Silakan coba lagi.",
  oauth_config: "Konfigurasi Google OAuth belum lengkap di server.",
  oauth_token: "Gagal memverifikasi token Google. Pastikan akun dan koneksi stabil, lalu coba lagi.",
  oauth_profile: "Gagal mengambil profil akun Google. Silakan coba lagi.",
  account_suspended: "Akun ini sedang dinonaktifkan oleh admin.",
};

export function AuthForm({
  mode,
  dbConfigured,
  googleEnabled = false,
  emailOtpEnabled = false,
}: {
  mode: Mode;
  dbConfigured: boolean;
  googleEnabled?: boolean;
  emailOtpEnabled?: boolean;
}) {
  const router = useRouter();
  const sp = useSearchParams();
  const next = safeNextPath(sp.get("next"));
  const nextPath = next ?? "/dashboard";
  const initialOauthError = sp.get("error") ? (OAUTH_ERROR_MESSAGES[sp.get("error")!] ?? "Login Google gagal. Silakan coba lagi.") : null;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpInfo, setOtpInfo] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [error, setError] = useState<string | null>(initialOauthError);
  const [googleNotice, setGoogleNotice] = useState(false);
  const [busy, setBusy] = useState(false);

  const isRegister = mode === "register";

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = window.setInterval(() => {
      setResendCooldown((c) => (c > 1 ? c - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [resendCooldown]);

  const sendRegisterOtp = async () => {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name, purpose: "VERIFY_EMAIL" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Gagal mengirim kode OTP.");
        if (typeof data.retryAfterSec === "number") setResendCooldown(data.retryAfterSec);
        return;
      }
      setOtpStep(true);
      setOtpInfo(data.message ?? "Kode OTP 6 digit telah dikirim ke emailmu.");
      setResendCooldown(60);
    } catch {
      setError("Gagal terhubung ke server. Periksa koneksi internetmu.");
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isRegister && emailOtpEnabled && !otpStep) {
      await sendRegisterOtp();
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const payload = isRegister
        ? { name, email, password, ...(emailOtpEnabled ? { otpCode: otpCode.trim() } : {}) }
        : { email, password };
      const res = await fetch(isRegister ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Terjadi kesalahan. Coba lagi.");
        return;
      }
      invalidateShortlistAuth();
      const role = data.user?.role;
      const isStaff = role === "ADMIN" || role === "EDITOR";
      const target = !next && isStaff ? "/admin" : nextPath;
      router.push(target);
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server. Periksa koneksi internetmu.");
    } finally {
      setBusy(false);
    }
  };

  const quickFill = (demoEmail: string, demoPwd: string) => {
    setEmail(demoEmail);
    setPassword(demoPwd);
    setError(null);
    setGoogleNotice(false);
  };

  const switchHref = withNext(isRegister ? "/masuk" : "/daftar", next);

  const googleLabel = isRegister ? "Daftar dengan Google" : "Lanjutkan dengan Google";
  const demo = [
    { label: "Demo Peserta", email: "peserta@formasi.web.id", password: "peserta123", icon: UserCheck },
    { label: "Demo Editor", email: "editor@formasi.web.id", password: "editor123", icon: ShieldCheck },
    { label: "Demo Admin", email: "admin@formasi.web.id", password: "admin123", icon: ShieldCheck },
  ];

  return (
    <AuthShell
      back={{ href: "/", label: "Beranda" }}
      title={isRegister ? "Buat akun" : "Masuk"}
      subtitle={next
        ? "Masuk atau daftar gratis untuk melanjutkan."
        : isRegister
          ? "Mulai tryout CAT gratis dan simpan formasi targetmu."
          : "Lanjutkan latihan CAT dan pantau target formasimu."}
      footer={<>
        {isRegister ? "Sudah punya akun?" : "Belum punya akun?"}{" "}
        <Link href={switchHref} className={authLink}>{isRegister ? "Masuk" : "Daftar gratis"}</Link>
      </>}
      after={!dbConfigured && !isRegister ? (
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {demo.map((d) => (
            <button key={d.label} type="button" onClick={() => quickFill(d.email, d.password)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-slate-200 px-3 text-[11.5px] font-medium text-slate-600 hover:bg-slate-50">
              <d.icon aria-hidden className="size-3.5" /> {d.label}
            </button>
          ))}
        </div>
      ) : null}
    >
      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl bg-maroon-50 px-3.5 py-2.5 text-[13px] text-maroon-700">
          <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-2.5">
        {isRegister && otpStep ? (
          <div className="space-y-2.5">
            {otpInfo && <p className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-emerald-900">{otpInfo}</p>}
            <label htmlFor="auth-otp" className="sr-only">Kode OTP 6 digit</label>
            <input
              id="auth-otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              required
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="Kode 6 digit"
              className="h-12 w-full rounded-xl border border-transparent bg-slate-100 text-center text-xl font-bold tracking-[0.3em] tabular-nums placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-500 focus:border-maroon-600 focus:bg-white focus:outline-none"
            />
            <p className="text-xs text-slate-500 [overflow-wrap:anywhere]">Dikirim ke <strong className="text-ink">{email}</strong></p>
            <div className="flex justify-between gap-2 text-xs">
              <button type="button" onClick={() => { setOtpStep(false); setOtpCode(""); setError(null); }} className="min-h-8 text-slate-500 hover:text-ink">Ubah email</button>
              <button type="button" disabled={busy || resendCooldown > 0} onClick={sendRegisterOtp} className="min-h-8 font-semibold text-maroon-600 hover:underline disabled:text-slate-400 disabled:no-underline">
                {resendCooldown > 0 ? `Kirim ulang (${resendCooldown}d)` : "Kirim ulang OTP"}
              </button>
            </div>
          </div>
        ) : (
          <>
            {isRegister && (
              <AuthField id="auth-name" label="Nama lengkap" icon={UserRound} required minLength={2} autoComplete="name"
                value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama lengkap" />
            )}
            <AuthField id="auth-email" label="Alamat email" icon={Mail} type="email" required autoComplete="email"
              value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
            <AuthField id="auth-password" label="Kata sandi" icon={Lock} type="password" required
              minLength={isRegister ? 8 : 1} autoComplete={isRegister ? "new-password" : "current-password"}
              value={password} onChange={(e) => setPassword(e.target.value)}
              placeholder={isRegister ? "Kata sandi (min. 8 karakter)" : "Kata sandi"} />
            {!isRegister && (
              <div className="text-right">
                <Link href={withNext("/lupa-password", next)} className="text-xs font-medium text-maroon-600 hover:underline">Lupa kata sandi?</Link>
              </div>
            )}
          </>
        )}

        <button type="submit" disabled={busy} className={authButton}>
          {busy
            ? "Memproses…"
            : isRegister
              ? otpStep
                ? "Verifikasi & buat akun"
                : emailOtpEnabled
                  ? "Kirim kode verifikasi"
                  : "Daftar"
              : "Masuk"}
        </button>
      </form>

      <AuthDivider>atau</AuthDivider>

      {googleEnabled ? (
        <a href={withNext("/api/auth/google", next)} className={googleButton}><GoogleIcon />{googleLabel}</a>
      ) : (
        <button type="button" onClick={() => { setError(null); setGoogleNotice(true); }} className={googleButton}><GoogleIcon />{googleLabel}</button>
      )}
      {googleNotice && (
        <p role="status" className="flex items-start gap-2 rounded-xl bg-slate-100 px-3 py-2.5 text-[12.5px] leading-snug text-slate-600">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
          Login Google segera aktif. Sementara silakan gunakan email di atas.
        </p>
      )}
    </AuthShell>
  );
}
