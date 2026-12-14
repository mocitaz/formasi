"use client";

import { useEffect, useId, useRef } from "react";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { num } from "@/lib/format";
import type { Tone } from "./labels";

export type Notify = (message: string, tone?: "ok" | "error") => void;

/** Panggil API admin. Selalu menghasilkan pesan yang bisa ditampilkan, termasuk saat jaringan putus. */
export async function callApi<T = Record<string, unknown>>(
  url: string,
  method: "GET" | "POST" | "PATCH" | "DELETE" = "GET",
  body?: unknown,
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const res = await fetch(url, {
      method,
      cache: "no-store",
      ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return { ok: true, data: data as T };
    if (res.status === 401) return { ok: false, error: "Sesi Anda sudah berakhir. Masuk lagi, lalu ulangi." };
    return { ok: false, error: (data as { error?: string }).error ?? "Server gagal memproses permintaan. Coba lagi." };
  } catch {
    return { ok: false, error: "Tidak bisa menghubungi server. Periksa koneksi, lalu coba lagi." };
  }
}

const BUTTON = {
  primary: "bg-[#DC2626] text-white hover:bg-[#B91C1C]",
  dark: "bg-[#0F172A] text-white hover:bg-[#1E293B]",
  outline: "bg-[#F3F5F9] text-[#0F172A] hover:bg-[#E7EBF3]",
  ghost: "text-[#475569] hover:bg-[#F3F5F9] hover:text-[#0F172A]",
  danger: "bg-red-50 text-[#DC2626] hover:bg-red-100",
} as const;

export function buttonClass(variant: keyof typeof BUTTON = "outline", size: "sm" | "md" = "md"): string {
  return `inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
    size === "sm" ? "h-8 px-3.5 text-[12px]" : "h-9 px-4 text-[12.5px]"
  } ${BUTTON[variant]}`;
}

export function Button({
  variant = "outline",
  size = "md",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof BUTTON; size?: "sm" | "md" }) {
  return <button type="button" {...props} className={`${buttonClass(variant, size)} ${className}`} />;
}

export function IconButton({ label, className = "", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className={`inline-flex size-9 shrink-0 items-center justify-center rounded-full text-[#64748B] transition-colors hover:bg-[#F3F5F9] hover:text-[#0F172A] disabled:cursor-not-allowed disabled:opacity-40 [&>svg]:size-4 ${className}`}
    />
  );
}

const TONE: Record<Tone, string> = {
  neutral: "bg-[#F3F5F9] text-[#475569]",
  green: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-800",
  red: "bg-red-50 text-[#DC2626]",
  blue: "bg-[#EAEFF6] text-[#0F172A]",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: React.ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${TONE[tone]}`}>{children}</span>;
}

export function Panel({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return <section className={`min-w-0 overflow-clip rounded-[20px] bg-white shadow-[0_2px_10px_rgba(15,23,42,0.03)] ${className}`}>{children}</section>;
}

export function PanelHeader({ title, desc, action }: { title: React.ReactNode; desc?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-5 py-3">
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
        {desc && <p className="mt-0.5 text-[13px] text-muted">{desc}</p>}
      </div>
      {action}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="px-5 py-12 text-center">
      <p className="text-sm font-medium text-ink">{title}</p>
      {children && <div className="mx-auto mt-1 max-w-md text-[13px] text-muted">{children}</div>}
    </div>
  );
}

const CONTROL =
  "w-full rounded-xl bg-[#F3F5F9] text-[13px] text-[#0F172A] placeholder:text-[#64748B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DC2626]/40 disabled:text-[#64748B] disabled:opacity-70";

export function Input({ className = "", ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${CONTROL} h-10 px-3.5 ${className}`} />;
}

export function Select({ className = "", ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${CONTROL} h-10 px-3 ${className}`} />;
}

export function Textarea({ className = "", ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${CONTROL} block field-sizing-content min-h-20 px-3.5 py-2.5 leading-relaxed ${className}`} />;
}

