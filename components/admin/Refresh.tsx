"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { RefreshCw } from "lucide-react";
import { buttonClass } from "./ui";

type Load = { busy: boolean; retry?: () => void };

/** Pemuatan ulang yang sedang berjalan atau gagal di halaman admin mana pun, supaya cukup satu penanda. */
let loads: ReadonlyMap<string, Load> = new Map();
const listeners = new Set<() => void>();
const publish = (id: string, load: Load | null) => {
  if (!load && !loads.has(id)) return;
  const next = new Map(loads);
  if (load) next.set(id, load);
  else next.delete(id);
  loads = next;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
const EMPTY: ReadonlyMap<string, Load> = new Map();

/** `retry` diisi bila pemuatan terakhir gagal sementara data lama masih tampil. */
export function useRefreshStatus(busy: boolean, retry?: () => void) {
  const id = useId();
  const latest = useRef(retry);
  latest.current = retry;
  const failed = Boolean(retry);
  useEffect(() => {
    publish(id, busy || failed ? { busy, retry: failed ? () => latest.current?.() : undefined } : null);
    return () => publish(id, null);
  }, [id, busy, failed]);
}

/** Garis tipis di tepi atas layar. Data lama tetap terbaca selama yang baru diambil. */
export function RefreshBar() {
  const all = [...useSyncExternalStore(subscribe, () => loads, () => EMPTY).values()];
  const busy = all.some((l) => l.busy);
  const failed = all.filter((l) => l.retry);
  return (
    <>
      <div aria-hidden className="admin-progress" data-busy={busy} />
      <div role="status" aria-live="polite">
        {!busy && failed.length > 0 && (
          <p className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl bg-amber-50 px-3.5 py-2 text-[12.5px] text-amber-950">
            Data baru gagal dimuat. Yang tampil masih data sebelumnya.
            <button type="button" className="min-h-8 font-semibold underline underline-offset-2" onClick={() => failed.forEach((l) => l.retry?.())}>Coba lagi</button>
          </p>
        )}
      </div>
    </>
  );
}

const jam = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });

/** `stamp` adalah data yang tampil: jamnya berganti setiap kali data itu diganti. */
export function ReloadButton({ busy, stamp, onClick, label = "Muat ulang" }: { busy: boolean; stamp: unknown; onClick: () => void; label?: string; }) {
  // Terkunci sekejap supaya tetap terasa ditekan walau servernya menjawab seketika
  const [held, setHeld] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [at, setAt] = useState("");
  const active = busy || held;
  useEffect(() => setAt(jam.format(new Date())), [stamp]);
  useEffect(() => {
    if (!held) return;
    const timer = setTimeout(() => setHeld(false), 400);
    return () => clearTimeout(timer);
  }, [held]);
  useEffect(() => {
    if (active) setSpinning(true);
  }, [active]);
  return (
    <>
      <button type="button" className={buttonClass("ghost")} disabled={active} aria-busy={active} onClick={() => { setHeld(true); onClick(); }}>
        {/* Berhenti di akhir putaran, bukan di tengah */}
        <RefreshCw aria-hidden className={`size-3.5 ${spinning ? "animate-spin" : ""}`} onAnimationIteration={() => { if (!active) setSpinning(false); }} /> {label}
      </button>
      {at && <span className="self-center text-[11.5px] text-slate-500 tabular-nums">Diperbarui {at}</span>}
    </>
  );
}
