"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, ChevronDown, Minus, Plus, RefreshCw } from "lucide-react";
import type { Change } from "@/lib/types";
import { num, tanggalJam } from "@/lib/format";
import { prettyJabatan } from "@/lib/normalize";
import { InstansiLogo } from "./InstansiLogo";

type Kind = Change["type"];
export type LogoInfo = { logo: string | null; singkatan: string };
export type SyncDiff = { baru: number; dihapus: number; kuota: number };

const KIND: Record<Kind, { label: string; icon: typeof Plus; tile: string; text: string; dot: string }> = {
  baru: { label: "Formasi baru", icon: Plus, tile: "bg-emerald-500 text-white", text: "text-emerald-700", dot: "bg-emerald-500" },
  kuota: { label: "Kuota berubah", icon: RefreshCw, tile: "bg-maroon-600 text-white", text: "text-maroon-600", dot: "bg-maroon-600" },
  dihapus: { label: "Dihapus", icon: Minus, tile: "bg-[#C7C7CC] text-white", text: "text-muted", dot: "bg-[#C7C7CC]" },
};
const PAGE = 40;

/** Ambil bagian lokasi paling spesifik yang tetap ringkas. */
const shortLokasi = (l: string) => {
  const parts = l.split("|").map((s) => s.trim()).filter(Boolean);
  return parts.length > 1 ? parts[1] : parts[0] ?? l;
};

