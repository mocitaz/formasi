"use client";

import { useEffect, useState } from "react";
import { Mail, PlugZap, Send, TriangleAlert } from "lucide-react";
import type { EmailTemplateId } from "@/lib/email/brevo";
import { Button, callApi, Dialog, Empty, Input, Panel, SearchInput, Segmented, Select, type Notify } from "./ui";
import { RowsLoading } from "./Loading";
import { useAdminPage } from "./useAdminPage";
import { Campaign } from "./Campaign";
import { num, tanggalJam } from "@/lib/format";
import { PageHeader, StatCards, StatusText } from "./page";
import type { EmailLogEntry } from "@/lib/email/log";

type TemplatePreview = {
  id: EmailTemplateId;
  label: string;
  subject: string;
  hasHeroBanner: boolean;
  html: string;
};

type EmailCenterPayload = {
  configured: boolean;
  senderEmail: string;
  templates: TemplatePreview[];
};

const TEMPLATE_DESC: Record<EmailTemplateId, string> = {
  tryout_result: "Saat peserta menyelesaikan tryout: skor dan ambang batasnya.",
  order_paid: "Setelah pembayaran diterima dan akses aktif.",
  order_pending: "Saat peserta membuat pesanan dan belum membayar.",
  welcome: "Saat akun baru dibuat, lewat email atau Google.",
  password_changed: "Saat password diubah atau di-reset.",
  otp_verify: "Kode 6 angka untuk verifikasi email dan reset password.",
};

const COLUMNS = "grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_10rem_5.5rem]";

