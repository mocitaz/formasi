"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";

/**
 * Smooth inertia / momentum scrolling (Lenis) untuk halaman publik desktop.
 * - Otomatis nonaktif pada prefers-reduced-motion, perangkat touch-only, /admin, dan ruang ujian /tryout/*.
 * - Otomatis mengalah pada kontainer scroll internal (chat Zoey, modal, dropdown, tabel scroll).
 */
export function SmoothScroll() {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);

  const disabled =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/tryout/");

  useEffect(() => {
    if (disabled) return;
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;

    const lenis = new Lenis({
      lerp: 0.11,
      smoothWheel: true,
      wheelMultiplier: 1,
      autoRaf: true,
      prevent: (node) => {
        let el: HTMLElement | null = node as HTMLElement | null;
        while (el && el !== document.body) {
          if (el.hasAttribute("data-lenis-prevent")) return true;
          const style = window.getComputedStyle(el);
          const oy = style.overflowY;
          if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight + 2) {
            return true;
          }
          el = el.parentElement;
        }
        return false;
      },
    });

    lenisRef.current = lenis;

    return () => {
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [disabled]);

  return null;
}
