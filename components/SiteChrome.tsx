"use client";

import { usePathname } from "next/navigation";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { CompareDock } from "./CompareDock";
import { CpnsChatWidget } from "./CpnsChatWidget";

/**
 * Membungkus chrome publik (Header, Footer, CompareDock).
 * Halaman `/dashboard` memakai App Shell tersendiri (full-height sidebar + topbar)
 * sehingga terlepas dari template marketing publik.
 */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isStandaloneWorkspace =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/admin") ||
    pathname === "/masuk" ||
    pathname === "/daftar" ||
    pathname === "/lupa-password" ||
    pathname === "/maintenance" ||
    pathname.startsWith("/error/") ||
    pathname.startsWith("/checkout/") ||
    pathname.startsWith("/tryout/");

  const hideChatWidget =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/tryout/") ||
    pathname.startsWith("/checkout/") ||
    pathname === "/masuk" ||
    pathname === "/daftar" ||
    pathname === "/lupa-password" ||
    pathname === "/maintenance" ||
    pathname.startsWith("/error/");

  if (isStandaloneWorkspace) {
    return (
      <>
        <main id="konten" className="min-h-dvh flex-1">
          {children}
        </main>
        {!hideChatWidget && <CpnsChatWidget />}
      </>
    );
  }

  return (
    <>
      <Header />
      <main id="konten" className="flex-1">
        {children}
      </main>
      <Footer />
      <CompareDock />
      <CpnsChatWidget />
    </>
  );
}
