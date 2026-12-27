"use client";

import { useEffect, useState } from "react";
import { ListLoading, RowsLoading, StatsLoading } from "./Loading";
import { useRefreshStatus } from "./Refresh";
import { Button, Empty, Panel } from "./ui";

/**
 * Mengambil data satu halaman admin. Kerangka (`message`) hanya untuk pemuatan pertama. Setelah itu data lama
 * tetap tampil sampai penggantinya datang, dan prosesnya terlihat di `RefreshBar`.
 * `shape` "rows" untuk data yang mengisi satu panel saja, bukan seluruh halaman; "stats" untuk halaman dengan kartu angka.
 */
export function useAdminPage<T>(url: string | null, shape: "page" | "stats" | "rows" = "page") {
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<{ key: string; data?: T; error?: string }>({ key: "" });
  const key = url + "#" + revision;
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    const query = new URLSearchParams(url.split("?")[1]);
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(url, { cache: "no-store", signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Gagal memuat data.");
        if (!controller.signal.aborted) setState({ key, data });
      } catch (e) {
        if (!controller.signal.aborted) setState(prev => ({ ...prev, key, error: e instanceof Error ? e.message : "Gagal memuat data." }));
      }
    }, query.get("search") || query.get("q") ? 300 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [url, key]);
  const reload = () => setRevision(v => v + 1);
  const pending = state.key !== key;
  const loaded = state.data !== undefined;
  const refreshing = Boolean(url) && loaded && pending;
  useRefreshStatus(refreshing, url && loaded && !pending && state.error ? reload : undefined);

  const page = shape !== "rows";
  const problem = (
    <div role="alert">
      <Empty title="Data belum bisa dimuat">
        {state.error}
        <span className="mt-4 block"><Button variant="primary" onClick={reload}>Coba lagi</Button></span>
      </Empty>
    </div>
  );
  const failed = !pending && state.error ? (page ? <Panel>{problem}</Panel> : problem) : null;
  const message = loaded ? null : pending ? (shape === "stats" ? <StatsLoading /> : page ? <ListLoading /> : <RowsLoading />) : failed;
  const update = (change: (data: T) => T) => setState(prev =>
    prev.key === key && prev.data ? { ...prev, data: change(prev.data) } : prev);
  return { data: state.data, pending, refreshing, failed, message, reload, update };
}
