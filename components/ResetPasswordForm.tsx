"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { withNext } from "@/lib/next-path";

const SHOWCASE_SLIDES = [
  {
    badge: "Simulasi CAT CPNS 2026",
    title: "Ukur kesiapan sebelum hari ujian.",
    description:
      "Latihan soal TWK, TIU, TKP, dan SKB mengacu format PermenPANRB 18/2026 lengkap dengan pembahasan, analisis skor, dan buku salah.",
  },
  {
    badge: "Referensi Formasi 2026",
    title: "28.683+ formasi & 23 edaran instansi.",
    description:
      "Cari formasi sesuai jurusanmu, bandingkan kuota serta penghasilan, dan akses PDF pengumuman instansi dalam satu tempat.",
  },
  {
    badge: "Dashboard Progres Personal",
    title: "Pantau target dan zona aman Top 3×.",
    description:
      "Simpan formasi incaran, ukur posisi nilaimu terhadap ambang batas kelulusan, dan ikuti Tryout Nasional terjadwal.",
  },
] as const;

function FormasiLogoMark() {
  return (
    <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-[#FAFAFB] shadow-[0_6px_18px_-10px_rgba(15,23,42,0.22)] ring-1 ring-[#EAEAEF]">
      <svg aria-hidden viewBox="0 0 18 18" className="size-5">
        <circle cx="3" cy="3" r="1.7" fill="#0F172A" />
        <circle cx="9" cy="3" r="1.7" fill="#0F172A" />
        <circle cx="15" cy="3" r="1.7" fill="#0F172A" />
        <circle cx="3" cy="9" r="1.7" fill="#0F172A" />
        <circle cx="9" cy="9" r="1.7" fill="#0F172A" />
        <circle cx="15" cy="9" r="1.7" fill="#0F172A" />
        <circle cx="3" cy="15" r="1.7" fill="#0F172A" />
        <circle cx="9" cy="15" r="1.7" fill="#0F172A" />
        <circle cx="15" cy="15" r="1.7" fill="#DC2626" />
      </svg>
    </span>
  );
}

export function ResetPasswordForm({ emailReady, next = null }: { emailReady: boolean; /** Halaman tujuan setelah masuk. */ next?: string | null }) {
  const loginHref = withNext("/masuk", next);
  const [step, setStep] = useState<"email" | "verify" | "done">("email");
  const [email, setEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % SHOWCASE_SLIDES.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [paused]);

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

  const activeSlide = SHOWCASE_SLIDES[slideIdx];

  return (
    <div className="grid min-h-dvh w-full bg-white lg:grid-cols-2">
      {/* KOLOM KIRI: Form Reset Password (selaras /masuk & /daftar) */}
      <div className="relative flex flex-col justify-between px-6 py-6 sm:px-12 sm:py-8">
        <div className="flex items-center justify-between">
          <Link
            href={loginHref}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12.5px] font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-ink"
          >
            <ArrowLeft aria-hidden className="size-3.5" />
            <span>Kembali ke Masuk</span>
          </Link>
          <span className="text-[12px] font-semibold tracking-[-0.02em] text-slate-400">
            portalcpns.com
          </span>
        </div>

        <div className="mx-auto my-8 w-full max-w-[380px]">
          {step === "done" ? (
            <div className="flex flex-col items-center text-center">
              <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <CheckCircle2 aria-hidden className="size-7" />
              </span>
              <h1 className="mt-5 text-[26px] font-semibold tracking-[-0.03em] text-ink">
                Kata Sandi Diperbarui!
              </h1>
              <p className="mt-2 text-[13.5px] leading-relaxed text-slate-500">
                Kata sandi untuk <strong className="text-ink">{email}</strong> berhasil diatur ulang. Silakan masuk menggunakan kata sandi barumu.
              </p>
              <Link
                href={loginHref}
                className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#0F172A] text-[14px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(15,23,42,0.55)] transition-colors hover:bg-[#1E293B]"
              >
                Masuk Sekarang
              </Link>
            </div>
          ) : (
            <>
              <div className="flex flex-col items-center text-center">
                <Link href="/" aria-label="Portal CPNS Beranda" className="transition-transform hover:scale-105">
                  <FormasiLogoMark />
                </Link>
                <h1 className="mt-5 text-[26px] font-semibold tracking-[-0.03em] text-ink">
                  {step === "email" ? "Lupa Kata Sandi?" : "Verifikasi Kode OTP"}
                </h1>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-500">
                  {step === "email"
                    ? "Masukkan email terdaftar untuk menerima kode OTP 6 digit pengatur ulang kata sandi."
                    : "Masukkan kode 6 digit dari inbox emailmu beserta kata sandi baru."}
                </p>
              </div>

              {!emailReady && (
                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-[12.5px] leading-relaxed text-amber-900">
                  Layanan pengiriman email OTP sedang dalam tahap aktivasi. Jika mendaftar dengan Google, silakan langsung masuk lewat tombol Google.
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
                      Alamat email
                    </label>
                    <input
                      id="reset-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="h-11 w-full rounded-xl border border-slate-200/90 bg-[#F8F9FB] px-3.5 text-[14px] text-ink placeholder:text-slate-400 transition-colors focus:border-ink/40 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy || !emailReady}
                    className="mt-1 inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#0F172A] text-[14px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(15,23,42,0.55)] transition-colors hover:bg-[#1E293B] disabled:cursor-not-allowed disabled:opacity-50"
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
                        onClick={() => {
                          setStep("email");
                          setOtpCode("");
                          setError(null);
                        }}
                        className="text-[11.5px] font-medium text-slate-500 hover:text-ink"
                      >
                        Ubah email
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
                    <div className="mt-2 flex items-center justify-between text-[12px] text-slate-500">
                      <span className="truncate pr-2">
                        Ke <strong className="text-ink">{email}</strong>
                      </span>
                      <button
                        type="button"
                        disabled={busy || cooldown > 0}
                        onClick={sendOtp}
                        className="shrink-0 font-semibold text-[#DC2626] hover:underline disabled:text-slate-400 disabled:no-underline"
                      >
                        {cooldown > 0 ? `Kirim ulang (${cooldown}d)` : "Kirim ulang"}
                      </button>
                    </div>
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
                        minLength={8}
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimal 8 karakter"
                        className="h-11 w-full rounded-xl border border-slate-200/90 bg-[#F8F9FB] pl-3.5 pr-11 text-[14px] text-ink placeholder:text-slate-400 transition-colors focus:border-ink/40 focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPwd((v) => !v)}
                        aria-label={showPwd ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-200/60 hover:text-ink"
                      >
                        {showPwd ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="mt-1 inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#0F172A] text-[14px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(15,23,42,0.55)] transition-colors hover:bg-[#1E293B] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busy ? "Menyimpan…" : "Simpan Kata Sandi Baru"}
                  </button>
                </form>
              )}

              <p className="mt-5 text-center text-[13px] text-slate-500">
                Ingat kata sandimu?{" "}
                <Link
                  href={loginHref}
                  className="font-semibold text-ink underline decoration-slate-300 underline-offset-4 hover:text-[#DC2626] hover:decoration-[#DC2626]"
                >
                  Masuk sekarang
                </Link>
              </p>
            </>
          )}
        </div>

        <p className="text-center text-[11.5px] leading-relaxed text-slate-400">
          Dengan melanjutkan, kamu menyetujui ketentuan penggunaan platform independen{" "}
          <span className="font-medium text-slate-500">Portal CPNS (portalcpns.com)</span>.
        </p>
      </div>

      {/* KOLOM KANAN: Editorial Visual Panel (identik dengan /masuk & /daftar) */}
      <div className="hidden p-4 lg:flex lg:p-5">
        <div
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[28px] border border-slate-200/70 shadow-[0_24px_60px_-32px_rgba(15,23,42,0.22)]"
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(65% 58% at 12% 18%, rgba(217, 249, 157, 0.92) 0%, transparent 62%), radial-gradient(60% 55% at 92% 14%, rgba(167, 243, 208, 0.9) 0%, transparent 60%), radial-gradient(65% 60% at 85% 90%, rgba(196, 181, 253, 0.78) 0%, transparent 62%), radial-gradient(58% 52% at 50% 0%, rgba(224, 242, 254, 0.98) 0%, transparent 68%), linear-gradient(155deg, #f7fee7 0%, #f0f9ff 48%, #eef2ff 100%)",
            }}
          />

          <Image
            src="/dashboard/civic-skyline.svg"
            alt=""
            width={900}
            height={220}
            aria-hidden
            draggable={false}
            unoptimized
            className="pointer-events-none absolute bottom-[30%] left-1/2 w-[114%] max-w-none -translate-x-1/2 select-none opacity-[0.11]"
          />

          <div className="relative z-20 flex items-center justify-between px-8 pt-7">
            <span className="text-[12.5px] font-semibold tracking-[-0.01em] text-ink/75">
              {activeSlide.badge}
            </span>
            <span className="text-[11.5px] font-medium tracking-[0.04em] text-ink/50">
              Portal CPNS
            </span>
          </div>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-end justify-center px-4 pt-16">
            <Image
              src="/hero/cpns-trio-cutout.webp"
              alt="Peserta seleksi CPNS 2026 berseragam putih siap mengikuti ujian CAT BKN"
              width={1024}
              height={680}
              priority
              draggable={false}
              className="h-auto max-h-[76%] w-[94%] max-w-[600px] select-none object-contain object-bottom brightness-[0.94] contrast-[1.03] drop-shadow-[0_24px_38px_rgba(15,23,42,0.14)]"
            />
          </div>

          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[58%]"
            style={{
              background:
                "linear-gradient(to top, rgba(15, 23, 42, 0.94) 0%, rgba(15, 23, 42, 0.78) 28%, rgba(15, 23, 42, 0.34) 56%, rgba(15, 23, 42, 0) 100%)",
            }}
          />

          <div className="relative z-30 mt-auto px-8 pb-8 pt-10">
            <div className="flex items-center gap-2" role="tablist" aria-label="Sorotan fitur Portal CPNS">
              {SHOWCASE_SLIDES.map((s, idx) => (
                <button
                  key={s.badge}
                  type="button"
                  role="tab"
                  aria-selected={idx === slideIdx}
                  aria-label={s.badge}
                  onClick={() => setSlideIdx(idx)}
                  className={`h-1 rounded-full transition-all duration-300 ${
                    idx === slideIdx
                      ? "w-10 bg-white"
                      : "w-6 bg-white/35 hover:bg-white/60"
                  }`}
                />
              ))}
            </div>
            <h2 className="mt-4 text-[24px] font-semibold leading-[1.2] tracking-[-0.025em] text-white">
              {activeSlide.title}
            </h2>
            <p className="mt-2 max-w-[46ch] text-[13.5px] leading-relaxed text-white/80">
              {activeSlide.description}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
