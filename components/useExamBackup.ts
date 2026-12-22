"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { mergeDraft, selections, type DraftState, type ExamDraft, type LocalDraft } from "@/lib/tryout/exam-draft";
import { draftSchema } from "@/lib/tryout/draft-schema";

type Status = "pending" | "saved" | "offline" | "retry" | "login" | "closed";
type Sync = {
  sessionId: string;
  ids: string[];
  startedAt: number;
  remote: DraftState;
  pending: Promise<void> | null;
  conflicts: string[];
  submitting: boolean;
  done: boolean;
};

function readLocal(key: string) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const data = JSON.parse(raw) as LocalDraft;
    const checked = draftSchema.shape.draft.safeParse(data);
    return checked.success ? { ...data, ...checked.data } : null;
  } catch {
    return null;
  }
}

// Jangan memicu penulisan hanya karena penghitung waktu bertambah setiap detik.
function signature(draft: ExamDraft | null) {
  if (!draft) return "";
  const { answers, flagged, crossed, currentIdx, jalur, instansiSlug } = draft;
  return JSON.stringify([Object.entries(selections(answers)).sort(), flagged, Object.entries(crossed).sort(), currentIdx, jalur, instansiSlug]);
}

export function useExamBackup(key: string, active: boolean, draft: ExamDraft, apply: (d: ExamDraft) => void) {
  const [status, setStatus] = useState<Status>("pending");
  const [localFailed, setLocalFailed] = useState(false);
  const [conflicts, setConflicts] = useState<string[]>([]);
  const sync = useRef<Sync | null>(null);
  const latest = useRef(draft);
  const applyRef = useRef(apply);
  latest.current = draft;
  applyRef.current = apply;
  const changes = active ? signature(draft) : "";

  const persist = useCallback(() => {
    const s = sync.current;
    if (!s || s.done) return;
    const base = selections(s.remote.draft?.answers ?? {});
    const saved: LocalDraft = {
      ...latest.current, sessionId: s.sessionId, startedAt: s.startedAt,
      revision: s.remote.revision, base,
    };
    // Biarkan konflik tetap terdeteksi bila halaman dimuat ulang sebelum peserta memilih.
    for (const id of s.conflicts) delete base[id];
    try {
      localStorage.setItem(key, JSON.stringify(saved));
      setLocalFailed(false);
    } catch {
      setLocalFailed(true);
    }
  }, [key]);

  const reconcile = useCallback((remote: DraftState, local?: LocalDraft | null) => {
    const s = sync.current!;
    const merged = mergeDraft(local === undefined ? {
      ...latest.current, startedAt: s.startedAt, revision: s.remote.revision, base: selections(s.remote.draft?.answers ?? {}),
    } : local, remote, s.ids);
    s.remote = remote;
    if (!merged) return;
    latest.current = merged.draft;
    s.conflicts = merged.conflicts;
    setConflicts(s.conflicts);
    applyRef.current(merged.draft);
    setStatus(signature(remote.draft) === signature(merged.draft) ? "saved" : "pending");
    persist();
  }, [persist]);

  const begin = (session: DraftState & { id: string }, ids: string[], startedAt: number) => {
    const local = readLocal(key);
    const matches = local?.sessionId ? local.sessionId === session.id : local && Math.abs(local.startedAt - startedAt) < 60_000;
    sync.current = {
      sessionId: session.id, ids, startedAt, remote: session, pending: null, conflicts: [], submitting: false, done: false,
    };
    reconcile(session, matches ? local : null);
  };

  const resolve = (server: boolean) => {
    const s = sync.current!;
    const answers = { ...latest.current.answers };
    if (server && s.remote.draft) {
      for (const id of s.conflicts) answers[id] = s.remote.draft.answers[id];
    }
    latest.current = { ...latest.current, answers };
    applyRef.current(latest.current);
    s.conflicts = [];
    setConflicts([]);
    persist();
  };

  const flush = useCallback((leaving = false) => {
    const s = sync.current;
    if (!s || s.done || s.submitting || s.conflicts.length || s.pending) return;
    const snapshot = latest.current;
    if (signature(snapshot) === signature(s.remote.draft)) {
      setStatus("saved");
      return;
    }
    if (!navigator.onLine) { setStatus("offline"); return; }
    s.pending = (async () => {
      try {
        const response = await fetch("/api/tryout/draft", {
          method: "POST", headers: { "Content-Type": "application/json" }, keepalive: leaving,
          body: JSON.stringify({ sessionId: s.sessionId, revision: s.remote.revision, draft: snapshot }),
          signal: AbortSignal.timeout?.(12_000),
        });
        const data = await response.json();
        if (s.done || s !== sync.current) return;
        if (data.conflict) return reconcile(data.conflict);
        if (!response.ok || !Number.isInteger(data.revision)) {
          setStatus(response.status === 401 ? "login" : response.status === 409 ? "closed" : "retry");
          return;
        }
        s.remote = { revision: data.revision, draft: snapshot };
        persist();
        setStatus(signature(latest.current) === signature(snapshot) ? "saved" : "pending");
      } catch {
        setStatus(navigator.onLine ? "retry" : "offline");
      }
    })().finally(() => { s.pending = null; });
  }, [persist, reconcile]);

  useEffect(() => {
    if (!active) return;
    persist();
    const s = sync.current!;
    setStatus(prev => changes === signature(s.remote.draft) ? "saved" : prev === "saved" ? "pending" : prev);
  }, [active, changes, persist]);

  useEffect(() => {
    if (!active) return;
    const hide = () => { persist(); flush(true); };
    const visibility = () => { if (document.hidden) hide(); };
    const online = () => { setStatus("pending"); flush(); };
    const offline = () => setStatus("offline");
    const interval = window.setInterval(() => flush(), 30_000);
    window.addEventListener("online", online);
    window.addEventListener("offline", offline);
    window.addEventListener("pagehide", hide);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offline);
      window.removeEventListener("pagehide", hide);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [active, flush, persist]);

  const finish = useCallback(() => {
    sync.current!.done = true;
    try { localStorage.removeItem(key); } catch { /* Hasil sudah tersimpan di server. */ }
  }, [key]);

  const labels: Record<Status, string> = {
    saved: "Tersimpan di server", pending: "Menunggu sinkronisasi", offline: "Offline", retry: "Sinkronisasi tertunda",
    login: "Masuk kembali untuk menyinkronkan jawaban.", closed: "Periksa status ujian di riwayat.",
  };
  const message = localFailed
    ? labels[status] + ". Penyimpanan perangkat gagal. Jangan tutup halaman sebelum tersimpan di server."
    : status === "offline" || status === "retry" ? labels[status] + ". Draf tersimpan di perangkat dan akan dicoba lagi." : labels[status];
  return { sync, latest, begin, persist, finish, reconcile, conflicts, resolve, status, message, localFailed };
}
