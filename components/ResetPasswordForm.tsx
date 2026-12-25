"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, Lock, Mail } from "lucide-react";
import { AuthField, AuthShell, authButton, authLink } from "@/components/AuthShell";
import { withNext } from "@/lib/next-path";

export function ResetPasswordForm({ emailReady, next = null }: { emailReady: boolean; /** Halaman tujuan setelah masuk. */ next?: string | null }) {
  const loginHref = withNext("/masuk", next);
  const [step, setStep] = useState<"email" | "verify" | "done">("email");
  const [email, setEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setInterval(() => setCooldown((c) => (c > 1 ? c - 1 : 0)), 1000);
    return () => window.clearInterval(t);
  }, [cooldown]);

  const sendOtp = async () => {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, purpose: "RESET_PASSWORD" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Gagal mengirim kode reset password.");
        if (typeof data.retryAfterSec === "number") setCooldown(data.retryAfterSec);
        return;
      }
      setStep("verify");
      setInfo(data.message ?? "Kode OTP reset password telah dikirim ke emailmu.");
      setCooldown(60);
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setBusy(false);
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendOtp();
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otpCode: otpCode.trim(), newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Gagal memperbarui kata sandi.");
        return;
      }
      setStep("done");
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setBusy(false);
    }
  };

  if (step === "done") {
    return (
      <AuthShell
        back={{ href: loginHref, label: "Kembali ke Masuk" }}
        title="Kata sandi diperbarui"
        subtitle={<>Silakan masuk dengan kata sandi baru untuk <strong className="text-ink">{email}</strong>.</>}
      >
        <Link href={loginHref} className={authButton}>Masuk sekarang</Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      back={{ href: loginHref, label: "Kembali ke Masuk" }}
      title={step === "email" ? "Lupa kata sandi?" : "Verifikasi kode"}
      subtitle={step === "email"
        ? "Kami kirim kode OTP 6 digit ke email terdaftarmu."
        : "Masukkan kode dari email dan kata sandi baru."}
      footer={<>Ingat kata sandimu? <Link href={loginHref} className={authLink}>Masuk</Link></>}
    >
      {!emailReady && (
        <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-amber-900">
          Pengiriman email OTP sedang diaktifkan. Jika mendaftar dengan Google, masuk lewat tombol Google.
        </p>
      )}
      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl bg-maroon-50 px-3.5 py-2.5 text-[13px] text-maroon-700">
          <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {info && step === "verify" && <p className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-emerald-900">{info}</p>}

      {step === "email" ? (
        <form onSubmit={handleRequestOtp} className="space-y-2.5">
          <AuthField id="reset-email" label="Alamat email" icon={Mail} type="email" required autoComplete="email"
            value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
          <button type="submit" disabled={busy || !emailReady} className={authButton}>
            {busy ? "Mengirim kode…" : "Kirim kode OTP"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleReset} className="space-y-2.5">
          <label htmlFor="reset-otp" className="sr-only">Kode OTP 6 digit</label>
          <input
            id="reset-otp"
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
            <button type="button" onClick={() => { setStep("email"); setOtpCode(""); setError(null); }} className="min-h-8 text-slate-500 hover:text-ink">Ubah email</button>
            <button type="button" disabled={busy || cooldown > 0} onClick={sendOtp} className="min-h-8 font-semibold text-maroon-600 hover:underline disabled:text-slate-400 disabled:no-underline">
              {cooldown > 0 ? `Kirim ulang (${cooldown}d)` : "Kirim ulang"}
            </button>
          </div>
          <AuthField id="reset-pwd" label="Kata sandi baru" icon={Lock} type="password" required minLength={8} autoComplete="new-password"
            value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Kata sandi baru (min. 8 karakter)" />
          <button type="submit" disabled={busy} className={authButton}>
            {busy ? "Menyimpan…" : "Simpan kata sandi baru"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
