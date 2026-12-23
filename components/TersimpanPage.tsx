"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpDown,
  BarChart3,
  Bookmark,
  Check,
  ChevronRight,
  FileDown,
  Link2,
  MapPin,
  Pencil,
  RefreshCw,
  RotateCcw,
  Scale,
  Star,
  StickyNote,
  Trash2,
  Users,
  Wallet,
  CloudOff,
} from "lucide-react";
import { FormasiActions } from "./dashboard/FormasiActions";
import { InstansiLogo } from "./InstansiLogo";
import { RadarFormasi } from "./RadarFormasi";
import { Breadcrumbs } from "./ui";
import { exportTersimpanPdf, rasioTier, type InstansiCompareStat } from "@/lib/bandingkan-pdf";
import { lokasiLabel } from "@/lib/card";
import { fmtRasio, gajiRange, num } from "@/lib/format";
import { prettyJabatan, titleCase } from "@/lib/normalize";
import { MAX_COMPARE, useShortlist } from "@/lib/shortlist";
import type { Formasi } from "@/lib/types";

type SavedSort = "saved" | "kuota" | "gaji" | "rasio" | "prodi";
type SavedMetaMap = Record<string, { pinned?: boolean; note?: string }>;

const META_PREFIX = "formasi:saved-meta:v1";

function readSavedMeta(email?: string): SavedMetaMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(`${META_PREFIX}:${(email || "guest").toLowerCase()}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as SavedMetaMap) : {};
  } catch {
    return {};
  }
}

function writeSavedMeta(email: string | undefined, map: SavedMetaMap) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${META_PREFIX}:${(email || "guest").toLowerCase()}`, JSON.stringify(map));
  } catch {
    /* abaikan kuota localStorage */
  }
}

