"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Download, History, Megaphone, Plus, Tag, Trash2 } from "lucide-react";
import type { AdminAuditLog, DashboardAnnouncement, VoucherRecord } from "@/lib/tryout/runtime";
import type { QualityFlag } from "@/lib/tryout/analytics";
import { num } from "@/lib/format";

export type QuestionReportItem = {
  id: string;
  questionId: string;
  reason: string;
  createdAt: string;
  resolved: boolean;
};

export function AdminGrowthTab({
  vouchers,
  announcement,
  auditLogs,
  qualityFlags,
  reports,
  onUpdate,
  onNotify,
}: {
  vouchers: VoucherRecord[];
  announcement: DashboardAnnouncement;
  auditLogs: AdminAuditLog[];
  qualityFlags: QualityFlag[];
  reports: QuestionReportItem[];
  onUpdate: (patch: {
    vouchers?: VoucherRecord[];
    announcement?: DashboardAnnouncement;
    auditLogs?: AdminAuditLog[];
    reports?: QuestionReportItem[];
  }) => void;
  onNotify: (msg: string) => void;
}) {
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENT" | "FIXED">("PERCENT");
  const [value, setValue] = useState(10);
  const [minOrder, setMinOrder] = useState(50000);
  const [maxUses, setMaxUses] = useState(100);

  const [annTitle, setAnnTitle] = useState(announcement.title);
  const [annMsg, setAnnMsg] = useState(announcement.message);
  const [annCtaLabel, setAnnCtaLabel] = useState(announcement.ctaLabel);
  const [annCtaHref, setAnnCtaHref] = useState(announcement.ctaHref);
  const [annActive, setAnnActive] = useState(announcement.isActive);
  const [busy, setBusy] = useState(false);

  const callGrowth = async (payload: Record<string, unknown>, okMsg: string) => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/growth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await res.json();
      if (!res.ok) {
        onNotify(d.error ?? "Gagal menyimpan.");
        return;
      }
      onUpdate({
        ...(d.vouchers ? { vouchers: d.vouchers } : {}),
        ...(d.announcement ? { announcement: d.announcement } : {}),
        ...(d.auditLogs ? { auditLogs: d.auditLogs } : {}),
        ...(d.reports ? { reports: d.reports } : {}),
      });
      onNotify(okMsg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Row 1: Voucher Promo + Banner Pengumuman Dashboard */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Manajemen Voucher */}
        <div className="rounded-[24px] border border-[#EDEDF0] bg-white p-5">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-[15px] font-semibold text-ink">
              <Tag aria-hidden className="size-4 text-[#DC2626]" /> Voucher &amp; Kode Promo
            </h3>
            <a
              href="/api/admin/orders/csv"
              download
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#F5F5F7] px-3 text-[12px] font-semibold text-ink hover:bg-[#EDEDF0]"
            >
              <Download aria-hidden className="size-3.5" /> Export Order CSV
            </a>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void callGrowth(
                { type: "create_voucher", code, discountType, value: Number(value), minOrderIdr: Number(minOrder), maxUses: Number(maxUses) },
                `Voucher ${code.toUpperCase()} dibuat.`,
              ).then(() => setCode(""));
            }}
            className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-[#F5F5F7] p-3 sm:grid-cols-3"
          >
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Kode (mis. DISKON20)"
              className="h-9 rounded-lg bg-white px-2.5 font-mono text-[12.5px] uppercase"
            />
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as "PERCENT" | "FIXED")}
              className="h-9 rounded-lg bg-white px-2 text-[12px] font-semibold"
            >
              <option value="PERCENT">Persen (%)</option>
              <option value="FIXED">Nominal (Rp)</option>
            </select>
            <input
              type="number"
              min={1}
              value={value}
              onChange={(e) => setValue(Number(e.target.value))}
              placeholder="Nilai"
              className="h-9 rounded-lg bg-white px-2.5 text-[12.5px] tabular-nums"
            />
            <input
              type="number"
              min={0}
              value={minOrder}
              onChange={(e) => setMinOrder(Number(e.target.value))}
              placeholder="Min. order Rp"
              className="h-9 rounded-lg bg-white px-2.5 text-[12.5px] tabular-nums"
            />
            <input
              type="number"
              min={0}
              value={maxUses}
              onChange={(e) => setMaxUses(Number(e.target.value))}
              placeholder="Kuota pakai"
              className="h-9 rounded-lg bg-white px-2.5 text-[12.5px] tabular-nums"
            />
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-[#DC2626] text-[12px] font-semibold text-white hover:bg-[#B91C1C]"
            >
              <Plus className="size-3.5" /> Buat
            </button>
          </form>

          <ul className="mt-4 divide-y divide-[#F5F5F7] text-[13px]">
            {vouchers.map((v) => (
              <li key={v.id} className="flex items-center justify-between gap-3 py-2.5">
                <div>
                  <span className="rounded bg-[#F5F5F7] px-2 py-0.5 font-mono text-[12px] font-bold text-ink">{v.code}</span>
                  <span className="ml-2 font-semibold text-[#DC2626]">
                    {v.discountType === "PERCENT" ? `${v.value}%` : `Rp${num(v.value)}`}
                  </span>
                  <p className="mt-0.5 text-[11.5px] text-muted">
                    Min Rp{num(v.minOrderIdr)} · Terpakai {v.usedCount}/{v.maxUses || "∞"}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      void callGrowth(
                        { type: "toggle_voucher", id: v.id, isActive: !v.isActive },
                        `Voucher ${v.code} ${!v.isActive ? "diaktifkan" : "dinonaktifkan"}.`,
                      )
                    }
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                      v.isActive ? "bg-emerald-50 text-emerald-700" : "bg-[#F5F5F7] text-muted"
                    }`}
                  >
                    {v.isActive ? "AKTIF" : "NONAKTIF"}
                  </button>
                  <button
                    type="button"
                    onClick={() => void callGrowth({ type: "delete_voucher", id: v.id }, `Voucher ${v.code} dihapus.`)}
                    aria-label="Hapus voucher"
                    className="inline-flex size-7 items-center justify-center rounded-lg text-muted hover:bg-red-50 hover:text-[#DC2626]"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Banner Pengumuman Dashboard */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void callGrowth(
              { type: "update_announcement", title: annTitle, message: annMsg, ctaLabel: annCtaLabel, ctaHref: annCtaHref, isActive: annActive },
              "Banner pengumuman Dashboard diperbarui.",
            );
          }}
          className="rounded-[24px] border border-[#EDEDF0] bg-white p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-[15px] font-semibold text-ink">
              <Megaphone aria-hidden className="size-4 text-[#DC2626]" /> Banner Pengumuman Dashboard
            </h3>
            <label className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink">
              <input type="checkbox" checked={annActive} onChange={(e) => setAnnActive(e.target.checked)} className="size-4 accent-[#DC2626]" />
              Tampilkan
            </label>
          </div>
          <input
            type="text"
            required
            value={annTitle}
            onChange={(e) => setAnnTitle(e.target.value)}
            placeholder="Judul pengumuman"
            className="h-9 w-full rounded-xl bg-[#F5F5F7] px-3 text-[13px] font-semibold text-ink"
          />
          <textarea
            rows={3}
            required
            value={annMsg}
            onChange={(e) => setAnnMsg(e.target.value)}
            placeholder="Isi pesan pengumuman…"
            className="w-full rounded-xl bg-[#F5F5F7] p-3 text-[13px] text-ink"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              required
              value={annCtaLabel}
              onChange={(e) => setAnnCtaLabel(e.target.value)}
              placeholder="Label tombol"
              className="h-9 rounded-xl bg-[#F5F5F7] px-3 text-[12.5px] text-ink"
            />
            <input
              type="text"
              required
              value={annCtaHref}
              onChange={(e) => setAnnCtaHref(e.target.value)}
              placeholder="Tujuan (/tryout)"
              className="h-9 rounded-xl bg-[#F5F5F7] px-3 font-mono text-[12.5px] text-ink"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-10 items-center rounded-xl bg-ink px-5 text-[13px] font-semibold text-white hover:bg-ink/85"
          >
            Simpan Pengumuman
          </button>
        </form>
      </div>

      {/* Row 2: Deteksi Kualitas Soal Otomatis + Admin Audit Log */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-[24px] border border-[#EDEDF0] bg-white p-5">
          <h3 className="flex items-center gap-2 text-[15px] font-semibold text-ink">
            <AlertTriangle aria-hidden className="size-4 text-amber-600" /> Deteksi Kualitas Soal Otomatis ({qualityFlags.length})
          </h3>
          <p className="mt-0.5 text-[12px] text-muted">
            Soal dengan tingkat benar &lt;10%, &gt;95%, atau memiliki laporan user belum ditinjau otomatis muncul di sini.
          </p>
          {qualityFlags.length === 0 ? (
            <p className="mt-4 rounded-xl bg-emerald-50/70 px-3.5 py-3 text-[12.5px] text-emerald-800">
              Semua soal dalam kondisi sehat — belum ada anomali atau laporan tertunda.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[#F5F5F7] text-[12.5px]">
              {qualityFlags.map((f) => (
                <li key={f.questionId} className="py-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-ink">
                      [{f.category}] {f.subTopic}
                    </span>
                    <span className="font-mono text-[11px] text-muted">{f.questionId}</span>
                  </div>
                  <p className="mt-0.5 text-amber-800">{f.reason}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Antrean Laporan Soal Masuk dari Peserta */}
        <div className="rounded-[24px] border border-[#EDEDF0] bg-white p-5">
          <h3 className="flex items-center gap-2 text-[15px] font-semibold text-ink">
            <CheckCircle2 aria-hidden className="size-4 text-[#DC2626]" /> Antrean Laporan Soal ({reports.filter((r) => !r.resolved).length} terbuka)
          </h3>
          {reports.length === 0 ? (
            <p className="mt-4 rounded-xl bg-[#FAFAFB] px-3.5 py-3 text-[12.5px] text-muted">
              Belum ada laporan soal dari peserta.
            </p>
          ) : (
            <ul className="mt-3 max-h-64 divide-y divide-[#F5F5F7] overflow-y-auto text-[12.5px] [scrollbar-width:thin]">
              {reports.map((r) => (
                <li key={r.id} className="flex items-start justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] font-semibold text-muted">{r.questionId}</p>
                    <p className={`mt-0.5 text-ink ${r.resolved ? "line-through opacity-60" : ""}`}>{r.reason}</p>
                  </div>
                  {r.resolved ? (
                    <span className="shrink-0 rounded bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700">
                      Selesai
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void callGrowth({ type: "resolve_report", id: r.id }, "Laporan soal ditandai selesai.")}
                      className="shrink-0 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                    >
                      Tandai Selesai
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-[24px] border border-[#EDEDF0] bg-white p-5 lg:col-span-2">
          <h3 className="flex items-center gap-2 text-[15px] font-semibold text-ink">
            <History aria-hidden className="size-4 text-ink" /> Admin Audit Log
          </h3>
          <ul className="mt-3 max-h-64 divide-y divide-[#F5F5F7] overflow-y-auto text-[12.5px] [scrollbar-width:thin]">
            {auditLogs.map((a) => (
              <li key={a.id} className="py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded bg-[#F5F5F7] px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-ink">{a.action}</span>
                  <span className="text-[11px] text-muted">
                    {new Date(a.createdAt).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}
                  </span>
                </div>
                <p className="mt-1 text-ink">
                  <strong>{a.actor}</strong> → {a.detail}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
