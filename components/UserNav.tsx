"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  BookMarked,
  ChevronDown,
  ClipboardCheck,
  CreditCard,
  FileEdit,
  History,
  LayoutDashboard,
  Loader2,
  LogOut,
  ReceiptText,
  Shield,
  SlidersHorizontal,
  Sparkles,
  User,
  UserCog,
  Users,
} from "lucide-react";
import { getAuthEpoch, invalidateShortlistAuth, subscribeAuth } from "@/lib/shortlist";
import { UserAvatar } from "./UserAvatar";

type MiniUser = {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  role: string;
  activeTier?: string;
};

function tierMeta(tier?: string) {
  switch (tier) {
    case "ALL_ACCESS":
      return { label: "All-Access CASN", tone: "text-emerald-700", isPaid: true };
    case "SKD_INTENSIF":
      return { label: "CASN Pro", tone: "text-maroon-600", isPaid: true };
    case "ECERAN":
      return { label: "CASN Basic", tone: "text-maroon-700", isPaid: true };
    default:
      return { label: "Starter Gratis", tone: "text-slate-500", isPaid: false };
  }
}

const NAV_AUTH_TTL_MS = 60_000;
let cachedNavAuth: { user: MiniUser | null; expiresAt: number; epoch: number } | null = null;

export function UserNav({ onAuthChange }: { onAuthChange?: (loggedIn: boolean) => void } = {}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<MiniUser | null>(() =>
    cachedNavAuth && cachedNavAuth.epoch === getAuthEpoch() && cachedNavAuth.expiresAt > Date.now() ? cachedNavAuth.user : null,
  );
  const [loaded, setLoaded] = useState<boolean>(() =>
    Boolean(cachedNavAuth && cachedNavAuth.epoch === getAuthEpoch() && cachedNavAuth.expiresAt > Date.now()),
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const authEpoch = useSyncExternalStore(subscribeAuth, getAuthEpoch, () => 0);
  const menuRef = useRef<HTMLDivElement>(null);
  const onAuthChangeRef = useRef(onAuthChange);
  onAuthChangeRef.current = onAuthChange;

  useEffect(() => {
    const forceRefresh =
      pathname.startsWith("/dashboard") ||
      pathname.startsWith("/checkout") ||
      pathname === "/masuk" ||
      pathname === "/daftar";

    if (!forceRefresh && cachedNavAuth && cachedNavAuth.epoch === getAuthEpoch() && cachedNavAuth.expiresAt > Date.now()) {
      setUser(cachedNavAuth.user);
      setLoaded(true);
      onAuthChangeRef.current?.(Boolean(cachedNavAuth.user));
      return;
    }

    let alive = true;
    fetch("/api/auth/me", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (alive) {
          const nextUser = d?.user ?? null;
          cachedNavAuth = { user: nextUser, expiresAt: Date.now() + NAV_AUTH_TTL_MS, epoch: getAuthEpoch() };
          setUser(nextUser);
          onAuthChangeRef.current?.(Boolean(nextUser));
          invalidateShortlistAuth(nextUser?.email ?? null);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, [pathname, authEpoch]);

  useEffect(() => {
    if (!menuOpen) {
      setConfirmLogout(false);
      return;
    }
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
      cachedNavAuth = { user: null, expiresAt: Date.now() + NAV_AUTH_TTL_MS, epoch: getAuthEpoch() };
      setUser(null);
      onAuthChangeRef.current?.(false);
      invalidateShortlistAuth(null);
      setMenuOpen(false);
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  if (!loaded) {
    return <span className="inline-block h-9 w-9 animate-pulse rounded-full bg-slate-100 sm:w-28" aria-hidden />;
  }

  if (user) {
    const isAdmin = user.role === "ADMIN";
    const isEditor = user.role === "EDITOR";
    const isStaff = isAdmin || isEditor;
    const tier = tierMeta(user.activeTier);

    const roleLabel = isAdmin ? "Administrator" : isEditor ? "Editor Konten" : tier.label;
    const roleTone = isAdmin ? "text-maroon-600" : isEditor ? "text-maroon-700" : tier.tone;

    return (
      <div ref={menuRef} className="relative inline-flex">
        {/* Trigger Pill */}
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          title={user.name}
          className={`group inline-flex h-9 items-center gap-1.5 rounded-full border pl-1 pr-2 text-[13px] font-medium tracking-[-0.01em] text-slate-900 transition-all duration-150 sm:gap-2 sm:pr-2.5 ${
            menuOpen
              ? "border-slate-300/90 bg-white shadow-[0_4px_14px_-6px_rgba(15,23,42,0.16)]"
              : "border-transparent bg-transparent hover:border-slate-200/80 hover:bg-slate-50/90"
          }`}
        >
          <UserAvatar
            name={user.name}
            avatarUrl={user.avatarUrl}
            size="sm"
            tone={isAdmin ? "crimson" : "dark"}
            className="ring-1 ring-black/[0.08]"
          />
          <span className="hidden max-w-[126px] truncate font-semibold sm:inline">{user.name}</span>
          <ChevronDown
            aria-hidden
            className={`size-3.5 shrink-0 text-slate-400 transition-transform duration-200 group-hover:text-slate-600 ${
              menuOpen ? "rotate-180 text-ink" : ""
            }`}
          />
        </button>

        {/* Animated Interactive Popover (Pure CSS Spring — Zero Extra Bundle) */}
        <div
          role="menu"
          aria-hidden={!menuOpen}
          className={`absolute -right-[52px] top-11 md:right-0 z-50 w-[min(296px,calc(100vw-2rem))] origin-top-right overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-[0_24px_56px_-20px_rgba(15,23,42,0.24)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            menuOpen
              ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
              : "pointer-events-none -translate-y-1.5 scale-[0.97] opacity-0"
          }`}
        >
              {/* 1. Identity Header */}
              <div className="border-b border-line bg-gradient-to-br from-maroon-50 via-slate-50 to-white p-4">
                <div className="flex items-center gap-3">
                  <UserAvatar
                    name={user.name}
                    avatarUrl={user.avatarUrl}
                    size="md"
                    tone={isAdmin ? "crimson" : "dark"}
                    className="size-10 ring-2 ring-white shadow-xs"
                  />
                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="truncate text-[13.5px] font-bold tracking-[-0.015em] text-ink">{user.name}</p>
                    <p className="mt-0.5 truncate text-[11.5px] text-slate-500">{user.email}</p>
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <span className={`inline-flex items-center gap-1 text-[11px] font-bold ${roleTone}`}>
                        {isAdmin && <Shield aria-hidden className="size-3" />}
                        {isEditor && <FileEdit aria-hidden className="size-3" />}
                        {!isStaff && tier.isPaid && <Sparkles aria-hidden className="size-3" />}
                        {roleLabel}
                      </span>
                      {!isStaff && !tier.isPaid && (
                        <Link
                          href="/paket"
                          onClick={() => setMenuOpen(false)}
                          className="inline-flex items-center gap-0.5 text-[11px] font-bold text-maroon-600 hover:underline"
                        >
                          Upgrade <ArrowRight aria-hidden className="size-3" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Role-Specific Workspace (Admin / Editor) */}
              {isStaff && (
                <div className="border-b border-line p-2">
                  <p className="px-2.5 pb-1.5 pt-1 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                    {isAdmin ? "Panel Administrator" : "Workspace Editor"}
                  </p>

                  <Link
                    href="/admin"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="group flex items-center justify-between rounded-xl px-2.5 py-2 text-[12.5px] font-semibold text-ink transition-colors hover:bg-maroon-50"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="inline-flex size-7 items-center justify-center rounded-lg bg-maroon-50 text-ink ring-1 ring-maroon-100 transition-colors group-hover:bg-white">
                        <SlidersHorizontal aria-hidden className="size-3.5" />
                      </span>
                      <span>{isAdmin ? "Console Operasional" : "Dashboard Editor"}</span>
                    </span>
                    <ArrowRight
                      aria-hidden
                      className="size-3.5 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
                    />
                  </Link>

                  <div className="mt-1.5 grid grid-cols-2 gap-1.5 px-1 pb-1">
                    {isAdmin ? (
                      <>
                        <Link
                          href="/admin?tab=pesanan"
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2 rounded-xl border border-line bg-slate-50 px-2.5 py-2 text-[11.5px] font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-white hover:text-ink"
                        >
                          <ReceiptText aria-hidden className="size-3.5 text-slate-400" />
                          <span>Pesanan</span>
                        </Link>
                        <Link
                          href="/admin?tab=pengguna"
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2 rounded-xl border border-line bg-slate-50 px-2.5 py-2 text-[11.5px] font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-white hover:text-ink"
                        >
                          <Users aria-hidden className="size-3.5 text-slate-400" />
                          <span>Pengguna</span>
                        </Link>
                        <Link
                          href="/admin?tab=soal"
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2 rounded-xl border border-line bg-slate-50 px-2.5 py-2 text-[11.5px] font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-white hover:text-ink"
                        >
                          <FileEdit aria-hidden className="size-3.5 text-slate-400" />
                          <span>Bank Soal</span>
                        </Link>
                        <Link
                          href="/admin?tab=pengunjung"
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2 rounded-xl border border-line bg-slate-50 px-2.5 py-2 text-[11.5px] font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-white hover:text-ink"
                        >
                          <BarChart3 aria-hidden className="size-3.5 text-slate-400" />
                          <span>Analitik</span>
                        </Link>
                      </>
                    ) : (
                      <>
                        <Link
                          href="/admin?tab=soal"
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2 rounded-xl border border-line bg-slate-50 px-2.5 py-2 text-[11.5px] font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-white hover:text-ink"
                        >
                          <FileEdit aria-hidden className="size-3.5 text-slate-400" />
                          <span>Bank Soal</span>
                        </Link>
                        <Link
                          href="/admin?tab=tinjauan"
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2 rounded-xl border border-line bg-slate-50 px-2.5 py-2 text-[11.5px] font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-white hover:text-ink"
                        >
                          <ClipboardCheck aria-hidden className="size-3.5 text-slate-400" />
                          <span>Tinjauan</span>
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* 3. Menu Peserta */}
              <div className="p-2">
                <p className="px-2.5 pb-1 pt-1 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                  Ruang Belajar
                </p>
                <div className="space-y-0.5">
                  <Link
                    href="/dashboard"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="group flex items-center justify-between rounded-xl px-2.5 py-2 text-[12.5px] font-medium text-ink transition-colors hover:bg-[#F5F7FA]"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="inline-flex size-7 items-center justify-center rounded-lg bg-[#F5F7FA] text-slate-500 transition-colors group-hover:bg-white group-hover:text-ink group-hover:shadow-2xs">
                        <LayoutDashboard aria-hidden className="size-3.5" />
                      </span>
                      <span>Dashboard Saya</span>
                    </span>
                    <ArrowRight
                      aria-hidden
                      className="size-3.5 text-slate-300 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:text-ink group-hover:opacity-100"
                    />
                  </Link>

                  <Link
                    href="/dashboard?tab=riwayat"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="group flex items-center justify-between rounded-xl px-2.5 py-2 text-[12.5px] font-medium text-ink transition-colors hover:bg-[#F5F7FA]"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="inline-flex size-7 items-center justify-center rounded-lg bg-[#F5F7FA] text-slate-500 transition-colors group-hover:bg-white group-hover:text-ink group-hover:shadow-2xs">
                        <History aria-hidden className="size-3.5" />
                      </span>
                      <span>Riwayat &amp; Rapor Tryout</span>
                    </span>
                    <ArrowRight
                      aria-hidden
                      className="size-3.5 text-slate-300 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:text-ink group-hover:opacity-100"
                    />
                  </Link>

                  <Link
                    href="/dashboard?tab=tryout&section=buku-salah"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="group flex items-center justify-between rounded-xl px-2.5 py-2 text-[12.5px] font-medium text-ink transition-colors hover:bg-[#F5F7FA]"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="inline-flex size-7 items-center justify-center rounded-lg bg-[#F5F7FA] text-slate-500 transition-colors group-hover:bg-white group-hover:text-ink group-hover:shadow-2xs">
                        <BookMarked aria-hidden className="size-3.5" />
                      </span>
                      <span>Buku Salah</span>
                    </span>
                    <ArrowRight
                      aria-hidden
                      className="size-3.5 text-slate-300 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:text-ink group-hover:opacity-100"
                    />
                  </Link>

                  <Link
                    href="/dashboard?tab=profil"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="group flex items-center justify-between rounded-xl px-2.5 py-2 text-[12.5px] font-medium text-ink transition-colors hover:bg-[#F5F7FA]"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="inline-flex size-7 items-center justify-center rounded-lg bg-[#F5F7FA] text-slate-500 transition-colors group-hover:bg-white group-hover:text-ink group-hover:shadow-2xs">
                        <UserCog aria-hidden className="size-3.5" />
                      </span>
                      <span>Profil &amp; Target Formasi</span>
                    </span>
                    <ArrowRight
                      aria-hidden
                      className="size-3.5 text-slate-300 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:text-ink group-hover:opacity-100"
                    />
                  </Link>

                  {!isStaff && (
                    <Link
                      href="/dashboard?tab=transaksi"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className="group flex items-center justify-between rounded-xl px-2.5 py-2 text-[12.5px] font-medium text-ink transition-colors hover:bg-[#F5F7FA]"
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="inline-flex size-7 items-center justify-center rounded-lg bg-[#F5F7FA] text-slate-500 transition-colors group-hover:bg-white group-hover:text-ink group-hover:shadow-2xs">
                          <CreditCard aria-hidden className="size-3.5" />
                        </span>
                        <span>Transaksi &amp; Paket</span>
                      </span>
                      <ArrowRight
                        aria-hidden
                        className="size-3.5 text-slate-300 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:text-ink group-hover:opacity-100"
                      />
                    </Link>
                  )}
                </div>
              </div>

              {/* 4. Footer Keluar dengan Konfirmasi */}
              <div className="border-t border-line p-2">
                {!confirmLogout ? (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => setConfirmLogout(true)}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12.5px] font-semibold text-slate-600 transition-colors hover:bg-maroon-50 hover:text-maroon-600"
                  >
                    <span className="inline-flex size-7 items-center justify-center rounded-lg bg-[#F5F7FA] text-slate-500">
                      <LogOut aria-hidden className="size-3.5" />
                    </span>
                    <span>Keluar dari Akun</span>
                  </button>
                ) : (
                  <div className="rounded-xl border border-maroon-200/80 bg-maroon-50/60 p-2.5">
                    <p className="text-[12px] font-semibold text-ink">Yakin ingin keluar dari akun?</p>
                    <div className="mt-2 flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={loggingOut}
                        onClick={() => setConfirmLogout(false)}
                        className="inline-flex h-8 flex-1 items-center justify-center rounded-lg border border-slate-200 bg-white text-[12px] font-semibold text-ink transition-colors hover:bg-slate-50 disabled:opacity-50"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        disabled={loggingOut}
                        onClick={() => void handleLogout()}
                        className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-maroon-600 text-[12px] font-semibold text-white transition-colors hover:bg-maroon-700 disabled:opacity-50"
                      >
                        {loggingOut && <Loader2 aria-hidden className="size-3 animate-spin" />}
                        <span>{loggingOut ? "Keluar…" : "Ya, Keluar"}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
      </div>
    );
  }

  return (
    <Link
      href="/masuk"
      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-maroon-600 px-3.5 text-[12.5px] font-semibold text-white shadow-[0_2px_8px_-4px_rgba(15,23,42,0.45)] transition-all duration-150 hover:bg-maroon-700 sm:px-4"
    >
      <User aria-hidden className="size-3.5" />
      <span>Masuk</span>
    </Link>
  );
}
