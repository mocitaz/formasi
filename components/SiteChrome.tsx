"use client";

import { Suspense } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { CompareDock } from "./CompareDock";
import { RouteProgressBar } from "./RouteProgressBar";
import { SmoothScroll } from "./SmoothScroll";

const CpnsChatWidget = dynamic(
  () => import("./CpnsChatWidget").then((m) => m.CpnsChatWidget),
  { ssr: false }
);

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
        <Suspense fallback={null}>
          <RouteProgressBar />
        </Suspense>
        <main id="konten" className="min-h-dvh flex-1">
          {children}
        </main>
        {!hideChatWidget && (
          <div className="print:hidden">
            <CpnsChatWidget />
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <SmoothScroll />
      <Suspense fallback={null}>
        <RouteProgressBar />
      </Suspense>
      <Header />
      <main id="konten" className="flex-1">
        {children}
      </main>
      <Footer />
      <CompareDock />
      <div className="print:hidden">
        <CpnsChatWidget />
      </div>
    </>
  );
}
