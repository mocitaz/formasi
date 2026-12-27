"use client";

import { useEffect, useId, useRef } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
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
    if (res.status === 401) return { ok: false, error: "Sesimu sudah berakhir. Masuk lagi, lalu ulangi." };
    return { ok: false, error: (data as { error?: string }).error ?? "Server gagal memproses permintaan. Coba lagi." };
  } catch {
    return { ok: false, error: "Tidak bisa menghubungi server. Periksa koneksi, lalu coba lagi." };
  }
}

const BUTTON = {
  primary: "bg-maroon-600 text-white hover:bg-maroon-700",
  dark: "bg-maroon-600 text-white hover:bg-maroon-700",
  outline: "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-900",
  ghost: "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
  danger: "bg-maroon-50 text-maroon-600 hover:bg-maroon-100",
} as const;

export function buttonClass(variant: keyof typeof BUTTON = "outline", size: "sm" | "md" = "md"): string {
  return `inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
    size === "sm" ? "h-7 px-2.5 text-[11px] max-sm:h-8" : "h-8 px-3 text-[12px] max-sm:h-9"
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
      className={`inline-flex size-7.5 max-sm:size-9 shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 [&>svg]:size-3.5 ${className}`}
    />
  );
}

const TONE: Record<Tone, string> = {
  neutral: "bg-slate-100 text-slate-600",
  green: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-800",
  red: "bg-maroon-50 text-maroon-600",
  maroon: "bg-maroon-100 text-maroon-800",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: React.ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${TONE[tone]}`}>{children}</span>;
}

export function Panel({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return (
    <section
      className={`min-w-0 overflow-clip rounded-xl border border-slate-200/70 bg-white shadow-[0_6px_16px_-12px_rgba(15,23,42,0.14)] ${className}`}
    >
      {children}
    </section>
  );
}

export function PanelHeader({ title, desc, action }: { title: React.ReactNode; desc?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-black/[0.05] px-4 py-2.5">
      <div className="min-w-0">
        <h2 className="text-[13px] font-semibold tracking-[-0.015em] text-slate-900">{title}</h2>
        {desc && <p className="mt-0.5 text-[11.5px] text-slate-500">{desc}</p>}
      </div>
      {action}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="px-4 py-10 text-center">
      <p className="text-[12.5px] font-medium text-ink">{title}</p>
      {children && <div className="mx-auto mt-1 max-w-md text-[12.5px] text-muted">{children}</div>}
    </div>
  );
}

const CONTROL =
  "w-full rounded-lg border border-slate-200 bg-white text-[12.5px] text-slate-900 placeholder:text-slate-400 transition-colors focus:border-maroon-600/60 focus:outline-none focus:ring-2 focus:ring-maroon-600/10 disabled:text-slate-500 disabled:opacity-60";

export function Input({ className = "", ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${CONTROL} h-8 px-2.5 max-sm:h-9 ${className}`} />;
}

/** Satu-satunya dropdown panel admin. Kelas lebar dipasang di pembungkus, sisanya di kontrolnya. */
export function Select({ className = "", children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  const classes = className.split(" ").filter(Boolean);
  const layout = classes.filter((c) => /^(?:[a-z0-9-]+:)*!?(?:w-|min-w-|max-w-|flex-|col-span-|shrink|grow)/.test(c));
  const look = classes.filter((c) => !layout.includes(c));
  return (
    <span className={`relative block ${layout.length ? layout.join(" ") : "w-full"}`}>
      <select {...props} className={`${CONTROL} h-8 cursor-pointer appearance-none truncate pr-7 pl-2.5 max-sm:h-9 disabled:cursor-default ${look.join(" ")}`}>
        {children}
      </select>
      <ChevronDown aria-hidden size={13} className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400" />
    </span>
  );
}

export function Textarea({ className = "", ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${CONTROL} block field-sizing-content min-h-20 px-3.5 py-2 leading-relaxed ${className}`} />;
}

/** Label membungkus kontrolnya, jadi klik pada label selalu memfokuskan isian yang benar. */
export function Field({ label, hint, className = "", children }: { label: string; hint?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-[12.5px] font-medium text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11.5px] text-muted">{hint}</span>}
    </label>
  );
}

