"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Armchair,
  Bookmark,
  BookmarkCheck,
  Calendar,
  ChevronDown,
  ChevronRight,
  Compass,
  CreditCard,
  FileCheck2,
  History,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Play,
  Scale,
  Search,
  ShieldCheck,
  UserCog,
  X,
  Zap,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { UserAvatar } from "@/components/UserAvatar";
import type { SessionUser } from "@/lib/auth/session";

const TIER_SHORT: Record<SessionUser["activeTier"], string> = {
  FREE: "Starter",
  ECERAN: "Tiket Tryout",
  SKD_INTENSIF: "SKD Intensif",
  ALL_ACCESS: "All-Access",
};

type Props = {
  user: SessionUser;
  title: string;
  subtitle: string;
  activeNav: "kursi-saya";
  packageCount?: number;
  attemptCount?: number;
  children: ReactNode;
};

export function DashboardSubpageShell({
  user,
  title,
  subtitle,
  activeNav,
  packageCount,
  attemptCount,
  children,
}: Props) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [studyGroupOpen, setStudyGroupOpen] = useState(true);
  const [portalGroupOpen, setPortalGroupOpen] = useState(true);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);

  const tierShort = TIER_SHORT[user.activeTier] ?? "Starter";
  const [todayLabel, setTodayLabel] = useState("");
  useEffect(() => {
    setTodayLabel(
      new Date().toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Jakarta",
      }),
    );
  }, []);

  async function logout() {
    setLogoutBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } finally {
      setLogoutBusy(false);
    }
  }

  const renderSidebar = () => (
    <div className="flex h-full flex-col px-3.5 py-4">
      {/* Brand Row */}
      <div className="flex h-10 items-center justify-between px-1.5">
        <Link href="/" className="flex items-center gap-2 rounded-lg">
          <Logo size="sm" />
        </Link>
        <Link
          href="/"
          title="Kembali ke beranda"
          className="inline-flex size-8 items-center justify-center rounded-full bg-[#F3F5F9] text-[#64748B] transition-colors hover:bg-[#E7EBF3] hover:text-[#0F172A]"
        >
          <Home aria-hidden className="size-3.5" />
        </Link>
      </div>

      {/* Navigation */}
      <nav aria-label="Navigasi Dashboard" className="mt-5 flex-1 space-y-1 overflow-y-auto">
        <Link
          href="/dashboard"
          onClick={() => setMobileOpen(false)}
          className="flex h-9 w-full items-center gap-2.5 rounded-full px-3 text-[13px] text-[#475569] transition-all hover:bg-[#F3F5F9] hover:text-[#0F172A]"
        >
          <LayoutDashboard aria-hidden className="size-4 shrink-0" />
          <span className="truncate">Beranda</span>
        </Link>

        <Link
          href="/dashboard/kursi-saya"
          onClick={() => setMobileOpen(false)}
          aria-current={activeNav === "kursi-saya" ? "page" : undefined}
          className={`flex h-9 w-full items-center gap-2.5 rounded-full px-3 text-[13px] transition-all ${
            activeNav === "kursi-saya"
              ? "bg-[#DC2626] font-medium text-white shadow-[0_4px_12px_rgba(220,38,38,0.18)]"
              : "text-[#475569] hover:bg-[#F3F5F9] hover:text-[#0F172A]"
          }`}
        >
          <Armchair aria-hidden className="size-4 shrink-0" />
          <span className="truncate">Kursi Saya</span>
        </Link>

        <Link
          href="/dashboard?tab=buku-salah"
          onClick={() => setMobileOpen(false)}
          className="flex h-9 w-full items-center gap-2.5 rounded-full px-3 text-[13px] text-[#475569] transition-all hover:bg-[#F3F5F9] hover:text-[#0F172A]"
        >
          <BookmarkCheck aria-hidden className="size-4 shrink-0" />
          <span className="truncate">Buku Salah</span>
        </Link>

        {/* Collapsible Group: Tryout & Nilai */}
        <div className="pt-1.5">
          <button
            type="button"
            onClick={() => setStudyGroupOpen((v) => !v)}
            className="flex h-9 w-full items-center justify-between gap-2 rounded-full px-3 text-left text-[13px] font-medium text-[#334155] transition-colors hover:bg-[#F3F5F9] hover:text-[#0F172A]"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <FileCheck2 aria-hidden className="size-4 shrink-0 text-[#64748B]" />
              <span className="truncate">Tryout &amp; Nilai</span>
            </span>
            <ChevronDown
              aria-hidden
              className={`size-3.5 shrink-0 text-[#94A3B8] transition-transform ${studyGroupOpen ? "rotate-0" : "-rotate-90"}`}
            />
          </button>

          {studyGroupOpen ? (
            <ul className="ml-5 mt-1 space-y-0.5 border-l border-[#ECEFF4] pl-2.5">
              <li>
                <Link
                  href="/dashboard?tab=tryout"
                  onClick={() => setMobileOpen(false)}
                  className="flex h-8 w-full items-center justify-between gap-2 rounded-full px-3 text-[12.5px] text-[#64748B] transition-all hover:bg-[#F3F5F9] hover:text-[#0F172A]"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Play aria-hidden className="size-3.5 shrink-0" />
                    <span className="truncate">Katalog Tryout</span>
                  </span>
                  {typeof packageCount === "number" ? (
                    <span className="shrink-0 rounded-full bg-[#F3F5F9] px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-[#475569]">
                      {packageCount}
                    </span>
                  ) : null}
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard?tab=riwayat"
                  onClick={() => setMobileOpen(false)}
                  className="flex h-8 w-full items-center justify-between gap-2 rounded-full px-3 text-[12.5px] text-[#64748B] transition-all hover:bg-[#F3F5F9] hover:text-[#0F172A]"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <History aria-hidden className="size-3.5 shrink-0" />
                    <span className="truncate">Riwayat &amp; Rapor</span>
                  </span>
                  {typeof attemptCount === "number" && attemptCount > 0 ? (
                    <span className="shrink-0 rounded-full bg-[#FEE2E2] px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-[#DC2626]">
                      {attemptCount}
                    </span>
                  ) : null}
                </Link>
              </li>
              <li>
                <Link
                  href="/latihan"
                  onClick={() => setMobileOpen(false)}
                  className="flex h-8 items-center gap-2 rounded-full px-3 text-[12.5px] text-[#64748B] transition-colors hover:bg-[#F3F5F9] hover:text-[#0F172A]"
                >
                  <Zap aria-hidden className="size-3.5 shrink-0" />
                  <span className="truncate">Latihan Harian</span>
                </Link>
              </li>
            </ul>
          ) : null}
        </div>

        {/* Account Items */}
        <div className="space-y-1 pt-2">
          <Link
            href="/dashboard?tab=transaksi"
            onClick={() => setMobileOpen(false)}
            className="flex h-9 w-full items-center justify-between gap-2 rounded-full px-3 text-[13px] text-[#475569] transition-all hover:bg-[#F3F5F9] hover:text-[#0F172A]"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <CreditCard aria-hidden className="size-4 shrink-0" />
              <span className="truncate">Paket</span>
            </span>
            <span className="shrink-0 rounded-full bg-[#F3F5F9] px-2 py-0.5 text-[10px] font-semibold text-[#64748B]">
              {tierShort}
            </span>
          </Link>

          <Link
            href="/dashboard?tab=profil"
            onClick={() => setMobileOpen(false)}
            className="flex h-9 w-full items-center gap-2.5 rounded-full px-3 text-[13px] text-[#475569] transition-all hover:bg-[#F3F5F9] hover:text-[#0F172A]"
          >
            <UserCog aria-hidden className="size-4 shrink-0" />
            <span className="truncate">Profil &amp; Target</span>
          </Link>
        </div>

        {/* Collapsible Portal Links */}
        <div className="pt-1.5">
          <button
            type="button"
            onClick={() => setPortalGroupOpen((v) => !v)}
            className="flex h-9 w-full items-center justify-between gap-2 rounded-full px-3 text-left text-[13px] font-medium text-[#334155] transition-colors hover:bg-[#F3F5F9] hover:text-[#0F172A]"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Compass aria-hidden className="size-4 shrink-0 text-[#64748B]" />
              <span className="truncate">Formasi CPNS</span>
            </span>
            <ChevronDown
              aria-hidden
              className={`size-3.5 shrink-0 text-[#94A3B8] transition-transform ${portalGroupOpen ? "rotate-0" : "-rotate-90"}`}
            />
          </button>
          {portalGroupOpen ? (
            <ul className="ml-5 mt-1 space-y-0.5 border-l border-[#ECEFF4] pl-2.5">
              <li>
                <Link
                  href="/cari"
                  onClick={() => setMobileOpen(false)}
                  className="flex h-8 items-center gap-2 rounded-full px-3 text-[12.5px] text-[#64748B] transition-colors hover:bg-[#F3F5F9] hover:text-[#0F172A]"
                >
                  <Search aria-hidden className="size-3.5 shrink-0" />
                  <span className="truncate">Cari Formasi</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard?tab=tersimpan"
                  onClick={() => setMobileOpen(false)}
                  className="flex h-8 w-full items-center gap-2 rounded-full px-3 text-[12.5px] text-[#64748B] transition-all hover:bg-[#F3F5F9] hover:text-[#0F172A]"
                >
                  <Bookmark aria-hidden className="size-3.5 shrink-0" />
                  <span className="truncate">Tersimpan</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard?tab=bandingkan"
                  onClick={() => setMobileOpen(false)}
                  className="flex h-8 w-full items-center gap-2 rounded-full px-3 text-[12.5px] text-[#64748B] transition-all hover:bg-[#F3F5F9] hover:text-[#0F172A]"
                >
                  <Scale aria-hidden className="size-3.5 shrink-0" />
                  <span className="truncate">Bandingkan</span>
                </Link>
              </li>
              {(user.role === "ADMIN" || user.role === "EDITOR") ? (
                <li>
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex h-8 items-center gap-2 rounded-full px-3 text-[12.5px] font-medium text-[#DC2626] transition-colors hover:bg-red-50"
                  >
                    <ShieldCheck aria-hidden className="size-3.5 shrink-0" />
                    <span className="truncate">Admin Panel</span>
                  </Link>
                </li>
              ) : null}
            </ul>
          ) : null}
        </div>
      </nav>

      {/* Bottom User Row */}
      <div className="mt-3 border-t border-[#F1F3F7] pt-3">
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#F6F7FA] px-2.5 py-2">
          <Link
            href="/dashboard?tab=profil"
            onClick={() => setMobileOpen(false)}
            className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
          >
            <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size="sm" tone="dark" className="size-8" />
            <span className="min-w-0">
              <span className="block truncate text-[12.5px] font-semibold leading-tight text-[#0F172A]">
                {user.name}
              </span>
              <span className="block truncate text-[11px] text-[#64748B]">{tierShort}</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setConfirmLogout(true)}
            title="Keluar akun"
            aria-label="Keluar akun"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-[#64748B] transition-colors hover:bg-white hover:text-[#DC2626]"
          >
            <LogOut aria-hidden className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-[#F3F5F9] text-[#0F172A]">
      {/* Fixed Left Sidebar (Desktop) */}
      <aside className="sticky top-0 hidden h-dvh w-[252px] shrink-0 border-r border-black/[0.04] bg-white lg:block">
        {renderSidebar()}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0F172A]/40 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden
          />
          <aside className="relative z-10 flex h-full w-[260px] max-w-[82vw] flex-col bg-white shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Tutup menu"
              className="absolute right-3 top-4 inline-flex size-8 items-center justify-center rounded-full bg-[#F3F5F9] text-[#475569]"
            >
              <X className="size-4" />
            </button>
            {renderSidebar()}
          </aside>
        </div>
      ) : null}

      {/* Main Content Canvas */}
      <div className="min-w-0 flex-1 px-4 py-4 sm:px-6 sm:py-5">
        <div className="mx-auto w-full max-w-[1220px] space-y-5">
          {/* Sub-Tab Header */}
          <header className="flex flex-col gap-3 px-1 pb-1 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-start gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Buka navigasi"
                className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-[#0F172A] shadow-[0_1px_5px_rgba(15,23,42,0.05)] lg:hidden"
              >
                <Menu className="size-4" />
              </button>
              <div>
                <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#94A3B8]">
                  <Link href="/dashboard" className="transition-colors hover:text-[#0F172A]">
                    Beranda
                  </Link>
                  <ChevronRight aria-hidden className="size-3" />
                  <span className="text-[#475569]">{title}</span>
                </div>
                <h1 className="mt-0.5 text-[22px] font-semibold tracking-[-0.025em] text-[#0F172A] sm:text-[24px]">
                  {title}
                </h1>
                <p className="mt-0.5 text-[13px] text-[#64748B]">{subtitle}</p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span
                suppressHydrationWarning
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[12px] font-medium text-[#475569] shadow-[0_1px_5px_rgba(15,23,42,0.03)]"
              >
                <Calendar aria-hidden className="size-3.5 text-[#94A3B8]" />
                {todayLabel}
              </span>
            </div>
          </header>

          {children}
        </div>
      </div>

      {/* Modal Konfirmasi Logout */}
      {confirmLogout && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-[2px]"
          onClick={() => !logoutBusy && setConfirmLogout(false)}
        >
          <div
            className="w-full max-w-[380px] rounded-[24px] border border-slate-200/80 bg-white p-6 shadow-[0_24px_60px_-24px_rgba(15,23,42,0.35)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-[#DC2626]">
                <LogOut aria-hidden className="size-5" />
              </span>
              <div className="min-w-0">
                <h3 id="logout-confirm-title" className="text-[16px] font-semibold text-[#0F172A]">
                  Keluar dari Akun?
                </h3>
                <p className="mt-1 text-[13px] leading-relaxed text-[#64748B]">
                  Kamu akan keluar dari sesi <strong className="font-semibold text-[#0F172A]">{user.email}</strong>. Riwayat tryout dan formasi tersimpan tetap aman.
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={logoutBusy}
                onClick={() => setConfirmLogout(false)}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-[13px] font-semibold text-[#0F172A] transition-colors hover:bg-slate-50 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={logoutBusy}
                onClick={() => void logout()}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#B91C1C] disabled:opacity-50"
              >
                <LogOut aria-hidden className="size-3.5" />
                <span>{logoutBusy ? "Keluar…" : "Ya, Keluar"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
