"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Clock, X } from "lucide-react";

/** Batas penutupan pendaftaran CPNS 2026: 27 Desember 2026 pukul 23:59:59 WIB */
const DEADLINE_MS = new Date("2026-12-27T23:59:59+07:00").getTime();
const DISMISS_TS_KEY = "pcpns_closing_bar_dismissed_at_v3";
const COOLDOWN_MS = 24 * 60 * 60 * 1000; // Sembunyikan 24 jam setelah ditutup pengguna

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
  "/paket",
  "/tryout",
  "/latihan",
  "/maintenance",
  "/error",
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

/**
 * Slim top announcement bar (non-blocking) sebagai pengganti modal popup 450ms
 * agar aman terhadap Google Intrusive Interstitial mobile & tidak mengganggu funnel /paket atau /tryout.
 */
export function ClosingCountdownModal() {
  const pathname = usePathname() || "/";
  const [visible, setVisible] = useState(false);
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(null);

  const isExcluded = EXCLUDED_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  useEffect(() => {
    if (isExcluded) {
      setVisible(false);
      return;
    }

    const now = Date.now();
    const initial = calcTimeLeft(now);
    if (!initial || isInCooldown(now)) {
      setVisible(false);
      return;
    }

    setTimeLeft(initial);
    setVisible(true);
  }, [isExcluded, pathname]);

  useEffect(() => {
    if (!visible) return;
    const interval = window.setInterval(() => {
      const next = calcTimeLeft(Date.now());
      if (!next) {
        setVisible(false);
        setTimeLeft(null);
        return;
      }
      setTimeLeft(next);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [visible]);

  const dismiss = () => {
    setVisible(false);
    try {
      window.localStorage.setItem(DISMISS_TS_KEY, String(Date.now()));
    } catch {
      /* abaikan bila localStorage diblokir */
    }
  };

  if (!visible || !timeLeft || isExcluded) return null;

  const countdownText =
    timeLeft.days > 0
      ? `${timeLeft.days} hari ${pad2(timeLeft.hours)}:${pad2(timeLeft.minutes)}:${pad2(timeLeft.seconds)}`
      : `${pad2(timeLeft.hours)}:${pad2(timeLeft.minutes)}:${pad2(timeLeft.seconds)}`;

  return (
    <div
      role="region"
      aria-label="Pengingat batas pendaftaran CPNS 2026"
      className="relative z-40 bg-slate-900 text-white print:hidden"
    >
      <div className="container-page flex items-center justify-between gap-2 py-2 text-[12px] sm:text-[12.5px]">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="inline-flex items-center gap-1.5 font-semibold text-white">
            <Clock aria-hidden className="size-3.5 shrink-0 text-maroon-400" />
            <span className="truncate">Batas daftar SSCASN (27 Des 2026):</span>
          </span>
          <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[11.5px] font-bold tracking-[0.04em] text-maroon-300 tabular-nums">
            {countdownText}
          </span>
          <Link
            href="/cari"
            className="inline-flex items-center gap-1 font-semibold text-white underline decoration-white/40 underline-offset-2 transition-colors hover:text-maroon-300"
          >
            <span>Cek Formasi</span>
            <ArrowRight aria-hidden className="size-3" />
          </Link>
        </div>

        <button
          type="button"
          onClick={dismiss}
          aria-label="Tutup pengingat"
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