export function SearchInput({ value, onChange, placeholder, className = "" }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className={`${CONTROL} h-8 !rounded-full pl-8 pr-3 max-sm:h-9`}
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
    <div role="group" aria-label={label} className="inline-flex max-w-full gap-0.5 overflow-x-auto [scrollbar-width:none] rounded-full bg-slate-100 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          disabled={disabled}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`h-7 shrink-0 rounded-full px-2.5 text-[11.5px] max-sm:h-8 font-medium whitespace-nowrap tabular-nums transition-all ${
            value === o.value
              ? "bg-ink text-white"
              : "text-slate-500 hover:text-slate-900"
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
      className={`relative inline-flex h-5 w-8.5 shrink-0 items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        checked ? "bg-emerald-600" : "bg-slate-300"
      }`}
    >
      <span className={`size-3.5 rounded-full bg-white shadow-xs transition-transform ${checked ? "translate-x-[17px]" : "translate-x-[3px]"}`} />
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
    <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-2 text-[12.5px] text-muted tabular-nums">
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

/** Satu-satunya pop-up admin; `side` untuk isi panjang yang dibaca di samping halaman. Memakai <dialog> bawaan browser: fokus terkunci di dalam dan Esc menutup. */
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
      className={`fixed w-full flex-col overflow-hidden bg-white p-0 text-ink shadow-xl backdrop:bg-ink/30 open:flex ${width} ${
        side ? "inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh sm:inset-y-3 sm:right-3 sm:h-[calc(100dvh-1.5rem)] sm:rounded-xl" : "m-auto max-h-[min(88dvh,760px)] w-[calc(100%-2rem)] rounded-xl"
      }`}
    >
      <div className="flex shrink-0 items-center justify-between gap-3 pt-4 pr-3 pb-1.5 pl-5">
        <h2 id={titleId} className="text-[14px] font-semibold tracking-[-0.01em]">
          {title}
        </h2>
        <IconButton label="Tutup" onClick={onClose}>
          <X />
        </IconButton>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-2 pb-5">{children}</div>
      {footer && <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-100 px-5 py-3">{footer}</div>}
    </dialog>
  );
}

export function ConfirmDialog({
  title,
  confirmLabel,
  danger = false,
  busy,
  disabled = false,
  onConfirm,
  onClose,
  children,
}: {
  title: string;
  confirmLabel: string;
  danger?: boolean;
  busy: boolean;
  /** Tombol konfirmasi ditahan sampai isian lengkap. */
  disabled?: boolean;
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
          <Button variant={danger ? "primary" : "dark"} disabled={busy || disabled} onClick={onConfirm}>
            {busy ? "Memproses…" : confirmLabel}
          </Button>
        </>
      }
    >
      <div className="text-[12.5px] leading-relaxed text-slate-600">{children}</div>
    </Dialog>
  );
}

export type ActionProof = { reason: string; password: string };
export const EMPTY_PROOF: ActionProof = { reason: "", password: "" };
export const proofReady = (p: ActionProof) => p.reason.trim().length >= 5;

/** Alasan dan password staf untuk tindakan yang sulit dibatalkan. */
export function ProofFields({ value, onChange }: { value: ActionProof; onChange: (v: ActionProof) => void }) {
  return (
    <div className="mt-4 space-y-3">
      <Field label="Alasan" hint="Tersimpan di Riwayat tindakan.">
        <Input value={value.reason} maxLength={300} onChange={(e) => onChange({ ...value, reason: e.target.value })} placeholder="Kenapa tindakan ini dilakukan?" />
      </Field>
      <Field label="Password kamu" hint="Kosongkan bila kamu masuk hanya dengan Google.">
        <Input type="password" autoComplete="current-password" value={value.password} onChange={(e) => onChange({ ...value, password: e.target.value })} />
      </Field>
    </div>
  );
}

export const TH = "px-3 py-2 text-left text-[11px] font-medium text-slate-500 whitespace-nowrap first:pl-5 last:pr-5";
export const TD = "px-3 py-2.5 align-middle first:pl-5 last:pr-5";
