"use client";

import { useCallback, useEffect, useState } from "react";
import type { PerubahanFormasi } from "./radar";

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

// Bertambah setiap kali peserta baru masuk, supaya cache akun lain (mis. di header) tahu harus bertanya ulang
let authEpoch = 0;
export const getAuthEpoch = () => authEpoch;
export function subscribeAuth(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

/** Panggil saat login/logout agar cache shortlist segera sinkron. */
export function invalidateShortlistAuth(nextEmail?: string | null) {
  if (nextEmail === undefined) authEpoch++;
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

/* ------------------------------ Sinkron ke akun ------------------------------ */

/**
 * localStorage adalah salinan cepat, server adalah sumber utamanya. Perubahan masuk antrean dulu, jadi tidak hilang
 * saat koneksi putus. Simpanan lama di browser otomatis diantrekan sekali, lalu ikut pindah ke akun.
 */
type Antrean = { tambah: string[]; hapus: string[] };
const ANTREAN_PREFIX = "formasi:saved-antrean:v1";
const RADAR_EVENT = "formasi:radar-change";
let radarCache: { email: string; items: PerubahanFormasi[] } | null = null;
let sinkronPromise: Promise<void> | null = null;
let sinkronUntuk: string | null = null;

function bacaAntrean(email: string): Antrean {
  try {
    const raw = window.localStorage.getItem(keyFor(ANTREAN_PREFIX, email));
    if (raw) return JSON.parse(raw) as Antrean;
  } catch {
    /* antrean rusak dianggap belum ada */
  }
  return { tambah: readList(keyFor(SAVED_PREFIX, email)), hapus: [] };
}

function tulisAntrean(email: string, a: Antrean) {
  try {
    window.localStorage.setItem(keyFor(ANTREAN_PREFIX, email), JSON.stringify(a));
  } catch {
    /* abaikan kuota localStorage */
  }
}

async function kirim(email: string, dibaca: boolean): Promise<void> {
  const antre = bacaAntrean(email);
  const adaUbah = antre.tambah.length > 0 || antre.hapus.length > 0 || dibaca;
  const res = await fetch("/api/tersimpan", {
    cache: "no-store",
    // Tab lama bisa masih memegang akun A padahal sesi sudah pindah ke akun B; server menolak bila tidak cocok
    headers: { "Content-Type": "application/json", "X-Akun": email },
    ...(adaUbah
      ? { method: "POST", body: JSON.stringify({ tambah: antre.tambah.slice(0, 200), hapus: antre.hapus.slice(0, 200), dibaca }) }
      : {}),
  });
  if (!res.ok) return;
  const data = (await res.json()) as { ids: string[]; radar: PerubahanFormasi[]; localOnly?: boolean };
  if (data.localOnly) return;
  // Buang yang sudah terkirim, pertahankan klik yang terjadi selagi menunggu jawaban
  const kini = bacaAntrean(email);
  const sisa = { tambah: kini.tambah.filter((id) => !antre.tambah.includes(id)), hapus: kini.hapus.filter((id) => !antre.hapus.includes(id)) };
  tulisAntrean(email, sisa);
  const hapus = new Set(sisa.hapus);
  radarCache = { email, items: data.radar };
  writeList(keyFor(SAVED_PREFIX, email), [...new Set([...sisa.tambah, ...data.ids])].filter((id) => !hapus.has(id)));
  window.dispatchEvent(new Event(RADAR_EVENT));
}

function sinkron(email: string, opsi: { paksa?: boolean; dibaca?: boolean } = {}): Promise<void> {
  if (!opsi.paksa && sinkronUntuk === email) return sinkronPromise ?? Promise.resolve();
  sinkronUntuk = email;
  // Berurutan, agar jawaban lama tidak menimpa perubahan yang lebih baru
  sinkronPromise = (sinkronPromise ?? Promise.resolve()).then(() => kirim(email, Boolean(opsi.dibaca))).catch(() => {});
  return sinkronPromise;
}

/** Tulis daftar baru ke browser, antrekan selisihnya, lalu kirim. */
function simpan(email: string, next: string[]) {
  const k = keyFor(SAVED_PREFIX, email);
  const antre = bacaAntrean(email);
  const cur = readList(k);
  const tambah = next.filter((id) => !cur.includes(id));
  const hapus = cur.filter((id) => !next.includes(id));
  tulisAntrean(email, {
    tambah: [...tambah, ...antre.tambah.filter((id) => !hapus.includes(id))],
    hapus: [...hapus, ...antre.hapus.filter((id) => !tambah.includes(id))],
  });
  writeList(k, next);
  void sinkron(email, { paksa: true });
}

/* ------------------------ Aksi yang menunggu masuk ------------------------ */

const TUNDA_KEY = "formasi:aksi-tertunda:v1";
const TUNDA_MS = 30 * 60_000;
type AksiTertunda = { aksi: "simpan" | "banding"; id: string; sejak: number };

/** Ingat tombol yang ditekan sebelum masuk. Hanya berlaku di tab ini selama 30 menit. */
export function tundaAksi(aksi: AksiTertunda["aksi"], id: string) {
  try {
    window.sessionStorage.setItem(TUNDA_KEY, JSON.stringify({ aksi, id, sejak: Date.now() } satisfies AksiTertunda));
  } catch {
    /* abaikan bila sessionStorage tidak tersedia */
  }
}

/** Jalankan aksi yang tertunda satu kali. Hanya menambah, tidak pernah menghapus yang sudah tersimpan. */
function lanjutkanAksi(email: string) {
  let t: AksiTertunda | null = null;
  try {
    const raw = window.sessionStorage.getItem(TUNDA_KEY);
    if (!raw) return;
    window.sessionStorage.removeItem(TUNDA_KEY);
    t = JSON.parse(raw) as AksiTertunda;
  } catch {
    return;
  }
  if (typeof t?.id !== "string" || !(Date.now() - t.sejak < TUNDA_MS)) return;
  if (t.aksi === "simpan") {
    const cur = readList(keyFor(SAVED_PREFIX, email));
    if (!cur.includes(t.id)) simpan(email, [t.id, ...cur]);
  } else if (t.aksi === "banding") {
    const k = keyFor(COMPARE_PREFIX, email);
    const cur = readList(k);
    if (!cur.includes(t.id) && cur.length < MAX_COMPARE) writeList(k, [...cur, t.id]);
  }
}

/** Perubahan pada formasi tersimpan sejak terakhir ditandai dibaca. */
export function useRadar(email: string) {
  const key = email.toLowerCase();
  const [items, setItems] = useState<PerubahanFormasi[]>([]);
  useEffect(() => {
    const baca = () => setItems(radarCache?.email === key ? radarCache.items : []);
    baca();
    window.addEventListener(RADAR_EVENT, baca);
    void sinkron(key);
    return () => window.removeEventListener(RADAR_EVENT, baca);
  }, [key]);
  return { items, tandaiDibaca: () => sinkron(key, { paksa: true, dibaca: true }) };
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
      lanjutkanAksi(email);
      setSaved(readList(keyFor(SAVED_PREFIX, email)));
      setCompare(readList(keyFor(COMPARE_PREFIX, email)));
      setReady(true);
      void sinkron(email);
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
    }
    const resolve = () => {
      void resolveCurrentUserEmail().then((email) => {
        if (!active) return;
        setUserEmail(email);
        setAuthReady(true);
        sync(email);
      });
    };
    if (!normalizedOverride) resolve();

    const onChange = () => {
      // Baru masuk tanpa pindah halaman: akun belum diketahui, tanyakan ulang ke server
      if (!normalizedOverride && cachedEmail === undefined) return resolve();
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
      simpan(email, next);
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
      simpan(email, [...new Set([...ids, ...cur])]);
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
      simpan(
        email,
        cur.filter((x) => !drop.has(x)),
      );
    },
    [normalizedOverride, userEmail],
  );

  const clearSaved = useCallback(() => {
    const email = normalizedOverride ?? cachedEmail ?? userEmail;
    if (!email) return;
    simpan(email, []);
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
