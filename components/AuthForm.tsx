"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft, Eye, EyeOff, Info, ShieldCheck, UserCheck } from "lucide-react";
import { invalidateShortlistAuth } from "@/lib/shortlist";

type Mode = "login" | "register";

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

function safeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/dashboard";
  return raw;
}

function GoogleIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-[18px] shrink-0">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.65Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.88-3c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.76-2.1-6.7-4.93H1.3v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.3 14.31A7.22 7.22 0 0 1 4.92 12c0-.8.14-1.58.38-2.31V6.59H1.3A12 12 0 0 0 0 12c0 1.94.46 3.77 1.3 5.41l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.69 1.3 6.59l4 3.1c.94-2.83 3.58-4.93 6.7-4.93Z"
      />
    </svg>
  );
}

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
  const nextPath = safeNextPath(sp.get("next"));
  const initialOauthError = sp.get("error") ? (OAUTH_ERROR_MESSAGES[sp.get("error")!] ?? "Login Google gagal. Silakan coba lagi.") : null;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpInfo, setOtpInfo] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(initialOauthError);
  const [googleNotice, setGoogleNotice] = useState(false);
  const [busy, setBusy] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const isRegister = mode === "register";

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = window.setInterval(() => {
      setResendCooldown((c) => (c > 1 ? c - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [resendCooldown]);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % SHOWCASE_SLIDES.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [paused]);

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
      setOtpInfo(data.message ?? "Kode OTP 6 digit telah dikirim ke email Anda.");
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
      const target = !sp.get("next") && isStaff ? "/admin" : nextPath;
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

  const switchHref = `${isRegister ? "/masuk" : "/daftar"}${sp.get("next") ? `?next=${encodeURIComponent(nextPath)}` : ""}`;
  const activeSlide = SHOWCASE_SLIDES[slideIdx];

  return (
    <div className="grid min-h-dvh w-full bg-white lg:grid-cols-2">
      {/* KOLOM KIRI: Form Autentikasi Clean */}
      <div className="relative flex flex-col justify-between px-6 py-6 sm:px-12 sm:py-8">
        {/* Top bar minimal: tombol kembali ke beranda */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12.5px] font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-ink"
          >
            <ArrowLeft aria-hidden className="size-3.5" />
            <span>Beranda</span>
          </Link>
          <span className="text-[12px] font-semibold tracking-[-0.02em] text-slate-400">
            portalcpns.com
          </span>
        </div>

        {/* Form utama terpusat */}
        <div className="mx-auto my-8 w-full max-w-[380px]">
          <div className="flex flex-col items-center text-center">
            <Link href="/" aria-label="Portal CPNS Beranda" className="transition-transform hover:scale-105">
              <FormasiLogoMark />
            </Link>
            <h1 className="mt-5 text-[26px] font-semibold tracking-[-0.03em] text-ink">
              {isRegister ? "Buat Akun Portal CPNS" : "Selamat Datang Kembali!"}
            </h1>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-500">
              {sp.get("next")
                ? "Masuk atau daftar gratis untuk melanjutkan ke halaman tujuan."
                : isRegister
                  ? "Mulai tryout CAT 2026 gratis dan simpan formasi targetmu."
                  : "Masuk untuk melanjutkan latihan CAT & pantau target formasimu."}
            </p>
          </div>

          {/* Highlight Utama: Lanjutkan / Daftar dengan Google */}
          <div className="mt-6">
            {googleEnabled ? (
              <a
                href={sp.get("next") ? `/api/auth/google?next=${encodeURIComponent(nextPath)}` : "/api/auth/google"}
                className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200/90 bg-white px-4 text-[14px] font-semibold text-ink shadow-[0_2px_10px_-4px_rgba(15,23,42,0.12)] transition-all hover:border-slate-300 hover:bg-slate-50/80 active:scale-[0.99]"
              >
                <GoogleIcon />
                <span>{isRegister ? "Daftar dengan Google" : "Lanjutkan dengan Google"}</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setGoogleNotice(true);
                }}
                className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200/90 bg-white px-4 text-[14px] font-semibold text-ink shadow-[0_2px_10px_-4px_rgba(15,23,42,0.12)] transition-all hover:border-slate-300 hover:bg-slate-50/80 active:scale-[0.99]"
              >
                <GoogleIcon />
                <span>{isRegister ? "Daftar dengan Google" : "Lanjutkan dengan Google"}</span>
              </button>
            )}

            {googleNotice && (
              <div
                role="status"
                className="mt-3 flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-[12.5px] leading-snug text-slate-600"
              >
                <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-slate-500" />
                <span>Login Google OAuth segera aktif. Sementara silakan gunakan email di bawah.</span>
              </div>
            )}

            <div className="relative py-4">
              <div aria-hidden className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200/80" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-white px-3 text-[11px] font-medium uppercase tracking-[0.08em] text-slate-400">
                  atau dengan email
                </span>
              </div>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200/80 bg-red-50 px-3.5 py-3 text-[13px] text-[#B91C1C]"
            >
              <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-4">
            {isRegister && otpStep ? (
              <div className="space-y-4">
                {otpInfo && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-emerald-900">
                    {otpInfo}
                  </div>
                )}
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor="auth-otp" className="text-[12.5px] font-medium text-ink">
                      Kode OTP 6 digit
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setOtpStep(false);
                        setOtpCode("");
                        setError(null);
                      }}
                      className="text-[11.5px] font-medium text-slate-500 hover:text-ink"
                    >
                      Ubah email
                    </button>
                  </div>
                  <input
                    id="auth-otp"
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
                    <span>Dikirim ke <strong className="text-ink">{email}</strong></span>
                    <button
                      type="button"
                      disabled={busy || resendCooldown > 0}
                      onClick={sendRegisterOtp}
                      className="font-semibold text-[#DC2626] hover:underline disabled:text-slate-400 disabled:no-underline"
                    >
                      {resendCooldown > 0 ? `Kirim ulang (${resendCooldown}d)` : "Kirim ulang OTP"}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {isRegister && (
                  <div>
                    <label htmlFor="auth-name" className="mb-1.5 block text-[12.5px] font-medium text-ink">
                      Nama lengkap
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      minLength={2}
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Contoh: Nadia Kusuma"
                      className="h-11 w-full rounded-xl border border-slate-200/90 bg-[#F8F9FB] px-3.5 text-[14px] text-ink placeholder:text-slate-400 transition-colors focus:border-ink/40 focus:bg-white focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="mb-1.5 block text-[12.5px] font-medium text-ink">
                    Alamat email
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="h-11 w-full rounded-xl border border-slate-200/90 bg-[#F8F9FB] px-3.5 text-[14px] text-ink placeholder:text-slate-400 transition-colors focus:border-ink/40 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor="auth-password" className="text-[12.5px] font-medium text-ink">
                      Kata sandi
                    </label>
                    {!isRegister && (
                      <Link href="/lupa-password" className="text-[12px] font-medium text-[#DC2626] hover:underline">
                        Lupa kata sandi?
                      </Link>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={isRegister ? 8 : 1}
                      autoComplete={isRegister ? "new-password" : "current-password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={isRegister ? "Minimal 8 karakter" : "Masukkan kata sandi"}
                      className="h-11 w-full rounded-xl border border-slate-200/90 bg-[#F8F9FB] pl-3.5 pr-11 text-[14px] text-ink placeholder:text-slate-400 transition-colors focus:border-ink/40 focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-200/60 hover:text-ink"
                    >
                      {showPassword ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
                    </button>
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={busy}
              className="mt-1 inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#0F172A] text-[14px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(15,23,42,0.55)] transition-colors hover:bg-[#1E293B] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy
                ? "Memproses…"
                : isRegister
                  ? otpStep
                    ? "Verifikasi & Buat Akun"
                    : emailOtpEnabled
                      ? "Kirim Kode Verifikasi OTP"
                      : "Daftar Sekarang"
                  : "Masuk"}
            </button>
          </form>

          <p className="mt-5 text-center text-[13px] text-slate-500">
            {isRegister ? (
              <>
                Sudah punya akun?{" "}
                <Link href={switchHref} className="font-semibold text-ink underline decoration-slate-300 underline-offset-4 hover:text-[#DC2626] hover:decoration-[#DC2626]">
                  Masuk
                </Link>
              </>
            ) : (
              <>
                Belum punya akun?{" "}
                <Link href={switchHref} className="font-semibold text-ink underline decoration-slate-300 underline-offset-4 hover:text-[#DC2626] hover:decoration-[#DC2626]">
                  Daftar gratis
                </Link>
              </>
            )}
          </p>

          {/* Akses cepat akun demo sandbox lokal (ringkas di bawah agar tidak mengganggu highlight Google) */}
          {!dbConfigured && !isRegister && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => quickFill("peserta@formasi.web.id", "peserta123")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50/80 px-2.5 py-1.5 text-[11.5px] font-medium text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-ink"
              >
                <UserCheck aria-hidden className="size-3.5 text-slate-500" />
                <span>Demo Peserta</span>
              </button>
              <button
                type="button"
                onClick={() => quickFill("editor@formasi.web.id", "editor123")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50/80 px-2.5 py-1.5 text-[11.5px] font-medium text-slate-600 transition-colors hover:border-amber-200 hover:bg-amber-50/70 hover:text-amber-800"
              >
                <ShieldCheck aria-hidden className="size-3.5 text-amber-600" />
                <span>Demo Editor</span>
              </button>
              <button
                type="button"
                onClick={() => quickFill("admin@formasi.web.id", "admin123")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50/80 px-2.5 py-1.5 text-[11.5px] font-medium text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50/70 hover:text-[#DC2626]"
              >
                <ShieldCheck aria-hidden className="size-3.5 text-[#DC2626]" />
                <span>Demo Admin</span>
              </button>
            </div>
          )}
        </div>

        {/* Footer legal ringkas */}
        <p className="text-center text-[11.5px] leading-relaxed text-slate-400">
          Dengan melanjutkan, kamu menyetujui ketentuan penggunaan platform independen{" "}
          <span className="font-medium text-slate-500">Portal CPNS (portalcpns.com)</span>.
        </p>
      </div>

      {/* KOLOM KANAN: Editorial Visual Panel (selaras identitas Portal CPNS) */}
      <div className="hidden p-4 lg:flex lg:p-5">
        <div
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[28px] border border-[#D7E4F4] bg-[#EFF5FD] shadow-[0_24px_60px_-32px_rgba(15,23,42,0.18)]"
        >
          {/* Latar sky-blue editorial bersih selaras landing page & banner */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(68% 58% at 88% 12%, rgba(147, 197, 253, 0.52) 0%, rgba(191, 219, 254, 0.24) 48%, transparent 74%), radial-gradient(55% 48% at 14% 20%, rgba(255, 255, 255, 0.92) 0%, transparent 68%), radial-gradient(48% 45% at 8% 82%, rgba(254, 226, 226, 0.28) 0%, transparent 65%), linear-gradient(155deg, #F8FBFF 0%, #EEF5FD 50%, #DDEBFB 100%)",
            }}
          />

          {/* Lengkungan arsitektur transparan halus di belakang figur */}
          <div
            aria-hidden
            className="pointer-events-none absolute bottom-0 left-1/2 h-[78%] w-[86%] max-w-[540px] -translate-x-1/2 rounded-t-full border border-b-0 border-white/80 bg-white/30"
          />

          {/* Label atas minimalis */}
          <div className="relative z-20 flex items-center justify-between px-8 pt-7">
            <span className="text-[12.5px] font-semibold tracking-[-0.01em] text-ink/80">
              {activeSlide.badge}
            </span>
            <span className="text-[11.5px] font-semibold tracking-[0.04em] text-slate-500">
              Portal CPNS
            </span>
          </div>

          {/* Aset HD 4 peserta CPNS (3 pria + 1 wanita) berdiri tinggi & presisi */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex h-[92%] items-end justify-center px-4 pt-10">
            <Image
              src="/hero/cpns-auth-group.webp"
              alt="Peserta seleksi CPNS 2026 berseragam kemeja putih siap mengikuti ujian CAT BKN"
              width={1024}
              height={1536}
              priority
              unoptimized
              draggable={false}
              className="h-full max-h-[820px] w-auto select-none object-contain object-bottom drop-shadow-[0_24px_38px_rgba(15,23,42,0.14)]"
            />
          </div>

          {/* Scrim bawah lembut hanya menutupi area bawah agar wajah & kemeja tetap cerah */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[46%]"
            style={{
              background:
                "linear-gradient(to top, rgba(15, 23, 42, 0.94) 0%, rgba(15, 23, 42, 0.78) 32%, rgba(15, 23, 42, 0.28) 64%, rgba(15, 23, 42, 0) 100%)",
            }}
          />

          {/* Indikator slide + copy editorial di bawah */}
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
