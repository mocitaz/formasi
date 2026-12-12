"use client";

import { useCallback, useEffect, useState } from "react";

const SAVED_PREFIX = "formasi:saved:v1";
const COMPARE_PREFIX = "formasi:compare:v1";
const EVENT = "formasi:shortlist-change";
export const MAX_COMPARE = 4;

// Shared auth cache agar 50+ kartu formasi hanya memicu 1 kali request /api/auth/me
let cachedEmail: string | null | undefined = undefined;
let authPromise: Promise<string | null> | null = null;

async function resolveCurrentUserEmail(): Promise<string | null> {
  if (cachedEmail !== undefined) return cachedEmail;
  if (!authPromise) {
    authPromise = fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const email = typeof data?.user?.email === "string" ? data.user.email.toLowerCase() : null;
        cachedEmail = email;
        return email;
      })
      .catch(() => {
        cachedEmail = null;
        return null;
      })
      .finally(() => {
        authPromise = null;
      });
  }
  return authPromise;
}

/** Panggil saat login/logout agar cache shortlist segera sinkron. */
export function invalidateShortlistAuth(nextEmail?: string | null) {
  cachedEmail = nextEmail === undefined ? undefined : nextEmail ? nextEmail.toLowerCase() : null;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(EVENT));
  }
}

function keyFor(prefix: string, email: string) {
  return `${prefix}:${email}`;
}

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

export function useShortlist(overrideEmail?: string | null) {
  const normalizedOverride = overrideEmail ? overrideEmail.toLowerCase() : undefined;
  const [userEmail, setUserEmail] = useState<string | null>(normalizedOverride ?? cachedEmail ?? null);
  const [authReady, setAuthReady] = useState<boolean>(normalizedOverride !== undefined || cachedEmail !== undefined);
  const [saved, setSaved] = useState<string[]>([]);
  const [compare, setCompare] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  const sync = useCallback(
    (email: string | null) => {
      if (!email) {
        setSaved([]);
        setCompare([]);
        setReady(true);
        return;
      }
      setSaved(readList(keyFor(SAVED_PREFIX, email)));
      setCompare(readList(keyFor(COMPARE_PREFIX, email)));
      setReady(true);
    },
    [],
  );

  useEffect(() => {
    let active = true;
    if (normalizedOverride) {
      cachedEmail = normalizedOverride;
      setUserEmail(normalizedOverride);
      setAuthReady(true);
      sync(normalizedOverride);
    } else {
      resolveCurrentUserEmail().then((email) => {
        if (!active) return;
        setUserEmail(email);
        setAuthReady(true);
        sync(email);
      });
    }

    const onChange = () => {
      const email = normalizedOverride ?? cachedEmail ?? null;
      setUserEmail(email);
      sync(email);
    };

    window.addEventListener(EVENT, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      active = false;
      window.removeEventListener(EVENT, onChange);
      window.removeEventListener("storage", onChange);
    };
  }, [normalizedOverride, sync]);

  const toggleSaved = useCallback(
    (id: string): "added" | "removed" | "auth_required" => {
      const email = normalizedOverride ?? cachedEmail ?? userEmail;
      if (!email) return "auth_required";
      const k = keyFor(SAVED_PREFIX, email);
      const cur = readList(k);
      const exists = cur.includes(id);
      const next = exists ? cur.filter((x) => x !== id) : [id, ...cur];
      writeList(k, next);
      return exists ? "removed" : "added";
    },
    [normalizedOverride, userEmail],
  );

  const addManySaved = useCallback(
    (ids: string[]) => {
      const email = normalizedOverride ?? cachedEmail ?? userEmail;
      if (!email) return;
      const k = keyFor(SAVED_PREFIX, email);
      const cur = readList(k);
      writeList(k, [...new Set([...ids, ...cur])]);
    },
    [normalizedOverride, userEmail],
  );

  const removeManySaved = useCallback(
    (ids: string[]) => {
      const email = normalizedOverride ?? cachedEmail ?? userEmail;
      if (!email) return;
      const drop = new Set(ids);
      const k = keyFor(SAVED_PREFIX, email);
      const cur = readList(k);
      writeList(
        k,
        cur.filter((x) => !drop.has(x)),
      );
    },
    [normalizedOverride, userEmail],
  );

  const clearSaved = useCallback(() => {
    const email = normalizedOverride ?? cachedEmail ?? userEmail;
    if (!email) return;
    writeList(keyFor(SAVED_PREFIX, email), []);
  }, [normalizedOverride, userEmail]);

  const toggleCompare = useCallback(
    (id: string): "added" | "removed" | "full" | "auth_required" => {
      const email = normalizedOverride ?? cachedEmail ?? userEmail;
      if (!email) return "auth_required";
      const k = keyFor(COMPARE_PREFIX, email);
      const cur = readList(k);
      if (cur.includes(id)) {
        writeList(
          k,
          cur.filter((x) => x !== id),
        );
        return "removed";
      }
      if (cur.length >= MAX_COMPARE) return "full";
      writeList(k, [...cur, id]);
      return "added";
    },
    [normalizedOverride, userEmail],
  );

  const clearCompare = useCallback(() => {
    const email = normalizedOverride ?? cachedEmail ?? userEmail;
    if (!email) return;
    writeList(keyFor(COMPARE_PREFIX, email), []);
  }, [normalizedOverride, userEmail]);

  return {
    ready: ready && authReady,
    isLoggedIn: Boolean(userEmail),
    userEmail,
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
