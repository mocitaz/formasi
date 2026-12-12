"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Mail } from "lucide-react";

export function ResetPasswordForm({ emailReady }: { emailReady: boolean }) {
  const [step, setStep] = useState<"email" | "verify" | "done">("email");
  const [email, setEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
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
      setInfo(data.message ?? "Kode OTP reset password telah dikirim ke email Anda.");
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

  return (
    <div className="flex min-h-dvh flex-col bg-[#F3F5F9]">
      <header className="mx-auto flex h-16 w-full max-w-[1160px] items-center justify-between px-4 sm:px-6">
        <Link
          href="/masuk"
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium text-slate-600 transition-colors hover:bg-white hover:text-ink"
        >
          <ArrowLeft aria-hidden className="size-4" />
          <span>Kembali ke Masuk</span>
        </Link>
        <span className="text-[12.5px] font-semibold text-slate-400">portalcpns.com</span>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-[420px] rounded-[28px] border border-slate-200/85 bg-white p-7 shadow-[0_24px_60px_-36px_rgba(15,23,42,0.18)] sm:p-8">
          {step === "done" ? (
            <div className="text-center">
              <span className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <CheckCircle2 aria-hidden className="size-7" />
              </span>
              <h1 className="mt-4 text-[22px] font-semibold tracking-[-0.03em] text-ink">
                Kata Sandi Diperbarui
              </h1>
              <p className="mt-2 text-[13.5px] leading-relaxed text-slate-500">
                Kata sandi akun <strong className="text-ink">{email}</strong> berhasil diatur ulang. Silakan masuk menggunakan kata sandi baru Anda.
              </p>
              <Link
                href="/masuk"
                className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#0F172A] text-[14px] font-semibold text-white transition-colors hover:bg-[#1E293B]"
              >
                Masuk Sekarang
              </Link>
            </div>
          ) : (
            <>
              <div className="text-center">
                <span className="mx-auto inline-flex size-12 items-center justify-center rounded-2xl bg-red-50 text-[#DC2626]">
                  {step === "email" ? <Mail aria-hidden className="size-5" /> : <KeyRound aria-hidden className="size-5" />}
                </span>
                <h1 className="mt-4 text-[22px] font-semibold tracking-[-0.03em] text-ink">
                  {step === "email" ? "Lupa Kata Sandi?" : "Masukkan Kode OTP"}
                </h1>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-500">
                  {step === "email"
                    ? "Masukkan email akun Anda. Kami akan mengirimkan kode OTP 6 digit untuk mengatur ulang kata sandi."
                    : "Masukkan kode 6 digit yang kami kirim ke email Anda beserta kata sandi baru."}
                </p>
              </div>

              {!emailReady && (
                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-[12.5px] leading-relaxed text-amber-900">
                  Layanan pengiriman email OTP sedang dalam tahap aktivasi. Jika Anda mendaftar dengan Google, silakan langsung gunakan tombol <strong>Lanjutkan dengan Google</strong>.
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200/80 bg-red-50 px-3.5 py-3 text-[13px] text-[#B91C1C]"
                >
                  <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {info && step === "verify" && (
                <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-emerald-900">
                  {info}
                </div>
              )}

              {step === "email" ? (
                <form onSubmit={handleRequestOtp} className="mt-6 space-y-4">
                  <div>
                    <label htmlFor="reset-email" className="mb-1.5 block text-[12.5px] font-medium text-ink">
                      Alamat email terdaftar
                    </label>
                    <input
                      id="reset-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="h-11 w-full rounded-xl border border-slate-200/90 bg-[#F8F9FB] px-3.5 text-[14px] text-ink placeholder:text-slate-400 focus:border-ink/40 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy || !emailReady}
                    className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#0F172A] text-[14px] font-semibold text-white transition-colors hover:bg-[#1E293B] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busy ? "Mengirim kode…" : "Kirim Kode OTP"}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleReset} className="mt-6 space-y-4">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label htmlFor="reset-otp" className="text-[12.5px] font-medium text-ink">
                        Kode OTP 6 digit
                      </label>
                      <button
                        type="button"
                        disabled={busy || cooldown > 0}
                        onClick={sendOtp}
                        className="text-[12px] font-semibold text-[#DC2626] hover:underline disabled:text-slate-400 disabled:no-underline"
                      >
                        {cooldown > 0 ? `Kirim ulang (${cooldown}d)` : "Kirim ulang"}
                      </button>
                    </div>
                    <input
                      id="reset-otp"
                      type="text"
                      inputMode="numeric"
                      pattern="\d{6}"
                      maxLength={6}
                      required
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="123456"
                      className="h-12 w-full rounded-xl border border-slate-200/90 bg-[#F8F9FB] px-3.5 text-center font-mono text-[20px] font-bold tracking-[0.35em] text-ink placeholder:text-slate-300 focus:border-ink/40 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="reset-pwd" className="mb-1.5 block text-[12.5px] font-medium text-ink">
                      Kata sandi baru
                    </label>
                    <div className="relative">
                      <input
                        id="reset-pwd"
                        type={showPwd ? "text" : "password"}
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimal 6 karakter"
                        className="h-11 w-full rounded-xl border border-slate-200/90 bg-[#F8F9FB] pl-3.5 pr-11 text-[14px] text-ink placeholder:text-slate-400 focus:border-ink/40 focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPwd((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:text-ink"
                      >
                        {showPwd ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#0F172A] text-[14px] font-semibold text-white transition-colors hover:bg-[#1E293B] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busy ? "Menyimpan…" : "Simpan Kata Sandi Baru"}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
