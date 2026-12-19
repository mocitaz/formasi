"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, X } from "lucide-react";

/** Batas penutupan pendaftaran CPNS 2026: 21 Desember 2026 pukul 23:59:59 WIB */
const DEADLINE_MS = new Date("2026-12-21T23:59:59+07:00").getTime();
const DISMISS_TS_KEY = "pcpns_closing_modal_dismissed_at_v1";
const COOLDOWN_MS = 15 * 60 * 1000; // Muncul maksimal 1× setiap 15 menit per perangkat

const EXCLUDED_PREFIXES = [
  "/admin",
  "/masuk",
  "/daftar",
  "/lupa-password",
  "/reset-password",
  "/dashboard",
  "/profil",
  "/akun",
  "/pengaturan",
  "/checkout",
  "/maintenance",
  "/error",
  "/tryout/",
  "/latihan/",
  "/formasi/",
  "/instansi/",
  "/jurusan/",
];

type TimeLeft = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

function calcTimeLeft(nowMs: number): TimeLeft | null {
  const diff = DEADLINE_MS - nowMs;
  if (diff <= 0) return null;
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { days, hours, minutes, seconds };
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function isInCooldown(nowMs: number): boolean {
  try {
    const raw = window.localStorage.getItem(DISMISS_TS_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    if (!Number.isFinite(ts)) return false;
    return nowMs - ts < COOLDOWN_MS;
  } catch {
    return false;
  }
}

export function ClosingCountdownModal() {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(null);

  const isExcluded = EXCLUDED_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  useEffect(() => {
    if (isExcluded) {
      setOpen(false);
      return;
    }

    const now = Date.now();
    const initial = calcTimeLeft(now);
    if (!initial || isInCooldown(now)) return;

    const showTimer = window.setTimeout(() => {
      const currentNow = Date.now();
      const current = calcTimeLeft(currentNow);
      if (!current || isInCooldown(currentNow)) return;
      setTimeLeft(current);
      setOpen(true);
    }, 450);

    return () => window.clearTimeout(showTimer);
  }, [isExcluded, pathname]);

  useEffect(() => {
    if (!open) return;

    const interval = window.setInterval(() => {
      const next = calcTimeLeft(Date.now());
      if (!next) {
        setOpen(false);
        setTimeLeft(null);
        return;
      }
      setTimeLeft(next);
    }, 1000);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const dismiss = () => {
    setOpen(false);
    try {
      window.localStorage.setItem(DISMISS_TS_KEY, String(Date.now()));
    } catch {
      /* abaikan bila localStorage diblokir */
    }
  };

  if (!open || !timeLeft || isExcluded) return null;

  const units = [
    { label: "HARI", value: pad2(timeLeft.days) },
    { label: "JAM", value: pad2(timeLeft.hours) },
    { label: "MENIT", value: pad2(timeLeft.minutes) },
    { label: "DETIK", value: pad2(timeLeft.seconds) },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="closing-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090D16]/70 p-4 backdrop-blur-[3px] animate-in fade-in duration-200"
      onClick={dismiss}
    >
      {/* Wrapper supaya tombol close & elemen 3D bisa keluar rapi dari tepi banner */}
      <div className="relative w-full max-w-[360px] sm:max-w-[680px]" onClick={(e) => e.stopPropagation()}>
        {/* 3D Floating Alert Triangle keluar di pojok kiri atas banner */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-5 -left-3 z-30 -rotate-12 drop-shadow-[0_14px_22px_rgba(0,0,0,0.42)] sm:-top-8 sm:-left-7"
        >
          <svg
            width="74"
            height="70"
            viewBox="0 0 84 78"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-[48px] w-[52px] sm:h-[70px] sm:w-[74px]"
          >
            <defs>
              <linearGradient id="triSide3d" x1="12" y1="68" x2="76" y2="74" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#92400E" />
                <stop offset="55%" stopColor="#B45309" />
                <stop offset="100%" stopColor="#78350F" />
              </linearGradient>
              <linearGradient id="triFace3d" x1="20" y1="8" x2="62" y2="68" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="38%" stopColor="#FBBF24" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
              <linearGradient id="triGloss3d" x1="42" y1="10" x2="42" y2="42" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="triStroke3d" x1="16" y1="12" x2="68" y2="68" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FEF9C3" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.3" />
              </linearGradient>
            </defs>
            {/* 3D Extruded Bottom/Side Depth */}
            <path
              d="M36.2 13.4C39.2 8.2 46.8 8.2 49.8 13.4L76.6 59.8C79.6 65 75.8 71.5 69.8 71.5H16.2C10.2 71.5 6.4 65 9.4 59.8L36.2 13.4Z"
              fill="url(#triSide3d)"
            />
            {/* 3D Front Face */}
            <path
              d="M34.2 8.4C37.2 3.2 44.8 3.2 47.8 8.4L74.6 54.8C77.6 60 73.8 66.5 67.8 66.5H14.2C8.2 66.5 4.4 60 7.4 54.8L34.2 8.4Z"
              fill="url(#triFace3d)"
              stroke="url(#triStroke3d)"
              strokeWidth="1.8"
            />
            {/* Glossy Top Specular Sheen */}
            <path
              d="M36.3 11.8C38.4 8.2 43.6 8.2 45.7 11.8L57.5 32.5C47.5 37.2 34.5 37.2 24.5 32.5L36.3 11.8Z"
              fill="url(#triGloss3d)"
            />
            {/* Embossed Exclamation Mark */}
            <rect x="37.2" y="23.5" width="7.6" height="21" rx="3.8" fill="#7C2D12" fillOpacity="0.35" transform="translate(0 1.6)" />
            <circle cx="41" cy="53.4" r="4.3" fill="#7C2D12" fillOpacity="0.35" transform="translate(0 1.6)" />
            <rect x="37.2" y="23.5" width="7.6" height="21" rx="3.8" fill="#0F172A" />
            <circle cx="41" cy="53.4" r="4.3" fill="#0F172A" />
          </svg>
        </div>

        <button
          type="button"
          onClick={dismiss}
          aria-label="Tutup banner"
          className="absolute -top-3 -right-2.5 z-30 inline-flex size-9 items-center justify-center rounded-full bg-white text-[#0F172A] shadow-[0_6px_20px_rgba(0,0,0,0.35)] transition-transform hover:scale-105 hover:bg-[#FEF2F2] hover:text-[#DC2626] sm:-top-3.5 sm:-right-3.5 sm:size-8"
        >
          <X className="size-4 stroke-[2.5]" />
        </button>

        {/* Full-Bleed Campaign Banner */}
        <div className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#B91C1C] via-[#DC2626] to-[#7F1D1D] text-white shadow-[0_32px_80px_-18px_rgba(0,0,0,0.65)] ring-1 ring-white/20">
          {/* Clean editorial lighting + subtle 3D inner depth */}
          <div
            aria-hidden
            className="pointer-events-none absolute -top-24 -left-24 size-72 rounded-full bg-white/10 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 -bottom-24 size-80 rounded-full bg-[#0F172A]/45 blur-3xl"
          />
          {/* Subtle floating 3D triangle silhouette inside banner for depth */}
          <svg
            aria-hidden
            viewBox="0 0 84 78"
            className="pointer-events-none absolute -bottom-5 left-[44%] hidden size-20 rotate-[18deg] opacity-[0.12] sm:block"
            fill="none"
          >
            <path
              d="M34.2 8.4C37.2 3.2 44.8 3.2 47.8 8.4L74.6 54.8C77.6 60 73.8 66.5 67.8 66.5H14.2C8.2 66.5 4.4 60 7.4 54.8L34.2 8.4Z"
              fill="#FFFFFF"
            />
          </svg>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 hidden w-[44%] bg-gradient-to-l from-[#0F172A]/35 via-[#0F172A]/10 to-transparent sm:block"
          />

          <div className="relative z-10 flex flex-col sm:min-h-[296px] sm:flex-row sm:items-stretch">
            {/* Left Content Area */}
            <div className="flex flex-1 flex-col items-center justify-center px-5 pt-7 pb-6 text-center sm:max-w-[58%] sm:items-start sm:py-7 sm:pr-4 sm:pl-10 sm:text-left">
              {/* Brand Lockup + Deadline */}
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start sm:gap-2.5">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-bold tracking-[-0.01em] text-white sm:text-[12.5px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/brand/formasi-symbol-white.svg"
                    alt=""
                    aria-hidden="true"
                    className="size-4 shrink-0"
                  />
                  <span>Portal CPNS</span>
                </span>
                <span aria-hidden className="h-3 w-px bg-white/30" />
                <span className="text-[10.5px] font-semibold tracking-[0.06em] text-white/85 uppercase sm:text-[11px]">
                  Tutup 21 Des · 23.59 WIB
                </span>
              </div>

              <h2
                id="closing-modal-title"
                className="mt-3 text-[22px] leading-[1.14] font-extrabold tracking-[-0.03em] text-white sm:text-[28px] sm:leading-[1.12]"
              >
                Jangan lupa daftar,
                <br />
                tentukan formasimu!
              </h2>

              {/* Bold Campaign Countdown */}
              <div className="mt-5 flex items-center justify-center gap-1.5 sm:justify-start">
                {units.map((u, idx) => (
                  <div key={u.label} className="flex items-center gap-1.5">
                    <div className="min-w-[56px] rounded-xl bg-[#0F172A]/45 px-2 py-2.5 text-center ring-1 ring-white/15 backdrop-blur-sm tabular-nums sm:min-w-[58px] sm:py-2">
                      <div className="text-[21px] leading-none font-extrabold tracking-[-0.02em] text-white sm:text-[23px]">
                        {u.value}
                      </div>
                      <div className="mt-1 text-[9px] font-bold tracking-[0.08em] text-white/70">
                        {u.label}
                      </div>
                    </div>
                    {idx < units.length - 1 && (
                      <span aria-hidden className="text-[16px] font-bold text-white/55 sm:text-[17px]">
                        :
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {/* Single Crisp Banner CTA */}
              <div className="mt-5 flex w-full items-center justify-center sm:w-auto sm:justify-start">
                <Link
                  href="/cari"
                  onClick={dismiss}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-white px-5 text-[13.5px] font-bold text-[#0F172A] shadow-[0_12px_28px_-10px_rgba(0,0,0,0.45)] transition-all hover:bg-[#FFF5F5] hover:text-[#DC2626] sm:w-auto"
                >
                  <span>Cek Formasi Sekarang</span>
                  <ArrowRight aria-hidden className="size-4" />
                </Link>
              </div>
            </div>

            {/* Right Full-Height People Visual (hanya tampil di desktop/tablet) */}
            <div className="relative hidden items-end justify-center sm:flex sm:w-[42%] sm:px-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/hero/cpns-duo-banner.webp"
                alt="Peserta CPNS 2026"
                className="h-[170px] w-auto object-contain object-bottom drop-shadow-[0_14px_28px_rgba(0,0,0,0.35)] sm:absolute sm:-right-4 sm:bottom-0 sm:h-[240px] sm:max-w-none"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
