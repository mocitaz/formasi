"use client";

import { useState } from "react";
import { num, tanggal } from "@/lib/format";
import type { CampaignId, CampaignResult, campaignStatus } from "@/lib/email/campaign";
import { SEGMENTS, type Segment } from "@/lib/tryout/broadcast-types";
import { StatusText } from "./page";
import { useAdminPage } from "./useAdminPage";
import { Button, callApi, ConfirmDialog, Dialog, EMPTY_PROOF, Field, Input, ProofFields, proofReady, Select, type Notify } from "./ui";

const API = "/api/admin/email/campaign";

export function Campaign({ notify, onSent }: { notify: Notify; onSent: () => void }) {
  const [chosen, setChosen] = useState<CampaignId | "">("");
  const [segment, setSegment] = useState<Segment>("ALL");
  const { data, pending, message, reload } = useAdminPage<Awaited<ReturnType<typeof campaignStatus>>>(`${API}?campaign=${chosen}&segment=${segment}`, "rows");
  const [preview, setPreview] = useState(false);
  const [asking, setAsking] = useState(false);
  const [proof, setProof] = useState(EMPTY_PROOF);
  const [sampleTo, setSampleTo] = useState("");
  const [busy, setBusy] = useState(false);
  if (!data) return message;

  // Selama pilihan baru dimuat, angka di layar masih milik pilihan lama
  const stale = pending || data.segment !== segment || (chosen !== "" && data.id !== chosen);
  const target = { campaign: data.id, segment: data.segment };
  const status = data.open ? `Bisa dikirim sampai ${tanggal(data.closesAt)}` : `Bisa dikirim ${tanggal(data.opensAt)} sampai ${tanggal(data.closesAt)}`;

  const send = async () => {
    setBusy(true);
    const r = await callApi<CampaignResult>(API, "POST", { ...target, ...proof });
    setBusy(false);
    setProof((p) => ({ ...p, password: "" }));
    if (!r.ok) return notify(r.error, "error");
    const { sent, failed, unsure, stopped } = r.data;
    notify([`${num(sent)} email terkirim`, failed && `${num(failed)} gagal`, unsure && `${num(unsure)} tidak pasti`].filter(Boolean).join(", ")
      + `.${stopped ? ` Pengiriman dihentikan: ${stopped}` : ""}`, failed || unsure || stopped ? "error" : "ok");
    setAsking(false);
    setProof(EMPTY_PROOF);
    reload();
    onSent();
  };

  const sendSample = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const r = await callApi(API, "POST", { ...target, sampleTo });
    setBusy(false);
    notify(r.ok ? `Contoh terkirim ke ${sampleTo}.` : r.error, r.ok ? "ok" : "error");
    if (r.ok) onSent();
  };

  return (
    <div className="px-5 pt-3 pb-6 sm:px-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email" hint={data.subject}>
          <Select value={chosen || data.id} onChange={(e) => setChosen(e.target.value as CampaignId)}>
            {data.options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          </Select>
        </Field>
        <Field label="Tujuan" hint="Akun yang ditangguhkan tidak ikut.">
          <Select value={segment} onChange={(e) => setSegment(e.target.value as Segment)}>
            {Object.entries(SEGMENTS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </Field>
      </div>
      <dl aria-busy={stale} className={`mt-6 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4 ${stale ? "opacity-60" : ""}`}>
        {[
          ["Menunggu", num(data.waiting)], ["Sudah menerima", num(data.sent)], ["Berhenti berlangganan", num(data.optedOut)],
          ["Sisa jatah Brevo", data.credits === null ? "Tidak terbaca" : num(data.credits)],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-[12.5px] text-slate-500">{k}</dt>
            <dd className="mt-1 text-[18px] font-semibold tracking-[-0.02em] text-slate-900 tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-5">
        <p className="min-w-0 flex-1 text-[12.5px] text-slate-500 max-sm:basis-full">
          <StatusText tone={data.open ? "green" : "slate"}>{data.open ? "Masa kirim dibuka" : "Masa kirim ditutup"}</StatusText>
          <span className="mt-0.5 block">{status}. Tiap peserta hanya menerima sekali.{data.unsure ? ` ${num(data.unsure)} email tidak pasti terkirim dan tidak dikirim ulang.` : ""}</span>
        </p>
        <Button disabled={stale} onClick={() => setPreview(true)}>Pratinjau</Button>
        <Button variant="primary" disabled={stale || busy || !data.open || !data.next} onClick={() => setAsking(true)}>Kirim ke {num(data.next)}</Button>
      </div>
      {preview && (
        <Dialog title={data.subject} width="max-w-2xl" onClose={() => setPreview(false)}
          footer={
            <form onSubmit={sendSample} className="flex w-full gap-2">
              <Input type="email" required aria-label="Kirim contoh ke" value={sampleTo} onChange={(e) => setSampleTo(e.target.value)} placeholder="Kirim contoh ke nama@email.com" />
              <Button type="submit" disabled={stale || busy}>Kirim contoh</Button>
            </form>
          }>
          <iframe title="Pratinjau email" sandbox="allow-same-origin" srcDoc={data.preview} className="h-[58vh] w-full rounded-xl border border-slate-200/70" />
        </Dialog>
      )}
      {asking && (
        <ConfirmDialog title={`Kirim ke ${num(data.next)} peserta?`} confirmLabel="Kirim" busy={busy} disabled={stale || !proofReady(proof)}
          onClose={() => { setAsking(false); setProof(EMPTY_PROOF); }} onConfirm={() => void send()}>
          “{data.subject}” untuk {SEGMENTS[data.segment].toLowerCase()}. Email yang sudah terkirim tidak bisa ditarik.
          {data.next < data.waiting && ` Sisanya ${num(data.waiting - data.next)} peserta dikirim di gelombang berikutnya; ${data.reserve} jatah Brevo disisakan untuk kode OTP.`}
          <ProofFields value={proof} onChange={setProof} />
        </ConfirmDialog>
      )}
    </div>
  );
}
