import Link from "next/link";
import type { TabId, DashboardPackageItem } from "@/components/dashboard/types";
import type { AttemptRecord } from "@/lib/tryout/runtime";
import type { TIER_META } from "@/components/dashboard/format";
import type { SessionUser } from "@/lib/auth/session";
import { Logo } from "@/components/Logo";
import {
  Home,
  LayoutDashboard,
  BookmarkCheck,
  Play,
  History,
  Bookmark,
  Scale,
  CreditCard,
  UserCog,
  ShieldCheck,
  LogOut,
} from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";

type Props = {
  switchTab: (tab: TabId) => void;
  activeTab: TabId;
  packages: DashboardPackageItem[];
  userAttempts: AttemptRecord[];
  savedCount: number;
  compareCount: number;
  tierMeta: (typeof TIER_META)[SessionUser["activeTier"]];
  user: SessionUser;
  setConfirmLogout: (open: boolean) => void;
};

export function DashboardSidebar({
  switchTab, activeTab, packages, userAttempts, savedCount,
  compareCount, tierMeta, user, setConfirmLogout,
}: Props) {
  return (
    <div className="flex h-full flex-col bg-white px-4 py-5">
      {/* Top Brand + Back Home */}
      <div className="flex h-10 items-center justify-between px-1">
        <Link href="/" className="flex items-center gap-2 rounded-lg">
          <Logo size="sm" />
        </Link>
        <Link
          href="/"
          title="Kembali ke beranda publik"
          className="inline-flex size-8 items-center justify-center rounded-xl bg-[#F4F5F7] text-[#64748B] transition-colors hover:bg-[#EAECEF] hover:text-[#0F172A]"
        >
          <Home aria-hidden className="size-3.5" />
        </Link>
      </div>

      {/* Clean Flat Sectioned Navigation */}
      <nav aria-label="Navigasi Dashboard" className="mt-6 flex-1 space-y-5 overflow-y-auto pr-0.5">
        {/* Utama */}
        <div className="space-y-1">
          <p className="px-3 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#94A3B8]">
            Utama
          </p>
          <button
            type="button"
            onClick={() => switchTab("ringkasan")}
            className={`flex h-9.5 w-full items-center gap-2.5 rounded-xl px-3 text-left text-[13px] transition-all ${
              activeTab === "ringkasan"
                ? "bg-[#0F172A] font-medium text-white shadow-[0_6px_16px_-10px_rgba(15,23,42,0.5)]"
                : "font-medium text-[#475569] hover:bg-[#F4F5F7] hover:text-[#0F172A]"
            }`}
          >
            <LayoutDashboard aria-hidden className="size-4 shrink-0" />
            <span className="truncate">Beranda</span>
          </button>
          <button
            type="button"
            onClick={() => switchTab("buku-salah")}
            className={`flex h-9.5 w-full items-center gap-2.5 rounded-xl px-3 text-left text-[13px] transition-all ${
              activeTab === "buku-salah"
                ? "bg-[#0F172A] font-medium text-white shadow-[0_6px_16px_-10px_rgba(15,23,42,0.5)]"
                : "font-medium text-[#475569] hover:bg-[#F4F5F7] hover:text-[#0F172A]"
            }`}
          >
            <BookmarkCheck aria-hidden className="size-4 shrink-0" />
            <span className="truncate">Buku Salah</span>
          </button>
        </div>

        {/* Tryout & Nilai */}
        <div className="space-y-1">
          <p className="px-3 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#94A3B8]">
            Tryout &amp; Nilai
          </p>
          <button
            type="button"
            onClick={() => switchTab("tryout")}
            className={`flex h-9.5 w-full items-center justify-between gap-2 rounded-xl px-3 text-left text-[13px] transition-all ${
              activeTab === "tryout"
                ? "bg-[#0F172A] font-medium text-white shadow-[0_6px_16px_-10px_rgba(15,23,42,0.5)]"
                : "font-medium text-[#475569] hover:bg-[#F4F5F7] hover:text-[#0F172A]"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Play aria-hidden className="size-4 shrink-0" />
              <span className="truncate">Katalog Tryout</span>
            </span>
            <span
              className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10.5px] font-medium tabular-nums ${
                activeTab === "tryout" ? "bg-white/15 text-white" : "bg-[#F4F5F7] text-[#64748B]"
              }`}
            >
              {packages.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => switchTab("riwayat")}
            className={`flex h-9.5 w-full items-center justify-between gap-2 rounded-xl px-3 text-left text-[13px] transition-all ${
              activeTab === "riwayat"
                ? "bg-[#0F172A] font-medium text-white shadow-[0_6px_16px_-10px_rgba(15,23,42,0.5)]"
                : "font-medium text-[#475569] hover:bg-[#F4F5F7] hover:text-[#0F172A]"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <History aria-hidden className="size-4 shrink-0" />
              <span className="truncate">Riwayat &amp; Rapor</span>
            </span>
            {userAttempts.length > 0 ? (
              <span
                className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10.5px] font-medium tabular-nums ${
                  activeTab === "riwayat" ? "bg-white/15 text-white" : "bg-[#F4F5F7] text-[#64748B]"
                }`}
              >
                {userAttempts.length}
              </span>
            ) : null}
          </button>
        </div>

        {/* Formasi */}
        <div className="space-y-1">
          <p className="px-3 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#94A3B8]">
            Formasi
          </p>
          <button
            type="button"
            onClick={() => switchTab("tersimpan")}
            className={`flex h-9.5 w-full items-center justify-between gap-2 rounded-xl px-3 text-left text-[13px] transition-all ${
              activeTab === "tersimpan"
                ? "bg-[#0F172A] font-medium text-white shadow-[0_6px_16px_-10px_rgba(15,23,42,0.5)]"
                : "font-medium text-[#475569] hover:bg-[#F4F5F7] hover:text-[#0F172A]"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Bookmark aria-hidden className="size-4 shrink-0" />
              <span className="truncate">Tersimpan</span>
            </span>
            {savedCount > 0 ? (
              <span
                className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10.5px] font-medium tabular-nums ${
                  activeTab === "tersimpan" ? "bg-white/15 text-white" : "bg-[#F4F5F7] text-[#64748B]"
                }`}
              >
                {savedCount}
              </span>
            ) : null}
          </button>
          <button
            type="button"
            onClick={() => switchTab("bandingkan")}
            className={`flex h-9.5 w-full items-center justify-between gap-2 rounded-xl px-3 text-left text-[13px] transition-all ${
              activeTab === "bandingkan"
                ? "bg-[#0F172A] font-medium text-white shadow-[0_6px_16px_-10px_rgba(15,23,42,0.5)]"
                : "font-medium text-[#475569] hover:bg-[#F4F5F7] hover:text-[#0F172A]"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Scale aria-hidden className="size-4 shrink-0" />
              <span className="truncate">Bandingkan</span>
            </span>
            {compareCount > 0 ? (
              <span
                className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10.5px] font-medium tabular-nums ${
                  activeTab === "bandingkan" ? "bg-white/15 text-white" : "bg-[#F4F5F7] text-[#64748B]"
                }`}
              >
                {compareCount}
              </span>
            ) : null}
          </button>
        </div>

        {/* Akun */}
        <div className="space-y-1">
          <p className="px-3 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#94A3B8]">
            Akun
          </p>
          <button
            type="button"
            onClick={() => switchTab("transaksi")}
            className={`flex h-9.5 w-full items-center justify-between gap-2 rounded-xl px-3 text-left text-[13px] transition-all ${
              activeTab === "transaksi"
                ? "bg-[#0F172A] font-medium text-white shadow-[0_6px_16px_-10px_rgba(15,23,42,0.5)]"
                : "font-medium text-[#475569] hover:bg-[#F4F5F7] hover:text-[#0F172A]"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <CreditCard aria-hidden className="size-4 shrink-0" />
              <span className="truncate">Paket</span>
            </span>
            <span
              className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-medium ${
                activeTab === "transaksi" ? "bg-white/15 text-white" : "bg-[#F4F5F7] text-[#64748B]"
              }`}
            >
              {tierMeta.short}
            </span>
          </button>
          <button
            type="button"
            onClick={() => switchTab("profil")}
            className={`flex h-9.5 w-full items-center gap-2.5 rounded-xl px-3 text-left text-[13px] transition-all ${
              activeTab === "profil"
                ? "bg-[#0F172A] font-medium text-white shadow-[0_6px_16px_-10px_rgba(15,23,42,0.5)]"
                : "font-medium text-[#475569] hover:bg-[#F4F5F7] hover:text-[#0F172A]"
            }`}
          >
            <UserCog aria-hidden className="size-4 shrink-0" />
            <span className="truncate">Profil &amp; Target</span>
          </button>
          {(user.role === "ADMIN" || user.role === "EDITOR") ? (
            <Link
              href="/admin"
              className="flex h-9.5 items-center gap-2.5 rounded-xl px-3 text-[13px] font-medium text-[#475569] transition-colors hover:bg-[#F4F5F7] hover:text-[#0F172A]"
            >
              <ShieldCheck aria-hidden className="size-4 shrink-0" />
              <span className="truncate">Admin Panel</span>
            </Link>
          ) : null}
        </div>
      </nav>

      {/* Bottom Profile & Logout Trigger */}
      <div className="mt-4 border-t border-black/[0.06] pt-3.5">
        <button
          type="button"
          onClick={() => setConfirmLogout(true)}
          title="Klik untuk keluar dari akun"
          className="group flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition-colors hover:bg-[#F4F5F7]"
        >
          <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] font-semibold text-[#0F172A]">{user.name}</p>
            <p className="truncate text-[11px] text-[#64748B]">{user.email}</p>
          </div>
          <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-[#94A3B8] transition-colors group-hover:bg-white group-hover:text-[#DC2626]">
            <LogOut aria-hidden className="size-3.5" />
          </span>
        </button>
      </div>
    </div>
  );
}
