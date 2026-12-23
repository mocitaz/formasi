import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { Bell, BookOpen, CheckCheck, CircleCheck, Clock3, FileText, Mail, Megaphone, ReceiptText, RefreshCw, Target, UserRound, X } from "lucide-react";
import type { Notice, NoticeFeed } from "@/lib/tryout/notifications";

const icons = { announcement: Megaphone, report: FileText, session: Clock3, order: ReceiptText, target: Target, profile: UserRound, tryout: BookOpen };
const dateFormat = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });

function readIds(key: string): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(value) ? value.filter(id => typeof id === "string") : [];
  } catch { return []; }
}

export function NotificationBell({ initial, open, setOpen, bell }: {
  initial: NoticeFeed;
  open: boolean;
  setOpen: (value: boolean) => void;
  bell: RefObject<HTMLButtonElement | null>;
}) {
  const storageKey = "formasi:notifications:read:" + initial.owner;
  const [read, setRead] = useState<string[]>([]);
  const [items, setItems] = useState(initial.items);
  const [previewId, setPreviewId] = useState<string>();
  const previous = useRef(initial.items);
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const request = useRef<AbortController | null>(null);

  useEffect(() => { setItems(initial.items); }, [initial]);
  useEffect(() => {
    const known = new Set(previous.current.map(n => n.id));
    previous.current = items;
    if (open) {
      setPreviewId(undefined);
      return;
    }
    const incoming = items.find(n => !known.has(n.id) && !read.includes(n.id));
    if (incoming) setPreviewId(incoming.id);
  }, [items, open, read]);
  useEffect(() => {
    if (!previewId) return;
    const timer = window.setTimeout(() => setPreviewId(undefined), 8000);
    return () => window.clearTimeout(timer);
  }, [previewId]);
  useEffect(() => {
    const sync = () => setRead(readIds(storageKey));
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [storageKey]);

  function mark(ids: string[], done = true) {
    const next = done ? Array.from(new Set([...read, ...ids])).slice(-500) : read.filter(id => !ids.includes(id));
    setRead(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Browser storage may be disabled. */ }
  }

  const refresh = useCallback(async () => {
    if (request.current || document.hidden) return;
    const controller = new AbortController();
    request.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 12000);
    setLoading(true);
    try {
      const response = await fetch("/api/dashboard/notifications", { cache: "no-store", signal: controller.signal });
      if (response.status === 401) {
        setItems([]);
        setError("Sesi berakhir. Silakan masuk kembali.");
        return;
      }
      if (!response.ok) throw new Error();
      const feed: NoticeFeed = await response.json();
      if (feed.owner !== initial.owner) {
        setItems([]);
        setError("Akun berubah. Muat ulang halaman.");
        return;
      }
      setItems(feed.items);
      setError("");
    } catch {
      setError("Gagal memperbarui pemberitahuan. Coba lagi.");
    } finally {
      window.clearTimeout(timeout);
      request.current = null;
      setLoading(false);
    }
  }, [initial.owner]);

  useEffect(() => {
    const update = () => void refresh();
    const timer = window.setInterval(update, 60000);
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", update);
      document.removeEventListener("visibilitychange", update);
      request.current?.abort();
    };
  }, [refresh]);
  useEffect(() => {
    const expiry = Math.min(...items.map(n => n.expiresAt ?? Infinity));
    if (!Number.isFinite(expiry)) return;
    const timer = window.setTimeout(() => setItems(prev => prev.filter(n => !n.expiresAt || n.expiresAt > Date.now())), Math.max(0, expiry - Date.now()));
    return () => window.clearTimeout(timer);
  }, [items]);

  const unread = items.filter(n => !read.includes(n.id));
  const preview = unread.find(n => n.id === previewId);
  const visible = onlyUnread ? unread : items;
  function close() {
    setOpen(false);
    bell.current?.focus();
  }
  return (
    <>
      <button type="button" ref={bell} aria-expanded={open} aria-controls={open ? "dashboard-notices" : undefined}
        aria-label={`Pemberitahuan, ${unread.length} belum dibaca`}
        onClick={() => { if (!open) { setOnlyUnread(false); void refresh(); } setOpen(!open); }}
        className="relative grid size-11 place-items-center rounded-full text-slate-600 hover:bg-slate-50 aria-expanded:bg-maroon-50 aria-expanded:text-maroon-700">
        <Bell size={19} />
        {unread.length > 0 && <span className="absolute top-1 right-0.5 min-w-4 rounded-full bg-maroon-600 px-1 text-[10px] font-semibold leading-4 text-white ring-2 ring-white">{unread.length > 99 ? "99+" : unread.length}</span>}
      </button>
      <span className="sr-only" role="status">{unread.length} pemberitahuan belum dibaca</span>
      {!open && preview && (
        <div className="absolute top-full right-3 mt-2 flex w-[min(350px,calc(100vw-24px))] items-start rounded-2xl border border-maroon-100 bg-white text-sm shadow-lg sm:right-0">
          <button type="button" onClick={() => { setOnlyUnread(true); setOpen(true); bell.current?.focus(); }}
            className="min-w-0 flex-1 p-4 text-left [overflow-wrap:anywhere]">
            <strong className="block text-maroon-700">{preview.title}</strong>
            <span className="mt-1 line-clamp-2 text-[13px] text-slate-600">{preview.detail}</span>
          </button>
          <button type="button" className="grid size-11 place-items-center" aria-label="Tutup pratinjau" onClick={() => setPreviewId(undefined)}><X size={16} /></button>
        </div>
      )}
      {open && (
        <section id="dashboard-notices" aria-label="Pemberitahuan" className="absolute top-full right-3 mt-2 flex max-h-[min(72dvh,560px)] w-[min(390px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-sm shadow-xl sm:right-0">
          <div className="flex items-center px-3 pt-2">
            <h2 className="mr-auto pl-1 text-base font-semibold">Pemberitahuan</h2>
            <button type="button" className="grid size-10 place-items-center text-slate-600 hover:text-maroon-700" aria-label="Perbarui pemberitahuan" disabled={loading} onClick={() => void refresh()}>
              <RefreshCw size={16} className={loading ? "motion-safe:animate-spin" : ""} />
            </button>
            <button type="button" className="grid size-10 place-items-center text-slate-600" aria-label="Tutup pemberitahuan" onClick={close}><X size={18} /></button>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 border-b border-slate-100 px-4 pb-1 text-xs font-medium">
            {[false,true].map(filter => (
              <button type="button" key={String(filter)} aria-pressed={onlyUnread === filter} onClick={() => setOnlyUnread(filter)}
                className="min-h-10 border-b-2 border-transparent text-slate-600 aria-pressed:border-maroon-600 aria-pressed:text-maroon-700">
                {filter ? `Belum dibaca (${unread.length})` : "Semua"}
              </button>
            ))}
            {!!unread.length && <button type="button" className="ml-auto inline-flex min-h-10 items-center gap-1 text-maroon-700" onClick={() => mark(unread.map(n => n.id))}>
              <CheckCheck size={15} /> Tandai semua dibaca
            </button>}
          </div>
          {error && <p role="alert" className="bg-amber-50 px-4 py-2 text-xs text-amber-900">{error}</p>}
          <ul className="divide-y divide-slate-100 overflow-y-auto overscroll-contain">
            {visible.map(n => {
              const Icon = icons[n.kind];
              const done = read.includes(n.id);
              const label = done ? "Tandai belum dibaca" : "Tandai dibaca";
              const content = <>
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-maroon-100 text-maroon-700"><Icon size={17} /></span>
                <span className="min-w-0 space-y-1 [overflow-wrap:anywhere]">
                  <span className={`block ${done ? "font-medium" : "font-semibold"}`}>{n.title}</span>
                  <span className="block text-[13px] leading-5 text-slate-600">{n.detail}</span>
                  <NoticeTime item={n} />
                  {n.href && <span className="block text-[13px] font-semibold text-maroon-700 group-hover:underline">{n.action} →</span>}
                </span>
              </>;
              const row = "group flex min-w-0 flex-1 gap-3 py-3 pl-4 text-left";
              return <li key={n.id} className={`flex items-start ${done ? "bg-white" : "bg-maroon-50/60"}`}>
                {n.href ? <Link prefetch={false} className={row} href={n.href} onClick={() => { mark([n.id]); setOpen(false); }}>{content}</Link>
                  : <button type="button" className={row} onClick={() => mark([n.id])}>{content}</button>}
                <button type="button" title={label} aria-label={`${label} · ${n.title}`} onClick={() => mark([n.id], !done)}
                  className="grid size-11 shrink-0 place-items-center text-slate-500 hover:text-maroon-700">
                  {done ? <Mail size={15} /> : <CircleCheck size={17} className="text-maroon-600" />}
                </button>
              </li>;
            })}
            {!visible.length && <li className="px-4 py-8 text-center text-slate-600">{onlyUnread ? "Semua pemberitahuan sudah dibaca." : "Belum ada pemberitahuan."}</li>}
          </ul>
        </section>
      )}
    </>
  );
}

function NoticeTime({ item }: { item: Notice }) {
  const date = item.expiresAt ?? Date.parse(item.date ?? "");
  if (!Number.isFinite(date)) return null;
  return <span className="block text-xs text-slate-500">{item.expiresAt ? "Berakhir " : ""}{dateFormat.format(date)} WIB</span>;
}
