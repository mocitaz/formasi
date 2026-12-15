"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const SESSION_SOURCE_KEY = "pcpns_landing_search";

export function PageViewTracker() {
  const pathname = usePathname();
  const lastSentRef = useRef<{ path: string; ts: number } | null>(null);

  useEffect(() => {
    if (!pathname) return;
    if (pathname.startsWith("/admin") || pathname.startsWith("/api")) return;

    const now = Date.now();
    const prev = lastSentRef.current;
    if (prev && prev.path === pathname && now - prev.ts < 8000) {
      return;
    }
    lastSentRef.current = { path: pathname, ts: now };

    let search = "";
    try {
      const currentSearch = window.location.search || "";
      if (/(utm_source|fbclid|gclid|ttclid|igshid|ref=|src=)/i.test(currentSearch)) {
        search = currentSearch;
        window.sessionStorage.setItem(SESSION_SOURCE_KEY, currentSearch);
      } else {
        search = window.sessionStorage.getItem(SESSION_SOURCE_KEY) || "";
      }
    } catch {
      /* abaikan bila sessionStorage diblokir */
    }

    const payload = JSON.stringify({
      path: pathname,
      referrer: typeof document !== "undefined" ? document.referrer || "" : "",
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
