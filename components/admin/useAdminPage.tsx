"use client";

import { useEffect, useState } from "react";

// Pertahankan kolom pencarian saat mengetik, abaikan respons dari filter sebelumnya.
export function useAdminPage<T>(url: string | null) {
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<{ key: string; data?: T; error?: string }>({ key: "" });
  const key = url + "#" + revision;
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(url, { cache: "no-store", signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Gagal memuat data.");
        if (!controller.signal.aborted) setState({ key, data });
      } catch (e) {
        if (!controller.signal.aborted) setState(prev => ({ ...prev, key, error: e instanceof Error ? e.message : "Gagal memuat data." }));
      }
    }, new URLSearchParams(url.split("?")[1]).get("search") ? 300 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [url, key]);
  const reload = () => setRevision(v => v + 1);
  const pending = state.key !== key;
  const message = pending ? <p role="status" className="p-3 text-sm">Memuat data…</p> : state.error ?
    <p role="alert" className="p-3 text-sm text-maroon-700">{state.error} <button className="underline" onClick={reload}>Coba lagi</button></p> : null;
  const update = (change: (data: T) => T) => setState(prev =>
    prev.key === key && prev.data ? { ...prev, data: change(prev.data) } : prev);
  return { data: state.data, message, reload, update };
}
