"use client";

import { useState } from "react";
import { num, tanggal } from "@/lib/format";
import type { campaignStatus } from "@/lib/email/campaign";
import { useAdminPage } from "./useAdminPage";
import { Button, callApi, ConfirmDialog, Dialog, EMPTY_PROOF, Panel, PanelHeader, ProofFields, proofReady, type Notify } from "./ui";

export function Campaign({ notify }: { notify: Notify }) {
  const { data, message, reload } = useAdminPage<Awaited<ReturnType<typeof campaignStatus>>>("/api/admin/email/campaign", "rows");
  const [preview, setPreview] = useState(false);
  const [asking, setAsking] = useState(false);
  const [proof, setProof] = useState(EMPTY_PROOF);
  const [busy, setBusy] = useState(false);
  if (!data) return <Panel>{message}</Panel>;

  const send = async () => {
    setBusy(true);
    const r = await callApi<{ sent: number; failed: number }>("/api/admin/email/campaign", "POST", proof);
    setBusy(false);
    setProof((p) => ({ ...p, password: "" }));
    if (!r.ok) return notify(r.error, "error");
    notify(`${r.data.sent} email terkirim${r.data.failed ? `, ${r.data.failed} gagal` : ""}.`, r.data.failed ? "error" : "ok");
    setAsking(false);
    setProof(EMPTY_PROOF);
    reload();
  };
  const next = Math.min(data.batch, data.waiting);

  return (
    <Panel>
      <PanelHeader
        title={data.subject}
        desc={`Untuk peserta aktif, sekali per orang. Bisa dikirim ${tanggal(data.opensAt)} sampai ${tanggal(data.closesAt)}.`}
        action={
          <div className="flex gap-2">
            <Button size="sm" onClick={() => setPreview(true)}>Pratinjau</Button>
            <Button size="sm" variant="dark" disabled={!data.open || !data.waiting} onClick={() => setAsking(true)}>Kirim {num(next)}</Button>
          </div>
        }
      />
      <dl className="grid grid-cols-2 gap-px bg-slate-100 sm:grid-cols-4">
        {[["Menunggu", num(data.waiting)], ["Sudah menerima", num(data.sent)], ["Berhenti berlangganan", num(data.optedOut)], ["Status", data.open ? "Bisa dikirim" : "Belum waktunya"]].map(([k, v]) => (
          <div key={k} className="bg-white px-5 py-3.5">
            <dt className="text-[11.5px] text-slate-500">{k}</dt>
            <dd className="mt-0.5 text-[16px] font-semibold text-slate-900 tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      {preview && (
        <Dialog title="Pratinjau email" onClose={() => setPreview(false)}>
          <iframe title="Pratinjau email" sandbox="" srcDoc={data.preview} className="h-72 w-full rounded-xl border border-black/[0.08]" />
        </Dialog>
      )}
      {asking && (
        <ConfirmDialog title={`Kirim ke ${num(next)} peserta?`} confirmLabel="Kirim" busy={busy} disabled={!proofReady(proof)}
          onClose={() => { setAsking(false); setProof(EMPTY_PROOF); }} onConfirm={() => void send()}>
          Email yang sudah terkirim tidak bisa ditarik.
          <ProofFields value={proof} onChange={setProof} />
        </ConfirmDialog>
      )}
    </Panel>
  );
}
