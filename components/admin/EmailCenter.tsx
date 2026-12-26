"use client";

import { useEffect, useState } from "react";
import { Mail, Send } from "lucide-react";
import type { EmailTemplateId } from "@/lib/email/brevo";
import { Badge, Button, callApi, Empty, Field, Input, Panel, PanelHeader, SearchInput, Segmented, Select, type Notify } from "./ui";
import { RowsLoading } from "./Loading";
import { useAdminPage } from "./useAdminPage";
import { Campaign } from "./Campaign";
import { num, tanggalJam } from "@/lib/format";
import { heroPrimary, PageHero } from "./PageHero";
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

export function EmailCenter({ notify }: { notify: Notify }) {
  const [data, setData] = useState<EmailCenterPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState<EmailTemplateId>("tryout_result");
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [testEmail, setTestEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [onlyFailed, setOnlyFailed] = useState(false);
  const { data: log, message: logMessage, refreshing: logRefreshing, reload: reloadLog } = useAdminPage<{ entries: EmailLogEntry[] }>("/api/admin/email/log");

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

  const active = data?.templates.find((t) => t.id === activeId) ?? data?.templates[0] ?? null;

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

  return (
    <div className="space-y-4 sm:space-y-5">
      <PageHero
        eyebrow="Email Center"
        title={!data ? "Memuat email…" : data.configured ? "Email siap dikirim" : "Pengiriman email belum aktif"}
        detail={!data ? "Mengambil template dan log pengiriman." : data.configured ? `Dikirim dari ${data.senderEmail} lewat Brevo.` : "Pratinjau tersedia. Pengiriman belum diaktifkan di server."}
        art="cpns-auth-group"
        actions={<button type="button" className={heroPrimary} onClick={() => document.getElementById("email-tes")?.focus()}><Send aria-hidden className="size-4" /> Kirim email tes</button>}
        stats={[
          { label: "Terkirim", value: num(entries.length - failed), note: "dari 200 terakhir" },
          { label: "Gagal", value: num(failed), note: failed ? "klik untuk melihat" : "tidak ada", warn: failed > 0, active: onlyFailed, onClick: () => setOnlyFailed(!onlyFailed) },
          { label: "Template", value: num(data?.templates.length ?? 0), note: "terkirim otomatis" },
          { label: "Layanan", value: data ? (data.configured ? "Aktif" : "Mati") : "…", note: "Brevo", warn: Boolean(data && !data.configured) },
        ]}
      />

      <Campaign notify={notify} onSent={reloadLog} />

      {loading ? <Panel><RowsLoading rows={6} /></Panel> : !data || !active ? (
        <Panel><Empty title="Gagal memuat template email" /></Panel>
      ) : (
        <div className="grid items-stretch gap-4 sm:gap-5 xl:grid-cols-2">
          <Panel className="flex flex-col">
            <PanelHeader title="Template" desc="Pilih untuk melihat isinya." />
            <ul className="flex-1 space-y-1.5 p-3">
              {data.templates.map((tpl) => (
                <li key={tpl.id}>
                  <button type="button" aria-pressed={tpl.id === active.id} onClick={() => setActiveId(tpl.id)}
                    className="group flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left hover:bg-surface aria-pressed:bg-maroon-50">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface text-slate-500 group-aria-pressed:bg-maroon-600 group-aria-pressed:text-white"><Mail aria-hidden size={16} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold text-slate-900">{tpl.label}</span>
                      <span className="line-clamp-2 text-[11.5px] leading-4 text-slate-500">{TEMPLATE_DESC[tpl.id]}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <form onSubmit={sendTest} className="border-t border-black/[0.05] p-5">
              <Field label="Kirim contoh ke" hint={data.configured ? `Memakai template ${active.label}.` : "Belum bisa mengirim dari server ini."}>
                <span className="flex gap-2">
                  <Input id="email-tes" type="email" required value={testEmail} onChange={(e) => setTestEmail(e.target.value)} placeholder="nama@email.com" />
                  <Button type="submit" variant="dark" disabled={sending || !data.configured}>{sending ? "Mengirim…" : "Kirim"}</Button>
                </span>
              </Field>
            </form>
          </Panel>

          <Panel className="flex flex-col">
            <PanelHeader title="Pratinjau" desc={active.subject}
              action={<Segmented label="Lebar layar" value={viewport} onChange={setViewport} options={[{ value: "desktop", label: "Komputer" }, { value: "mobile", label: "Ponsel" }]} />} />
            <div className="flex flex-1 justify-center bg-surface p-4">
              <iframe key={`${active.id}-${viewport}`} title={`Pratinjau ${active.label}`} srcDoc={active.html} sandbox="allow-same-origin"
                className="min-h-[560px] w-full rounded-xl border border-black/[0.06] bg-white" style={{ maxWidth: viewport === "mobile" ? 390 : 640 }} />
            </div>
          </Panel>
        </div>
      )}

      <EmailLog entries={entries} onlyFailed={onlyFailed} message={logMessage} refreshing={logRefreshing} onReload={reloadLog} onFailed={setOnlyFailed} />
    </div>
  );
}

function EmailLog({ entries, onlyFailed, message, refreshing, onReload, onFailed }: {
  entries: EmailLogEntry[];
  onlyFailed: boolean;
  message: React.ReactNode;
  refreshing: boolean;
  onReload: () => void;
  onFailed: (v: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  const rows = entries.filter((e) => (!onlyFailed || !e.ok) && `${e.toEmail} ${e.subject}`.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <Panel>
      <PanelHeader title="Log pengiriman" desc="200 terakhir. Isi email tidak disimpan." action={<Button size="sm" disabled={refreshing} onClick={onReload}>Muat ulang</Button>} />
      <div className="grid gap-2.5 border-b border-black/[0.05] p-4 sm:grid-cols-[minmax(0,1fr)_200px] sm:px-5">
        <SearchInput value={query} onChange={setQuery} placeholder="Cari email atau judul…" />
        <Select aria-label="Status pengiriman" value={onlyFailed ? "failed" : "all"} onChange={(e) => onFailed(e.target.value === "failed")}>
          <option value="all">Semua status</option>
          <option value="failed">Gagal saja</option>
        </Select>
      </div>
      {message ?? (rows.length === 0 ? <Empty title={entries.length ? "Tidak ada yang cocok" : "Belum ada email tercatat"} /> : (
        <ul data-stale={refreshing} className="admin-rows max-h-[440px] divide-y divide-black/[0.05] overflow-y-auto">
          {rows.map((e) => (
            <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-5 py-3 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_10rem_5.5rem]">
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-semibold text-slate-900">{e.subject}</span>
                <span className="block truncate text-[11.5px] text-slate-500 lg:hidden">{e.toEmail}</span>
                {e.error && <span className="block truncate text-[11.5px] text-maroon-700">{e.error}</span>}
              </span>
              <span className="hidden truncate text-[12.5px] text-slate-600 lg:block">{e.toEmail}</span>
              <time className="hidden text-[11.5px] text-slate-400 lg:block">{tanggalJam(e.createdAt)}</time>
              <span className="justify-self-end"><Badge tone={e.ok ? "green" : "red"}>{e.ok ? "Terkirim" : "Gagal"}</Badge></span>
            </li>
          ))}
        </ul>
      ))}
    </Panel>
  );
}
