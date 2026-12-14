"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

type IndicatorStyle = {
  x: number;
  width: number;
  height: number;
  top: number;
  ready: boolean;
};

/**
 * Mengukur posisi tab/item aktif di dalam kontainer relative
 * agar pill indikator dapat meluncur mulus (spring GPU transform) tanpa library berat.
 */
export function useSlidingIndicator(activeKey: string | null) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Map<string, HTMLElement>>(new Map());
  const [style, setStyle] = useState<IndicatorStyle>({
    x: 0,
    width: 0,
    height: 0,
    top: 0,
    ready: false,
  });

  const measure = useCallback(() => {
    const container = containerRef.current;
    if (!container || !activeKey) {
      setStyle((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }
    const el = itemRefs.current.get(activeKey);
    if (!el) {
      setStyle((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }
    setStyle({
      x: el.offsetLeft,
      top: el.offsetTop,
      width: el.offsetWidth,
      height: el.offsetHeight,
      ready: true,
    });
  }, [activeKey]);

  const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

  useIsoLayoutEffect(() => {
    measure();
  }, [measure]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(container);
    return () => ro.disconnect();
  }, [measure]);

  const registerItem = useCallback(
    (key: string) => (el: HTMLElement | null) => {
      if (el) itemRefs.current.set(key, el);
      else itemRefs.current.delete(key);
    },
    []
  );

  return { containerRef, registerItem, style };
}
