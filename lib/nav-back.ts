"use client";

const SEARCH_KEY = "pcpns_last_search_url";
const AUTH_PATHS = new Set(["/masuk", "/daftar", "/lupa-password"]);

let current: string | null = null;
let previous: string | null = null;

/** Catat perpindahan halaman. document.referrer tidak berubah saat pindah lewat router, jadi tidak bisa diandalkan. */
export function trackPath(path: string) {
  if (path === current) return;
  previous = current;
  current = path;
}

/** Simpan alamat pencarian terakhir, lengkap dengan filternya. */
export function rememberSearchUrl(url: string) {
  try {
    window.sessionStorage.setItem(SEARCH_KEY, url);
  } catch {
    /* abaikan bila sessionStorage tidak tersedia */
  }
}

function lastSearchUrl(): string {
  try {
    const url = window.sessionStorage.getItem(SEARCH_KEY);
    if (url && /^\/cari(\?|$)/.test(url)) return url;
  } catch {
    /* abaikan bila sessionStorage tidak tersedia */
  }
  return "/cari";
}

function cameFromSite(): boolean {
  if (previous) return !AUTH_PATHS.has(previous);
  try {
    const ref = document.referrer ? new URL(document.referrer) : null;
    return ref?.origin === window.location.origin && !AUTH_PATHS.has(ref.pathname) && window.history.length > 1;
  } catch {
    return false;
  }
}

/** Kembali ke halaman sebelumnya di situs ini; bila tidak ada, ke pencarian terakhir. */
export function goBack(router: { back: () => void; push: (href: string) => void }) {
  if (cameFromSite()) router.back();
  else router.push(lastSearchUrl());
}