export function TersimpanPage({
  embedded = false,
  userEmail,
}: {
  embedded?: boolean;
  userEmail?: string;
} = {}) {
  const sp = useSearchParams();
  const sharedParam = sp.get("ids")?.trim() ?? "";

  // Memoize berdasarkan string primitif agar tidak memicu infinite loop useEffect saat ?ids=... ada di URL
  const sharedIds = useMemo(
    () =>
      sharedParam
        ? sharedParam
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : null,
    [sharedParam],
  );
  const hasSharedIds = Boolean(sharedIds && sharedIds.length > 0);

  const { ready, saved, addManySaved, removeManySaved, clearSaved, toggleCompare, compare } = useShortlist(userEmail);

  const ids = hasSharedIds && sharedIds ? sharedIds : saved;
  const idsKey = ids.join(",");

  const [items, setItems] = useState<Formasi[]>([]);
  const [instansiStats, setInstansiStats] = useState<Record<string, InstansiCompareStat>>({});
  const [pelamarUpdatedLabel, setPelamarUpdatedLabel] = useState<string | null>(null);
  const [fetchedKey, setFetchedKey] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [copied, setCopied] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [undoIds, setUndoIds] = useState<string[] | null>(null);
  const [undoLabel, setUndoLabel] = useState<string>("");

  const [sortBy, setSortBy] = useState<SavedSort>("saved");
  const [filterInstansi, setFilterInstansi] = useState<string>("all");
  const [metaMap, setMetaMap] = useState<SavedMetaMap>({});
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState<string>("");

  useEffect(() => {
    setMetaMap(readSavedMeta(userEmail));
  }, [userEmail]);

  useEffect(() => {
    if (!confirmClear) return;
    const t = setTimeout(() => setConfirmClear(false), 4500);
    return () => clearTimeout(t);
  }, [confirmClear]);

  const updateMeta = (id: string, patch: { pinned?: boolean; note?: string }) => {
    setMetaMap((prev) => {
      const next: SavedMetaMap = {
        ...prev,
        [id]: { ...prev[id], ...patch },
      };
      if (!next[id].pinned && !next[id].note?.trim()) {
        delete next[id];
      }
      writeSavedMeta(userEmail, next);
      return next;
    });
  };

  const handleRemoveOne = (f: Formasi) => {
    setUndoIds([f.id]);
    setUndoLabel(prettyJabatan(f.jabatan.nama));
    removeManySaved([f.id]);
  };

  const handleClear = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setUndoIds([...saved]);
    setUndoLabel("");
    setConfirmClear(false);
    clearSaved();
  };

  const handleUndo = () => {
    if (!undoIds?.length) return;
    addManySaved(undoIds);
    setUndoIds(null);
    setUndoLabel("");
  };

  useEffect(() => {
    if (!ready && !hasSharedIds) return;
    setLoadError(false);
    if (!idsKey) {
      setItems([]);
      setInstansiStats({});
      setFetchedKey("");
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    fetch(`/api/formasi?ids=${encodeURIComponent(idsKey)}&stats=1`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((j: { data?: Formasi[]; pelamarUpdatedLabel?: string | null; instansiStats?: Record<string, InstansiCompareStat> }) => {
        setItems(j.data ?? []);
        setInstansiStats(j.instansiStats ?? {});
        setPelamarUpdatedLabel(j.pelamarUpdatedLabel ?? null);
        setFetchedKey(idsKey);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setItems([]);
        setInstansiStats({});
        setLoadError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => {
      controller.abort();
    };
  }, [idsKey, ready, hasSharedIds, retryKey]);

  const shareLink = async () => {
    if (!ids.length) return;
    const url = `${window.location.origin}/tersimpan?ids=${encodeURIComponent(ids.join(","))}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* abaikan */
    }
  };

  const instansiOptions = useMemo(() => {
    const map = new Map<string, { slug: string; nama: string; count: number }>();
    for (const f of items) {
      const cur = map.get(f.instansi.slug);
      if (cur) cur.count += 1;
      else map.set(f.instansi.slug, { slug: f.instansi.slug, nama: f.instansi.nama, count: 1 });
    }
    return [...map.values()].sort((a, b) => b.count - a.count || a.nama.localeCompare(b.nama));
  }, [items]);

  const activeAgency = instansiOptions.some(opt => opt.slug === filterInstansi) ? filterInstansi : "all";
  const displayedItems = useMemo(() => {
    const base = activeAgency === "all" ? items : items.filter((f) => f.instansi.slug === activeAgency);
    const savedOrder = new Map(ids.map((id, i) => [id, i]));
    return [...base].sort((a, b) => {
      // Pin Prioritas selalu mengapung di paling atas
      const pinDiff = (metaMap[b.id]?.pinned ? 1 : 0) - (metaMap[a.id]?.pinned ? 1 : 0);
      if (pinDiff !== 0) return pinDiff;

      switch (sortBy) {
        case "kuota":
          return b.jumlah - a.jumlah;
        case "gaji":
          return (b.gaji.max ?? b.gaji.min ?? 0) - (a.gaji.max ?? a.gaji.min ?? 0);
        case "rasio": {
          const ra = instansiStats[a.instansi.slug]?.rasio ?? 999999;
          const rb = instansiStats[b.instansi.slug]?.rasio ?? 999999;
          return ra - rb;
        }
        case "prodi":
          return (a.prodi.length || 999) - (b.prodi.length || 999);
        default:
          return (savedOrder.get(a.id) ?? 0) - (savedOrder.get(b.id) ?? 0);
      }
    });
  }, [items, activeAgency, sortBy, metaMap, instansiStats, ids]);

  const compareSet = useMemo(() => new Set(compare), [compare]);
  const selectedInSaved = useMemo(
    () => items.filter((f) => compareSet.has(f.id)).map((f) => f.id),
    [items, compareSet],
  );

  const compareHref =
    !hasSharedIds && selectedInSaved.length >= 2
      ? "/dashboard?tab=bandingkan"
      : displayedItems.length >= 2
        ? `/dashboard?tab=bandingkan&ids=${encodeURIComponent(displayedItems.slice(0, MAX_COMPARE).map((f) => f.id).join(","))}`
        : "/dashboard?tab=bandingkan";

  const totalKuota = items.reduce((a, f) => a + f.jumlah, 0);
  const instansiCount = instansiOptions.length;
  const gajiTop = items.reduce((a, f) => Math.max(a, f.gaji.max ?? f.gaji.min ?? 0), 0);
  const returnedIds = new Set(items.map((f) => f.id));
  const missingIds = !loading && fetchedKey === idsKey && idsKey ? ids.filter((id) => !returnedIds.has(id)) : [];
  const changedKuotaItems = items.filter((f) => f.riwayatKuota.length > 0);

  return (
    <div className={embedded ? "space-y-4" : "container-page space-y-6 pb-24 pt-6 sm:pt-8"}>
      {!embedded || items.length > 0 ? (
        <header
          className={`flex flex-wrap items-center justify-between gap-3 ${
            embedded ? "rounded-[20px] bg-white p-3 sm:p-4" : "border-b border-slate-100 pb-5"
          }`}
        >
          <div>
            {!embedded ? (
              <>
                <Breadcrumbs items={[{ label: "Tersimpan" }]} />
                <h1 className="mt-2 text-xl font-semibold tracking-[-0.03em] text-ink sm:text-[24px]">
                  {hasSharedIds ? "Shortlist Dibagikan" : "Formasi Tersimpan"}
                </h1>
              </>
            ) : null}
            {items.length > 0 ? (
              <p className={`${embedded ? "" : "mt-1 "}text-[13px] leading-6 text-slate-600`}>
                <span className="font-semibold text-ink tabular-nums">{num(items.length)}</span> formasi ·{" "}
                <span className="font-semibold text-maroon-600 tabular-nums">{num(totalKuota)}</span> kuota ·{" "}
                <span className="font-semibold text-ink tabular-nums">{num(instansiCount)}</span> instansi
                {gajiTop > 0 && (
                  <>
                    {" "}· Gaji tertinggi <span className="font-semibold text-ink tabular-nums">{gajiRange(null, gajiTop)}</span>
                  </>
                )}
              </p>
            ) : null}
          </div>

          <FormasiActions more={<>
            {items.length > 0 && <>
                <button
                  type="button"
                  onClick={() =>
                    exportTersimpanPdf({
                      items: displayedItems,
                      stats: instansiStats,
                      metaMap,
                      pelamarUpdatedLabel,
                    })
                  }
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-[12.5px] font-semibold text-slate-900 shadow-[0_1px_4px_rgba(15,23,42,0.04)] ring-1 ring-slate-200/90 transition-colors hover:bg-maroon-50/60 hover:text-maroon-600 hover:ring-maroon-600/30"
                >
                  <FileDown aria-hidden className="size-3.5 text-maroon-600" />
                  Unduh PDF
                </button>
                <button
                  type="button"
                  onClick={shareLink}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-[12.5px] font-medium text-ink shadow-[0_1px_4px_rgba(15,23,42,0.04)] ring-1 ring-slate-200/80 transition-colors hover:bg-slate-100"
                >
                  {copied ? <Check aria-hidden className="size-3.5 text-emerald-600" /> : <Link2 aria-hidden className="size-3.5" />}
                  {copied ? "Tersalin" : "Bagikan"}
                </button>
                {!hasSharedIds && (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-maroon-50 px-3.5 text-[12.5px] font-medium text-maroon-600 transition-colors hover:bg-maroon-100"
                    aria-label={confirmClear ? "Konfirmasi hapus semua formasi tersimpan" : "Hapus semua formasi tersimpan"}
                  >
                    <Trash2 aria-hidden className="size-3.5" />
                    <span>{confirmClear ? "Yakin hapus semua?" : "Hapus semua"}</span>
                  </button>
                )}
            </>}
          </>}>
            {items.length > 0 ? (
              <>
                {hasSharedIds && (
                  <button
                    type="button"
                    onClick={() => addManySaved(items.map((f) => f.id))}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-maroon-600 px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-maroon-700"
                  >
                    <Bookmark aria-hidden className="size-3.5" />
                    Simpan Semua
                  </button>
                )}
                {(displayedItems.length >= 2 || selectedInSaved.length >= 2) && (
                  <Link
                    href={compareHref}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-maroon-600 px-4 text-[12.5px] font-semibold text-white shadow-[0_8px_20px_-10px_rgba(166,51,60,0.6)] transition-colors hover:bg-maroon-700"
                  >
                    <Scale aria-hidden className="size-3.5" />
                    {!hasSharedIds && selectedInSaved.length >= 2
                      ? `Bandingkan (${selectedInSaved.length})`
                      : `Bandingkan (${Math.min(MAX_COMPARE, displayedItems.length)})`}
                  </Link>
                )}
                {!hasSharedIds && <Link href="/cari" className="inline-flex h-9 items-center gap-1 bg-maroon-50 px-3 text-[13px] font-semibold text-maroon-600">Cari formasi</Link>}
              </>
            ) : <Link href="/cari" className="inline-flex h-11 items-center bg-maroon-600 px-4 text-sm text-white">Cari formasi</Link>}
          </FormasiActions>
        </header>
      ) : null}

      <div className="space-y-4">
        {undoIds && undoIds.length > 0 && !hasSharedIds && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-slate-50 px-4 py-3 text-[13px] text-ink"
          >
            <span>
              {undoIds.length === 1 && undoLabel ? (
                <>
                  <strong className="font-semibold">{undoLabel}</strong> dihapus dari daftar tersimpan.
                </>
              ) : (
                <>
                  <strong className="font-semibold tabular-nums">{num(undoIds.length)}</strong> formasi dihapus dari daftar tersimpan.
                </>
              )}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleUndo}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-maroon-600 px-3.5 text-[12px] font-medium text-white transition-colors hover:bg-maroon-700"
              >
                <RotateCcw aria-hidden className="size-3.5" />
                Batalkan (Undo)
              </button>
              <button
                type="button"
                onClick={() => setUndoIds(null)}
                className="rounded-full px-2.5 py-1 text-[12px] text-muted hover:text-ink"
              >
                Tutup
              </button>
            </div>
          </div>
        )}

        {missingIds.length > 0 && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-[13px] text-amber-950"
          >
            <span className="flex items-center gap-2">
              <AlertTriangle aria-hidden className="size-4 shrink-0 text-amber-600" />
              <span>
                <strong className="font-semibold tabular-nums">{num(missingIds.length)}</strong> formasi tersimpan sudah tidak tersedia di SSCASN BKN (kemungkinan dihapus atau diganti).
              </span>
            </span>
            {!hasSharedIds && (
              <button
                type="button"
                onClick={() => removeManySaved(missingIds)}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-amber-900 px-3.5 text-[12px] font-medium text-white transition-colors hover:bg-amber-950"
              >
                Bersihkan dari daftar
              </button>
            )}
          </div>
        )}

        {!hasSharedIds && userEmail && <RadarFormasi email={userEmail} />}

        {hasSharedIds && changedKuotaItems.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-maroon-200/80 bg-maroon-50/70 px-4 py-3 text-[12.5px] text-maroon-950">
            <RefreshCw aria-hidden className="size-3.5 shrink-0 text-maroon-700" />
            <span>
              <strong className="font-semibold tabular-nums">{num(changedKuotaItems.length)}</strong> formasi di daftarmu pernah mengalami perubahan kuota sejak pertama dirilis:{" "}
              {changedKuotaItems.slice(0, 2).map((f, i) => {
                const last = f.riwayatKuota[f.riwayatKuota.length - 1];
                return (
                  <span key={f.id}>
                    {i > 0 && ", "}
                    <Link href={`/formasi/${f.id}`} className="font-medium underline underline-offset-2 hover:text-maroon-700">
                      {f.jabatan.nama}
                    </Link>{" "}
                    <span className="tabular-nums text-maroon-800">({num(last.from)} → {num(last.to)})</span>
                  </span>
                );
              })}
              {changedKuotaItems.length > 2 && ` +${changedKuotaItems.length - 2} lainnya`}
            </span>
          </div>
        )}

        {loading && (
          <div className="overflow-hidden rounded-[18px] bg-white shadow-[0_10px_30px_-22px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04]">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex gap-4 border-b border-slate-100 px-5 py-4 last:border-b-0">
                <div className="skeleton size-11 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <div className="skeleton h-4 w-1/2" />
                  <div className="skeleton h-3 w-3/4" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && loadError && (
          <section role="alert" className="rounded-[18px] bg-white px-5 py-8 text-center shadow-[0_10px_30px_-22px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04]">
            <span className="mx-auto inline-flex size-12 items-center justify-center rounded-2xl bg-maroon-50 text-maroon-600">
              <CloudOff aria-hidden className="size-5.5" />
            </span>
            <h2 className="mt-3.5 text-[16px] font-semibold tracking-[-0.015em] text-slate-900">Gagal memuat formasi</h2>
            <p className="mx-auto mt-1 max-w-md text-[13px] text-slate-500">
              Daftar pilihanmu tetap aman. Periksa koneksi internet, lalu coba lagi.
            </p>
            <button
              type="button"
              onClick={() => setRetryKey((k) => k + 1)}
              className="mt-5 inline-flex h-11 items-center gap-1.5 rounded-xl bg-maroon-600 px-5 text-[13px] font-medium text-white transition-colors hover:bg-maroon-700"
            >
              <RotateCcw aria-hidden className="size-3.5" /> Coba lagi
            </button>
          </section>
        )}

        {!loading && !loadError && (ready || hasSharedIds) && items.length === 0 && (
          <section className="rounded-[18px] bg-white px-5 py-8 text-center shadow-[0_10px_30px_-22px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04]">
            <span className="mx-auto inline-flex size-12 items-center justify-center rounded-2xl bg-maroon-50 text-maroon-600">
              <Bookmark aria-hidden className="size-5.5" />
            </span>
            <h2 className="mt-3.5 text-[16px] font-semibold tracking-[-0.015em] text-slate-900">
              Belum ada formasi tersimpan
            </h2>
            <p className="mx-auto mt-1 max-w-md text-[13px] text-slate-500">
              Ketuk ikon simpan pada kartu hasil pencarian atau halaman detail formasi untuk menyimpannya di sini.
            </p>
            <Link
              href="/cari"
              className="mt-5 inline-flex h-11 items-center gap-1.5 rounded-xl bg-maroon-600 px-5 text-[13px] font-medium text-white shadow-[0_10px_22px_-12px_rgba(166,51,60,0.65)] transition-all hover:-translate-y-0.5 hover:bg-maroon-700"
            >
              Cari Formasi <ArrowRight aria-hidden className="size-3.5" />
            </Link>
          </section>
        )}

        {!loading && items.length > 0 && (
          <section className="space-y-4">
            <div className="overflow-hidden rounded-[18px] bg-white shadow-[0_10px_30px_-22px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04]">
              {/* Toolbar: Judul + Sortir + Filter Instansi */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-3 py-4 sm:px-5">
                <div className="flex items-center gap-3">
                  <h2 className="text-[14.5px] font-semibold tracking-[-0.015em] text-slate-900">
                    {num(displayedItems.length)} kandidat formasi
                  </h2>
                  {compare.length > 0 && !hasSharedIds && (
                    <Link
                      href="/dashboard?tab=bandingkan"
                      className="group inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11.5px] font-medium text-slate-900 transition-colors hover:bg-maroon-50 hover:text-maroon-600"
                    >
                      <span className="font-bold tabular-nums">{compare.length}</span> di Bandingkan
                      <ChevronRight aria-hidden className="size-3 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  )}
                </div>

                {items.length >= 2 && (
                  <div className="grid w-full gap-2 min-[420px]:grid-cols-2 sm:flex sm:w-auto sm:flex-wrap">
                    {instansiOptions.length >= 2 && (
                      <select
                        aria-label="Filter instansi"
                        value={activeAgency}
                        onChange={(e) => setFilterInstansi(e.target.value)}
                        className="h-11 min-w-0 w-full sm:w-auto sm:max-w-[230px] rounded-xl border border-slate-200 bg-white px-2.5 text-[12px] font-medium text-ink focus:border-slate-900 focus:outline-none"
                      >
                        <option value="all">Semua Instansi ({instansiOptions.length})</option>
                        {instansiOptions.map((opt) => (
                          <option key={opt.slug} value={opt.slug}>
                            {opt.nama} ({opt.count})
                          </option>
                        ))}
                      </select>
                    )}

                    <label className="inline-flex h-11 min-w-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-[12px] font-medium text-ink">
                      <ArrowUpDown aria-hidden className="size-3.5 shrink-0 text-maroon-600" />
                      <select
                        aria-label="Urutkan formasi tersimpan"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as SavedSort)}
                        className="min-w-0 flex-1 self-stretch bg-transparent text-[12px] font-medium text-ink focus:outline-none"
                      >
                        <option value="saved">Terbaru disimpan</option>
                        <option value="kuota">Kuota terbanyak</option>
                        <option value="rasio">Rasio BKN terlonggar</option>
                        <option value="prodi">Jurusan tersempit</option>
                        <option value="gaji">Gaji tertinggi</option>
                      </select>
                    </label>
                  </div>
                )}
              </div>

              {/* Daftar Baris Kandidat Tersimpan */}
              <div className="divide-y divide-slate-100">
                {displayedItems.map((f) => {
                  const st = instansiStats[f.instansi.slug];
                  const tier = rasioTier(st?.rasio ?? null);
                  const isCompared = compareSet.has(f.id);
                  const compareFull = !isCompared && compare.length >= MAX_COMPARE;
                  const meta = metaMap[f.id];
                  const isPinned = Boolean(meta?.pinned);
                  const isEditingNote = editingNoteId === f.id;

                  return (
                    <article
                      key={f.id}
                      className={`px-3 py-4 sm:px-5 sm:py-5 transition-colors hover:bg-maroon-50 [overflow-wrap:anywhere] ${
                        isPinned ? "bg-[#FFFBEB]/45" : ""
                      }`}
                    >
                      <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
                        {/* Kiri: Logo + Judul + Meta */}
                        <div className="flex min-w-0 flex-1 items-start gap-3 max-sm:relative">
                          <div className="mt-0.5 shrink-0 max-sm:absolute max-sm:left-0">
                            <InstansiLogo
                              nama={f.instansi.nama}
                              logo={f.instansi.logo}
                              singkatan={f.instansi.singkatan}
                              size={40}
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5 max-sm:pl-13">
                              {isPinned && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10.5px] font-bold text-amber-800">
                                  <Star aria-hidden className="size-2.5 fill-amber-500 text-amber-500" />
                                  Prioritas
                                </span>
                              )}
                              <span className="text-[12px] font-medium text-slate-500">{f.instansi.nama}</span>
                              <span className="text-slate-300">·</span>
                              <span className="text-[11.5px] text-slate-500">{titleCase(f.jenisFormasi)}</span>
                            </div>

                            <Link
                              href={`/formasi/${f.id}`}
                              className="mt-1 block text-base max-sm:pl-13 font-semibold leading-snug tracking-[-0.015em] text-slate-900 transition-colors hover:text-maroon-600"
                            >
                              {prettyJabatan(f.jabatan.nama)}
                            </Link>

                            {/* Baris Metrik Cepat: Kuota & 3x SKB, Rasio BKN, Gaji, Lokasi */}
                            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] max-sm:rounded-xl max-sm:bg-surface max-sm:p-3 text-slate-600">
                              <span className="inline-flex items-center gap-1 font-semibold text-slate-900 tabular-nums">
                                <Users aria-hidden className="size-3.5 text-maroon-600" />
                                {num(f.jumlah)} kuota
                                <span className="font-normal text-slate-500">(SKB {num(f.jumlah * 3)} besar)</span>
                              </span>

                              {st && st.rasio !== null && (
                                <span className="inline-flex items-center gap-1.5">
                                  <BarChart3 aria-hidden className="size-3.5 shrink-0 text-maroon-600" />
                                  <span className="font-semibold text-slate-900 tabular-nums">
                                    {fmtRasio(st.rasio)}
                                  </span>
                                  <span
                                    className="rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold"
                                    style={{ backgroundColor: tier.badgeBg, color: tier.badgeText }}
                                  >
                                    {tier.label}
                                  </span>
                                </span>
                              )}

                              {gajiRange(f.gaji.min, f.gaji.max) && (
                                <span className="inline-flex items-center gap-1 tabular-nums">
                                  <Wallet aria-hidden className="size-3.5 shrink-0 text-maroon-600" />
                                  {gajiRange(f.gaji.min, f.gaji.max)}
                                </span>
                              )}

                              <span className="inline-flex items-start gap-1 text-slate-500">
                                <MapPin aria-hidden className="size-3.5 shrink-0 text-maroon-600" />
                                <span className="min-w-0 [overflow-wrap:anywhere]">{lokasiLabel(f.lokasi.nama, f.instansi.nama)}</span>
                              </span>
                            </div>

                            {/* Catatan Pribadi */}
                            {!hasSharedIds && (
                              <div className="mt-2">
                                {isEditingNote ? (
                                  <form
                                    onSubmit={(e) => {
                                      e.preventDefault();
                                      updateMeta(f.id, { note: noteDraft.trim() });
                                      setEditingNoteId(null);
                                    }}
                                    className="flex flex-wrap items-center gap-1.5"
                                  >
                                    <input
                                      type="text"
                                      maxLength={120}
                                      autoFocus
                                      value={noteDraft}
                                      onChange={(e) => setNoteDraft(e.target.value)}
                                      placeholder="Tulis catatan singkat (mis. homebase, cek TOEFL)..."
                                      className="h-11 min-w-0 basis-full sm:flex-1 max-sm:text-base rounded-lg border border-slate-300 bg-white px-2.5 text-[12px] text-slate-900 focus:border-slate-900 focus:outline-none sm:max-w-md"
                                    />
                                    <button
                                      type="submit"
                                      className="inline-flex h-11 items-center rounded-lg bg-maroon-600 px-3 text-[11.5px] font-semibold text-white hover:bg-maroon-700"
                                    >
                                      Simpan
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingNoteId(null)}
                                      className="inline-flex h-11 items-center rounded-lg px-2 text-[11.5px] text-slate-500 hover:text-ink"
                                    >
                                      Batal
                                    </button>
                                  </form>
                                ) : meta?.note ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingNoteId(f.id);
                                      setNoteDraft(meta.note ?? "");
                                    }}
                                    className="inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-lg bg-slate-100/90 text-left [overflow-wrap:anywhere] px-2.5 py-1 text-[11.5px] text-slate-700 transition-colors hover:bg-slate-200/70"
                                  >
                                    <StickyNote aria-hidden className="size-3 text-amber-600" />
                                    <span>{meta.note}</span>
                                    <Pencil aria-hidden className="size-2.5 text-slate-400" />
                                  </button>
                                ) : null}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Kanan: Aksi per baris (Pin, Catatan, Bandingkan, Hapus/Unsave) */}
                        <div className="flex flex-wrap items-center gap-1.5 xl:shrink-0 xl:justify-end [&>button]:min-h-11 [&>button]:min-w-11 [&>button]:justify-center max-sm:[&>button]:px-1 max-sm:[&>button]:flex-auto">
                          {!hasSharedIds && (
                            <>
                              <button
                                type="button"
                                onClick={() => updateMeta(f.id, { pinned: !isPinned })}
                                title={isPinned ? "Lepas pin Prioritas" : "Pin sebagai Prioritas"}
                                aria-label={isPinned ? "Lepas pin Prioritas" : "Pin sebagai Prioritas"}
                                className={`inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-[11.5px] font-medium transition-colors ${
                                  isPinned
                                    ? "bg-amber-100 text-amber-800 hover:bg-amber-200/80"
                                    : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/80 hover:text-ink"
                                }`}
                              >
                                <Star aria-hidden className={`size-3.5 ${isPinned ? "fill-amber-500 text-amber-500" : ""}`} />
                                <span className="hidden lg:inline">{isPinned ? "Prioritas" : "Pin"}</span>
                              </button>

                              {!meta?.note && !isEditingNote && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingNoteId(f.id);
                                    setNoteDraft("");
                                  }}
                                  title="Tambah catatan pribadi"
                                  aria-label="Tambah catatan pribadi"
                                  className="inline-flex h-8 items-center gap-1 rounded-xl bg-slate-100/80 px-2.5 text-[11.5px] font-medium text-slate-600 transition-colors hover:bg-slate-200/80 hover:text-ink"
                                >
                                  <StickyNote aria-hidden className="size-3.5" />
                                  <span className="hidden xl:inline">Catatan</span>
                                </button>
                              )}

                              <button
                                type="button"
                                aria-pressed={isCompared}
                                title={compareFull ? "Maksimal 4 formasi" : undefined}
                                disabled={compareFull}
                                onClick={() => toggleCompare(f.id)}
                                className={`inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-[11.5px] font-semibold transition-colors disabled:opacity-45 ${
                                  isCompared
                                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100"
                                    : "bg-white text-slate-700 ring-1 ring-slate-200/90 hover:bg-maroon-50/60 hover:text-maroon-600 hover:ring-maroon-600/30"
                                }`}
                              >
                                {isCompared ? (
                                  <Check aria-hidden className="size-3.5 text-emerald-600" />
                                ) : (
                                  <Scale aria-hidden className="size-3.5 shrink-0 text-maroon-600" />
                                )}
                                <span>{isCompared ? "Terpilih" : compareFull ? "Penuh" : "Bandingkan"}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleRemoveOne(f)}
                                aria-label={`Hapus ${prettyJabatan(f.jabatan.nama)} dari tersimpan`}
                                title="Hapus dari tersimpan"
                                className="inline-flex h-8 items-center gap-1 rounded-xl bg-maroon-50 px-2.5 text-[11.5px] font-medium text-maroon-600 transition-colors hover:bg-maroon-100"
                              >
                                <Trash2 aria-hidden className="size-3.5" />
                                <span className="hidden sm:inline">Hapus</span>
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