/** Label membungkus kontrolnya, jadi klik pada label selalu memfokuskan isian yang benar. */
export function Field({ label, hint, className = "", children }: { label: string; hint?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-[13px] font-medium text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function SearchInput({ value, onChange, placeholder, className = "" }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className={`${CONTROL} h-10 !rounded-full pl-10 pr-4`}
      />
    </div>
  );
}

export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled,
}: {
  label: string;
  options: readonly { value: T; label: React.ReactNode }[];
  value: T;
  onChange: (v: T) => void;
  disabled?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex max-w-full gap-0.5 overflow-x-auto rounded-full bg-[#F3F5F9] p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          disabled={disabled}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`h-8 shrink-0 rounded-full px-3.5 text-[12.5px] font-medium whitespace-nowrap tabular-nums transition-colors ${
            value === o.value ? "bg-[#DC2626] text-white" : "text-[#475569] hover:text-[#0F172A]"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-10 shrink-0 items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        checked ? "bg-emerald-600" : "bg-slate-300"
      }`}
    >
      <span className={`size-4.5 rounded-full bg-white shadow-xs transition-transform ${checked ? "translate-x-[19px]" : "translate-x-[3px]"}`} />
    </button>
  );
}

export function paginate<T>(items: T[], page: number, size: number): { rows: T[]; page: number; pages: number } {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const safe = Math.min(Math.max(1, page), pages);
  return { rows: items.slice((safe - 1) * size, safe * size), page: safe, pages };
}

export function Pagination({ page, pages, total, size, unit, onPage }: { page: number; pages: number; total: number; size: number; unit: string; onPage: (p: number) => void }) {
  if (total === 0) return null;
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-2.5 text-[13px] text-muted tabular-nums">
      <span>
        {num((page - 1) * size + 1)}–{num(Math.min(page * size, total))} dari {num(total)} {unit}
      </span>
      {pages > 1 && (
        <div className="flex items-center gap-1">
          <IconButton label="Halaman sebelumnya" disabled={page <= 1} onClick={() => onPage(page - 1)}>
            <ChevronLeft />
          </IconButton>
          <span>
            {num(page)} / {num(pages)}
          </span>
          <IconButton label="Halaman berikutnya" disabled={page >= pages} onClick={() => onPage(page + 1)}>
            <ChevronRight />
          </IconButton>
        </div>
      )}
    </div>
  );
}

/** Memakai <dialog> bawaan browser: fokus terkunci di dalam dan Esc menutup. */
export function Dialog({
  title,
  onClose,
  side = false,
  width = "max-w-lg",
  footer,
  children,
}: {
  title: string;
  onClose: () => void;
  side?: boolean;
  width?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`fixed w-full flex-col overflow-hidden bg-white p-0 text-ink shadow-2xl backdrop:bg-ink/45 open:flex ${width} ${
        side ? "inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh" : "m-auto max-h-[min(88dvh,760px)] w-[calc(100%-2rem)] rounded-[24px]"
      }`}
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line py-3 pl-5 pr-3">
        <h2 id={titleId} className="text-base font-semibold">
          {title}
        </h2>
        <IconButton label="Tutup" onClick={onClose}>
          <X />
        </IconButton>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
      {footer && <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-line bg-surface px-5 py-3">{footer}</div>}
    </dialog>
  );
}

export function ConfirmDialog({
  title,
  confirmLabel,
  danger = false,
  busy,
  onConfirm,
  onClose,
  children,
}: {
  title: string;
  confirmLabel: string;
  danger?: boolean;
  busy: boolean;
  onConfirm: () => void;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <Dialog
      title={title}
      width="max-w-md"
      onClose={() => !busy && onClose()}
      footer={
        <>
          <Button disabled={busy} onClick={onClose}>
            Batal
          </Button>
          <Button variant={danger ? "primary" : "dark"} disabled={busy} onClick={onConfirm}>
            {busy ? "Memproses…" : confirmLabel}
          </Button>
        </>
      }
    >
      <div className="text-sm leading-relaxed text-slate-600">{children}</div>
    </Dialog>
  );
}

export const TH = "px-3 py-2.5 text-left text-[11.5px] font-medium text-[#64748B] whitespace-nowrap first:pl-5 last:pr-5";
export const TD = "px-3 py-3 align-middle first:pl-5 last:pr-5";
