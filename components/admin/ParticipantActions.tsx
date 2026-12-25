"use client";

import { useState } from "react";
import { Button, callApi, ConfirmDialog, EMPTY_PROOF, ProofFields, proofReady, type Notify } from "./ui";

export type ParticipantAction =
  | { action: "reopen"; email: string; packageId: string; name: string; packageTitle: string }
  | { action: "rank"; attemptId: string; excluded: boolean; name: string; packageTitle: string };

const COPY = {
  reopen: { title: "Buka ulang percobaan?", confirm: "Buka ulang", done: "Percobaan dibuka ulang." },
  exclude: { title: "Keluarkan dari peringkat?", confirm: "Keluarkan", done: "Hasil dikeluarkan dari peringkat." },
  restore: { title: "Kembalikan ke peringkat?", confirm: "Kembalikan", done: "Hasil kembali masuk peringkat." },
};

/** Dialog bersama untuk tindakan atas hasil peserta: alasan dan password wajib. */
export function ParticipantConfirm({ target, onClose, onDone, notify }: {
  target: ParticipantAction;
  onClose: () => void;
  onDone: () => void;
  notify: Notify;
}) {
  const [proof, setProof] = useState(EMPTY_PROOF);
  const [busy, setBusy] = useState(false);
  const copy = COPY[target.action === "reopen" ? "reopen" : target.excluded ? "exclude" : "restore"];

  const run = async () => {
    setBusy(true);
    const body = target.action === "reopen"
      ? { action: "reopen", email: target.email, packageId: target.packageId }
      : { action: "rank", attemptId: target.attemptId, excluded: target.excluded };
    const r = await callApi("/api/admin/participants", "POST", { ...body, ...proof });
    setBusy(false);
    if (!r.ok) return notify(r.error, "error");
    notify(copy.done);
    onDone();
  };

  return (
    <ConfirmDialog title={copy.title} confirmLabel={copy.confirm} busy={busy} disabled={!proofReady(proof)} onConfirm={() => void run()} onClose={onClose}>
      <p>
        <b>{target.name}</b> · {target.packageTitle}
      </p>
      {target.action === "reopen" && (
        <p className="mt-1.5">
          Hasil lama disimpan di arsip, lalu peserta bisa mengerjakan paket ini lagi dari awal. Hasil yang baru tidak masuk peringkat.
        </p>
      )}
      <ProofFields value={proof} onChange={setProof} />
    </ConfirmDialog>
  );
}

export function AttemptButtons({ ranked, rankExcluded, onReopen, onRank }: {
  ranked: boolean;
  rankExcluded: boolean;
  onReopen: () => void;
  onRank: (excluded: boolean) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" onClick={onReopen}>Buka ulang percobaan</Button>
      {ranked && <Button size="sm" variant="ghost" onClick={() => onRank(true)}>Keluarkan dari peringkat</Button>}
      {rankExcluded && <Button size="sm" onClick={() => onRank(false)}>Kembalikan ke peringkat</Button>}
    </div>
  );
}