export function ChangeList({
  changes,
  logos,
  syncDiffs,
}: {
  changes: Change[];
  logos: Record<string, LogoInfo>;
  syncDiffs?: Record<string, SyncDiff>;
}) {
  const [tab, setTab] = useState<"all" | Kind>("all");
  const [limit, setLimit] = useState(PAGE);

  const counts = useMemo(() => {
    const c: Record<Kind, number> = { baru: 0, kuota: 0, dihapus: 0 };
    for (const x of changes) c[x.type]++;
    return c;
  }, [changes]);

  const filtered = useMemo(() => (tab === "all" ? changes : changes.filter((c) => c.type === tab)), [changes, tab]);
  const shown = filtered.slice(0, limit);

  // Kelompokkan per batch sinkronisasi (timestamp sama)
  const groups = useMemo(() => {
    const m = new Map<string, Change[]>();
    for (const c of shown) {
      if (!m.has(c.at)) m.set(c.at, []);
      m.get(c.at)!.push(c);
    }
    return [...m.entries()];
  }, [shown]);

  const batchTotals = useMemo(() => {
    const m = new Map<string, Record<Kind, number>>();
    for (const c of filtered) {
      const t = m.get(c.at) ?? { baru: 0, kuota: 0, dihapus: 0 };
      t[c.type]++;
      m.set(c.at, t);
    }
    return m;
  }, [filtered]);

  const tabs: { v: "all" | Kind; label: string; n: number; dot?: string }[] = [
    { v: "all", label: "Semua", n: changes.length },
    ...(["baru", "kuota", "dihapus"] as Kind[]).map((k) => ({ v: k, label: KIND[k].label, n: counts[k], dot: KIND[k].dot })),
  ];

  return (
    <div className="rounded-[24px] bg-[#F5F5F7] p-3">
      <div role="tablist" aria-label="Jenis perubahan" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]">
        {tabs.map((t) => {
          const on = tab === t.v;
          return (
            <button
              key={t.v}
              role="tab"
              aria-selected={on}
              onClick={() => {
                setTab(t.v);
                setLimit(PAGE);
              }}
              className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-xl px-3 text-[13px] font-medium transition-all duration-200 ${
                on ? "bg-white text-ink shadow-[0_6px_16px_-8px_rgba(15,23,42,0.35)]" : "text-ink/65 hover:bg-white/60 hover:text-ink"
              }`}
            >
              {t.dot && <span aria-hidden className={`size-2 rounded-full ${t.dot}`} />}
              {t.label}
              <span className={`tabular-nums ${on ? "text-ink/50" : "text-muted"}`}>{num(t.n)}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-2 space-y-2">
        {groups.map(([at, list]) => {
          const fallbackTot = batchTotals.get(at);
          const logTot = syncDiffs?.[at];
          const tot = logTot
            ? tab === "all"
              ? logTot
              : { baru: tab === "baru" ? logTot.baru : 0, kuota: tab === "kuota" ? logTot.kuota : 0, dihapus: tab === "dihapus" ? logTot.dihapus : 0 }
            : fallbackTot;
          return (
            <section key={at} className="overflow-hidden rounded-2xl bg-white">
              <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0F0F3] px-4 py-2.5">
                <time dateTime={at} className="flex items-center gap-2 text-[12px] font-semibold text-ink">
                  Sinkronisasi {tanggalJam(at)}
                </time>
                {tot && (
                  <span className="flex gap-3 text-[11.5px] text-muted">
                    {(["baru", "kuota", "dihapus"] as Kind[])
                      .filter((k) => tot[k] > 0)
                      .map((k) => (
                        <span key={k}>
                          <span className={`font-semibold tabular-nums ${KIND[k].text}`}>{num(tot[k])}</span> {KIND[k].label.toLowerCase()}
                        </span>
                      ))}
                  </span>
                )}
              </header>
              <ol>
                {list.map((c, i) => {
                  const k = KIND[c.type];
                  const Icon = k.icon;
                  const removed = c.type === "dihapus";
                  const logo = logos[c.instansi];
                  const body = (
                    <>
                      <span className="relative inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#F5F5F7]">
                        <InstansiLogo nama={c.instansi} logo={logo?.logo ?? null} singkatan={logo?.singkatan ?? c.instansi.slice(0, 3)} size={26} className={removed ? "opacity-50 grayscale" : ""} />
                        <span className={`absolute -bottom-1 -right-1 inline-flex size-[18px] items-center justify-center rounded-full ring-2 ring-white ${k.tile}`}>
                          <Icon aria-hidden className="size-2.5" strokeWidth={3} />
                        </span>
                      </span>
                      <span className="min-w-0">
                        <span className={`block truncate text-[13.5px] font-semibold tracking-[-0.01em] transition-colors ${removed ? "text-muted line-through" : "text-ink group-hover:text-maroon-600"}`}>
                          {prettyJabatan(c.jabatan)}
                        </span>
                        <span className="block truncate text-[12px] text-muted" title={c.lokasi}>
                          <span className="font-medium text-ink/70">{logo?.singkatan || c.instansi}</span> · {shortLokasi(c.lokasi)}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        {c.type === "kuota" ? (
                          <span className="inline-flex items-center gap-1 text-[13px] tabular-nums">
                            <span className="text-muted">{num(c.before)}</span>
                            <ArrowRight aria-hidden className="size-3 text-muted" />
                            <span className="font-semibold text-ink">{num(c.after)}</span>
                          </span>
                        ) : (
                          <span className={`text-[15px] font-semibold tracking-[-0.02em] tabular-nums ${removed ? "text-muted" : "text-emerald-700"}`}>
                            {removed ? `−${num(c.before)}` : `+${num(c.after)}`}
                          </span>
                        )}
                        <span className="block text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted">kuota</span>
                      </span>
                    </>
                  );
                  const cls = "group grid grid-cols-[40px_1fr_auto] items-center gap-x-3.5 px-4 py-3 transition-colors";
                  return (
                    <li key={`${c.formasiId}-${c.at}-${i}`} className="border-b border-[#F5F5F7] last:border-b-0">
                      {removed ? (
                        <div className={cls}>{body}</div>
                      ) : (
                        <Link href={`/formasi/${c.formasiId}`} className={`${cls} hover:bg-[#FAFAFB]`}>
                          {body}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}

        {!filtered.length && <div className="rounded-2xl bg-white px-6 py-10 text-center text-[13px] text-muted">Belum ada perubahan jenis ini.</div>}

        {filtered.length > limit && (
          <button
            type="button"
            onClick={() => setLimit((l) => l + PAGE)}
            className="group flex h-11 w-full items-center justify-center gap-1.5 rounded-2xl bg-white text-[13px] font-medium text-ink transition-colors hover:bg-[#FAFAFB]"
          >
            Tampilkan {Math.min(PAGE, filtered.length - limit)} lagi
            <span className="text-muted">· sisa {num(filtered.length - limit)}</span>
            <ChevronDown aria-hidden className="size-4 transition-transform group-hover:translate-y-0.5" />
          </button>
        )}
      </div>
    </div>
  );
}