export function EmailCenter({ notify }: { notify: Notify }) {
  const [data, setData] = useState<EmailCenterPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState<EmailTemplateId | null>(null);
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [testEmail, setTestEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [tab, setTab] = useState<"blast" | "templates" | "log">("blast");
  const [search, setSearch] = useState("");
  const [onlyFailed, setOnlyFailed] = useState(false);
  const { data: log, message: logMessage, refreshing: logRefreshing, reload: reloadLog } = useAdminPage<{ entries: EmailLogEntry[] }>("/api/admin/email/log", "rows");

  useEffect(() => {
    let alive = true;
    callApi<EmailCenterPayload>("/api/admin/email", "GET")
      .then((res) => {
        if (!alive) return;
        if (res.ok) {
          setData(res.data);
        } else {
          notify(res.error || "Gagal memuat Email Center.", "error");
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [notify]);

  const active = data?.templates.find((t) => t.id === activeId) ?? null;

  async function sendTest(e: React.FormEvent) {
    e.preventDefault();
    if (!active || !testEmail.trim()) return;
    setSending(true);
    const res = await callApi<{ ok: boolean; message: string }>("/api/admin/email", "POST", {
      templateId: active.id,
      toEmail: testEmail.trim(),
    });
    setSending(false);
    if (res.ok) {
      notify(res.data.message || "Email tes terkirim.", "ok");
    } else {
      notify(res.error || "Gagal mengirim email tes.", "error");
    }
  }

  const entries = log?.entries ?? [];
  const failed = entries.filter((e) => !e.ok).length;

  const query = search.trim().toLowerCase();
  const rows = entries.filter((e) => (!onlyFailed || !e.ok) && `${e.toEmail} ${e.subject}`.toLowerCase().includes(query));

  return (
    <div className="mx-auto max-w-[1160px] space-y-5">
      <PageHeader title="Email Center" desc={!data ? "Mengambil template dan riwayat pengiriman" : data.configured ? `Dikirim dari ${data.senderEmail} lewat Brevo` : "Pengiriman belum diaktifkan di server ini"} />

      <StatCards items={[
        { label: "Terkirim", value: num(entries.length - failed), note: "dari 200 terakhir", icon: Send, tone: "green" },
        { label: "Gagal", value: num(failed), note: failed ? "lihat penyebabnya" : "tidak ada", icon: TriangleAlert, tone: "red", active: tab === "log" && onlyFailed, onClick: () => { setOnlyFailed(!(tab === "log" && onlyFailed)); setTab("log"); } },
        { label: "Template", value: num(data?.templates.length ?? 0), note: "terkirim otomatis", icon: Mail, tone: "blue" },
        { label: "Layanan", value: data ? (data.configured ? "Aktif" : "Mati") : "…", note: "Brevo", icon: PlugZap, tone: data?.configured ? "green" : "amber" },
      ]} />

      <Panel>
        <div className="flex flex-wrap items-center gap-2 p-4 pb-3 sm:p-5 sm:pb-3">
          <Segmented label="Bagian email" value={tab} onChange={setTab} options={[
            { value: "blast", label: "Blast" },
            { value: "templates", label: "Template" },
            { value: "log", label: "Riwayat" },
          ]} />
          {tab === "log" && (
            <>
              <SearchInput value={search} onChange={setSearch} placeholder="Cari email atau judul" className="w-full sm:ml-auto sm:w-60" />
              <Select aria-label="Status pengiriman" value={onlyFailed ? "failed" : "all"} onChange={(e) => setOnlyFailed(e.target.value === "failed")} className="w-40">
                <option value="all">Semua status</option>
                <option value="failed">Gagal saja</option>
              </Select>
              <Button variant="ghost" disabled={logRefreshing} onClick={reloadLog}>Muat ulang</Button>
            </>
          )}
        </div>

        {tab === "blast" && <Campaign notify={notify} onSent={reloadLog} />}

        {tab === "templates" && (loading ? <RowsLoading rows={6} /> : !data ? <Empty title="Gagal memuat template email" /> : (
          <ul className="divide-y divide-slate-100 px-5 pb-3 sm:px-6">
            {data.templates.map((tpl) => (
              <li key={tpl.id} className="flex items-center gap-6 py-3.5">
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] text-slate-900">{tpl.label}</p>
                  <p className="mt-0.5 text-[12.5px] text-slate-500">{TEMPLATE_DESC[tpl.id]}</p>
                </div>
                <Button size="sm" onClick={() => setActiveId(tpl.id)}>Lihat</Button>
              </li>
            ))}
          </ul>
        ))}

        {tab === "log" && (logMessage ?? (rows.length === 0 ? <Empty title={entries.length ? "Tidak ada yang cocok" : "Belum ada email tercatat"} /> : (
          <div className="admin-rows px-4 pb-4 sm:px-5" data-stale={logRefreshing}>
            <div className={`grid ${COLUMNS} min-h-10 items-center gap-x-4 rounded-lg bg-surface px-3 text-[12px] text-slate-500`}>
              <span>Email</span><span className="hidden lg:block">Penerima</span><span className="hidden lg:block">Waktu</span><span className="max-lg:text-right">Status</span>
            </div>
            <ul className="max-h-[560px] divide-y divide-slate-100 overflow-y-auto">
              {rows.map((e) => (
                <li key={e.id} className={`grid ${COLUMNS} items-center gap-x-4 px-3 py-3 text-[12.5px] text-slate-500`}>
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] text-slate-900">{e.subject}</span>
                    <span className="block truncate text-[12px] text-slate-400 lg:hidden">{e.toEmail}</span>
                    {e.error && <span className="block truncate text-[12px] text-maroon-600" title={e.error}>{e.error}</span>}
                  </span>
                  <span className="hidden truncate lg:block">{e.toEmail}</span>
                  <time className="hidden text-slate-400 lg:block">{tanggalJam(e.createdAt)}</time>
                  <StatusText tone={e.ok ? "green" : "red"}>{e.ok ? "Terkirim" : "Gagal"}</StatusText>
                </li>
              ))}
            </ul>
          </div>
        )))}
      </Panel>

      {active && (
        <Dialog title={active.label} width="max-w-3xl" onClose={() => setActiveId(null)}
          footer={
            <form onSubmit={sendTest} className="flex w-full gap-2">
              <Input type="email" required aria-label="Kirim contoh ke" disabled={!data?.configured} value={testEmail} onChange={(e) => setTestEmail(e.target.value)}
                placeholder={data?.configured ? "Kirim contoh ke nama@email.com" : "Belum bisa mengirim dari server ini"} />
              <Button type="submit" variant="primary" disabled={sending || !data?.configured}>{sending ? "Mengirim…" : "Kirim contoh"}</Button>
            </form>
          }>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="min-w-0 flex-1 basis-60 text-[13px] text-slate-500">Judul: <span className="text-slate-900">{active.subject}</span></p>
            <Segmented label="Lebar layar" value={viewport} onChange={setViewport} options={[{ value: "desktop", label: "Komputer" }, { value: "mobile", label: "Ponsel" }]} />
          </div>
          <div className="mt-4 flex justify-center rounded-xl bg-surface p-3">
            <iframe key={`${active.id}-${viewport}`} title={`Pratinjau ${active.label}`} srcDoc={active.html} sandbox="allow-same-origin"
              className="h-[52vh] w-full rounded-lg border border-slate-200/70 bg-white" style={{ maxWidth: viewport === "mobile" ? 390 : 640 }} />
          </div>
        </Dialog>
      )}
    </div>
  );
}
