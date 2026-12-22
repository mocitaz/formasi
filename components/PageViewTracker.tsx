"use client";

import { ensureVisitorCookie } from "@/lib/analytics/browser";
import { trackPath } from "@/lib/nav-back";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

export function PageViewTracker() {
  const pathname = usePathname();
  const lastSentRef = useRef<{ path: string; ts: number } | null>(null);
  const hasTrackedRef = useRef(false);

  useEffect(() => {
    if (!pathname) return;
    trackPath(pathname);
    if (pathname.startsWith("/admin") || pathname.startsWith("/api")) return;

    ensureVisitorCookie();
    const now = Date.now();
    const prev = lastSentRef.current;
    if (prev && prev.path === pathname && now - prev.ts < 8000) {
      return;
    }
    lastSentRef.current = { path: pathname, ts: now };

    const isInitialHit = !hasTrackedRef.current;
    hasTrackedRef.current = true;

    let search = "";
    let hasExplicitCampaign = false;
    try {
      const currentSearch = window.location.search || "";
      if (/(utm_source|fbclid|gclid|gbraid|wbraid|ttclid|igshid|ref=|src=)/i.test(currentSearch)) {
        search = currentSearch;
        hasExplicitCampaign = true;
      }
    } catch {
      /* abaikan bila location tidak tersedia */
    }

    // Pada navigasi internal SPA (bukan hit pertama dan tidak membawa UTM baru),
    // tandai referrer sebagai origin sendiri agar diklasifikasikan "Internal" — bukan menduplikasi sumber awal.
    const referrer =
      isInitialHit || hasExplicitCampaign
        ? typeof document !== "undefined"
          ? document.referrer || ""
          : ""
        : typeof window !== "undefined"
          ? window.location.origin
          : "";

    const payload = JSON.stringify({
      path: pathname,
      referrer,
      search,
      viewportWidth: typeof window !== "undefined" ? window.innerWidth : undefined,
      maxTouchPoints: typeof navigator !== "undefined" ? navigator.maxTouchPoints : undefined,
    });

    try {
      if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
        const blob = new Blob([payload], { type: "application/json" });
        navigator.sendBeacon("/api/analytics/track", blob);
      } else {
        void fetch("/api/analytics/track", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: payload,
          keepalive: true,
        }).catch(() => {});
      }
    } catch {
      // Abaikan error pelacakan agar tidak mengganggu pengalaman pengguna
    }
  }, [pathname]);

  return null;
}
