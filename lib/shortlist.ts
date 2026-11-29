"use client";

import { useCallback, useEffect, useState } from "react";

const SAVED_KEY = "formasi:saved:v1";
const COMPARE_KEY = "formasi:compare:v1";
const EVENT = "formasi:shortlist-change";
export const MAX_COMPARE = 4;

function readList(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function writeList(key: string, list: string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(list));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    /* abaikan kuota localStorage */
  }
}

export function useShortlist() {
  const [saved, setSaved] = useState<string[]>([]);
  const [compare, setCompare] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  const sync = useCallback(() => {
    setSaved(readList(SAVED_KEY));
    setCompare(readList(COMPARE_KEY));
    setReady(true);
  }, []);

  useEffect(() => {
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [sync]);

  const toggleSaved = useCallback((id: string) => {
    const cur = readList(SAVED_KEY);
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [id, ...cur];
    writeList(SAVED_KEY, next);
  }, []);

  const addManySaved = useCallback((ids: string[]) => {
    const cur = readList(SAVED_KEY);
    const next = [...new Set([...ids, ...cur])];
    writeList(SAVED_KEY, next);
  }, []);

  const removeManySaved = useCallback((ids: string[]) => {
    const drop = new Set(ids);
    const cur = readList(SAVED_KEY);
    writeList(
      SAVED_KEY,
      cur.filter((x) => !drop.has(x)),
    );
  }, []);

  const clearSaved = useCallback(() => writeList(SAVED_KEY, []), []);

  const toggleCompare = useCallback((id: string): "added" | "removed" | "full" => {
    const cur = readList(COMPARE_KEY);
    if (cur.includes(id)) {
      writeList(COMPARE_KEY, cur.filter((x) => x !== id));
      return "removed";
    }
    if (cur.length >= MAX_COMPARE) return "full";
    writeList(COMPARE_KEY, [...cur, id]);
    return "added";
  }, []);

  const clearCompare = useCallback(() => writeList(COMPARE_KEY, []), []);

  return {
    ready,
    saved,
    compare,
    isSaved: (id: string) => saved.includes(id),
    isCompared: (id: string) => compare.includes(id),
    toggleSaved,
    addManySaved,
    removeManySaved,
    clearSaved,
    toggleCompare,
    clearCompare,
  };
}
