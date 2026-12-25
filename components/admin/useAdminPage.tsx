"use client";

import { useEffect, useState } from "react";
import { PageLoading, RowsLoading } from "./Loading";
import { Button, Empty, Panel } from "./ui";

// Pertahankan kolom pencarian saat mengetik, abaikan respons dari filter sebelumnya.
// `shape` "rows" untuk data yang mengisi satu panel saja, bukan seluruh halaman.
export function useAdminPage<T>(url: string | null, shape: "page" | "rows" = "page") {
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
  const whole = shape === "page" && !state.data;
  const failed = (
    <div role="alert">
      <Empty title="Data belum bisa dimuat">
        {state.error}
        <span className="mt-4 block"><Button variant="primary" onClick={reload}>Coba lagi</Button></span>
      </Empty>
    </div>
  );
  const message = pending ? (whole ? <PageLoading /> : <RowsLoading />) : state.error ? (whole ? <Panel>{failed}</Panel> : failed) : null;
  const update = (change: (data: T) => T) => setState(prev =>
    prev.key === key && prev.data ? { ...prev, data: change(prev.data) } : prev);
  return { data: state.data, pending, message, reload, update };
}
