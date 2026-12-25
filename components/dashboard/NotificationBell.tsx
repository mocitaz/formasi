import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { Bell, BookOpen, CheckCheck, Clock3, FileText, Mail, Megaphone, ReceiptText, RefreshCw, Target, UserRound, X } from "lucide-react";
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
        <section id="dashboard-notices" aria-label="Pemberitahuan" className="absolute top-full right-3 mt-2 flex max-h-[min(72dvh,560px)] w-[min(384px,calc(100vw-24px))] flex-col overflow-hidden rounded-[20px] bg-white text-sm shadow-[0_18px_50px_-12px_rgba(15,23,42,0.28)] ring-1 ring-slate-200/70 sm:right-0">
          <div className="flex items-center gap-1 py-1.5 pr-1.5 pl-4">
            <h2 className="mr-auto text-base font-bold tracking-tight">Pemberitahuan</h2>
            <button type="button" className="grid size-10 place-items-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-maroon-700" aria-label="Perbarui pemberitahuan" disabled={loading} onClick={() => void refresh()}>
              <RefreshCw size={15} className={loading ? "motion-safe:animate-spin" : ""} />
            </button>
            <button type="button" className="grid size-10 place-items-center rounded-full text-slate-500 hover:bg-slate-100" aria-label="Tutup pemberitahuan" onClick={close}><X size={17} /></button>
          </div>
          <div className="flex flex-wrap items-center gap-1 px-3 pb-2.5 text-xs font-semibold">
            {[false,true].map(filter => (
              <button type="button" key={String(filter)} aria-pressed={onlyUnread === filter} onClick={() => setOnlyUnread(filter)}
                className="min-h-8 rounded-full px-3 text-slate-600 hover:bg-slate-100 aria-pressed:bg-maroon-600 aria-pressed:text-white">
                {filter ? <>Belum dibaca <span className="tabular-nums opacity-70">{unread.length}</span></> : "Semua"}
              </button>
            ))}
            {!!unread.length && <button type="button" className="ml-auto inline-flex min-h-8 items-center gap-1 rounded-full px-2 text-maroon-700 hover:bg-maroon-50" onClick={() => mark(unread.map(n => n.id))}>
              <CheckCheck size={14} /> Baca semua
            </button>}
          </div>
          {error && <p role="alert" className="bg-amber-50 px-4 py-2 text-xs text-amber-900">{error}</p>}
          <ul className="space-y-1 overflow-y-auto overscroll-contain border-t border-slate-100 p-1.5">
            {visible.map(n => {
              const Icon = icons[n.kind];
              const done = read.includes(n.id);
              const label = done ? "Tandai belum dibaca" : "Tandai dibaca";
              const content = <>
                <span className={`grid size-9 shrink-0 place-items-center rounded-full ${done ? "bg-slate-100 text-slate-500" : "bg-maroon-50 text-maroon-700"}`}><Icon size={16} /></span>
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                  <span className={`line-clamp-2 text-[13.5px] leading-5 ${done ? "font-medium text-slate-700" : "font-semibold text-slate-900"}`}>{n.title}</span>
                  <span className="line-clamp-2 text-[12.5px] leading-[18px] text-slate-500">{n.detail}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-2 text-[11.5px] leading-4">
                    <NoticeTime item={n} />
                    {n.href && <span className="font-semibold text-maroon-700 group-hover:underline">{n.action}</span>}
                  </span>
                </span>
              </>;
              const row = "group flex min-w-0 flex-1 gap-3 py-2.5 pl-2.5 text-left";
              return <li key={n.id} className="flex items-start rounded-2xl hover:bg-slate-50">
                {n.href ? <Link prefetch={false} className={row} href={n.href} onClick={() => { mark([n.id]); setOpen(false); }}>{content}</Link>
                  : <button type="button" className={row} onClick={() => mark([n.id])}>{content}</button>}
                <button type="button" title={label} aria-label={`${label} · ${n.title}`} onClick={() => mark([n.id], !done)}
                  className="group/mark grid size-10 shrink-0 place-items-center text-slate-400 hover:text-maroon-700">
                  {done
                    ? <Mail size={14} className="sm:opacity-0 sm:group-hover/mark:opacity-100 sm:group-focus-visible/mark:opacity-100" />
                    : <span aria-hidden className="size-2 rounded-full bg-maroon-600" />}
                </button>
              </li>;
            })}
            {!visible.length && <li className="grid justify-items-center gap-2 px-4 py-9 text-center text-[13px] text-slate-500">
              <span className="grid size-11 place-items-center rounded-full bg-maroon-50 text-maroon-600"><Bell size={18} aria-hidden /></span>
              {onlyUnread ? "Semua pemberitahuan sudah dibaca." : "Belum ada pemberitahuan."}
            </li>}
          </ul>
        </section>
      )}
    </>
  );
}

function NoticeTime({ item }: { item: Notice }) {
  const date = item.expiresAt ?? Date.parse(item.date ?? "");
  if (!Number.isFinite(date)) return null;
  return <span className="text-slate-400">{item.expiresAt ? "Berakhir " : ""}{dateFormat.format(date)} WIB</span>;
}
