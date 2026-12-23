"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Mail, Monitor, Send, Smartphone, Sparkles, TriangleAlert } from "lucide-react";
import type { EmailTemplateId } from "@/lib/email/brevo";
import { callApi, Panel, PanelHeader, type Notify } from "./ui";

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
  tryout_result: "Terkirim otomatis saat peserta menyelesaikan tryout CAT (skor, PG, review & sertifikat).",
  order_paid: "Konfirmasi tiket tryout aktif setelah pembayaran berhasil diverifikasi.",
  order_pending: "Pengingat tagihan menunggu saat user membuat checkout QRIS / VA.",
  welcome: "Sapaan awal saat pengguna baru mendaftar atau masuk lewat Google.",
  password_changed: "Notifikasi keamanan saat password diubah dari profil atau di-reset.",
  otp_verify: "Kode OTP 6 digit verifikasi email & reset password (ultra-clean tanpa banner).",
};

export function EmailCenter({ notify }: { notify: Notify }) {
  const [data, setData] = useState<EmailCenterPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState<EmailTemplateId>("tryout_result");
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [testEmail, setTestEmail] = useState("");
  const [sending, setSending] = useState(false);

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

  return (
    <div className="space-y-5">
      <Panel>
        <PanelHeader
          title="Status Pengiriman Brevo"
          desc="Pratinjau seluruh template email transaksional (Basic White Clean) dan kirim uji coba."
          action={
            data && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11.5px] font-semibold ${
                  data.configured
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                }`}
              >
                {data.configured ? <CheckCircle2 className="size-3.5" /> : <TriangleAlert className="size-3.5" />}
                {data.configured ? `Brevo Aktif (${data.senderEmail})` : "BREVO_API_KEY Belum Diatur"}
              </span>
            )
          }
        />
      </Panel>

      {loading ? (
        <Panel className="p-8 text-center text-[13px] text-slate-500">Memuat pratinjau template email…</Panel>
      ) : !data || !active ? (
        <Panel className="p-8 text-center text-[13px] text-maroon-600">Gagal memuat data template email.</Panel>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Daftar Template */}
          <div className="space-y-2 lg:col-span-4">
            <Panel className="p-2">
              <div className="px-2.5 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                Template Email ({data.templates.length})
              </div>
              <div className="space-y-1">
                {data.templates.map((tpl) => {
                  const selected = tpl.id === active.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setActiveId(tpl.id)}
                      className={`w-full rounded-xl px-3 py-2.5 text-left transition-all ${
                        selected
                          ? "bg-maroon-600 text-white shadow-sm"
                          : "text-slate-900 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[13px] font-semibold">{tpl.label}</span>
                      </div>
                      <p
                        className={`mt-1 line-clamp-2 text-[11.5px] leading-relaxed ${
                          selected ? "text-slate-300" : "text-slate-500"
                        }`}
                      >
                        {TEMPLATE_DESC[tpl.id]}
                      </p>
                    </button>
                  );
                })}
              </div>
            </Panel>
          </div>

          {/* Preview & Test Send */}
          <div className="space-y-4 lg:col-span-8">
            <Panel className="p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                    <Mail className="size-3.5" />
                    Subject Preview
                  </div>
                  <p className="mt-0.5 [overflow-wrap:anywhere] text-[13.5px] font-semibold text-slate-900">{active.subject}</p>
                </div>

                <div className="inline-flex shrink-0 items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
                  <button
                    type="button"
                    onClick={() => setViewport("desktop")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-semibold transition-colors ${
                      viewport === "desktop" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    <Monitor className="size-3.5" />
                    Desktop
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewport("mobile")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-semibold transition-colors ${
                      viewport === "mobile" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    <Smartphone className="size-3.5" />
                    Mobile
                  </button>
                </div>
              </div>

              <form onSubmit={sendTest} className="mt-3.5 flex flex-col gap-2 border-t border-slate-100 pt-3.5 sm:flex-row">
                <input
                  type="email"
                  required
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="Email tujuan"
                  className="h-9 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !data.configured}
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-maroon-600 px-4 text-[12.5px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Send className="size-3.5" />
                  {sending ? "Mengirim…" : "Kirim Email Tes"}
                </button>
              </form>
              {!data.configured && (
                <p className="mt-2 flex items-start gap-1.5 text-[11.5px] text-amber-700">
                  <Sparkles className="size-3.5 shrink-0" />
                  <span className="min-w-0 [overflow-wrap:anywhere]">Pratinjau tersedia secara lokal. Tambahkan <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">BREVO_API_KEY</code> di <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">.env.local</code> untuk mengirim email tes.</span>
                </p>
              )}
            </Panel>

            <Panel className="overflow-hidden bg-[#F6F7F9] p-3 sm:p-5">
              <div className="mx-auto transition-all duration-200" style={{ maxWidth: viewport === "mobile" ? "390px" : "640px" }}>
                <iframe
                  key={`${active.id}-${viewport}`}
                  title={`Preview ${active.label}`}
                  srcDoc={active.html}
                  className="h-[740px] w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F9]"
                />
              </div>
            </Panel>
          </div>
        </div>
      )}
    </div>
  );
}
