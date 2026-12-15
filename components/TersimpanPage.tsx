"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, ArrowRight, Bookmark, Check, ChevronRight, Link2, RefreshCw, RotateCcw, Scale, Trash2 } from "lucide-react";
import { RadarFormasi } from "./RadarFormasi";
import { Breadcrumbs } from "./ui";
import { FormasiCard } from "./FormasiCard";
import { toCard } from "@/lib/card";
import { useShortlist } from "@/lib/shortlist";
import { gajiRange, num } from "@/lib/format";
import type { Formasi } from "@/lib/types";

export function TersimpanPage({
  embedded = false,
  userEmail,
}: {
  embedded?: boolean;
  userEmail?: string;
} = {}) {
  const sp = useSearchParams();
  const sharedParam = sp.get("ids");
  const sharedIds = sharedParam ? sharedParam.split(",").map((s) => s.trim()).filter(Boolean) : null;
  const { ready, saved, addManySaved, removeManySaved, clearSaved, toggleCompare, compare } = useShortlist(userEmail);

  const ids = sharedIds ?? saved;
  const idsKey = ids.join(",");

  const [items, setItems] = useState<Formasi[]>([]);
  const [fetchedKey, setFetchedKey] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [undoIds, setUndoIds] = useState<string[] | null>(null);

  useEffect(() => {
    if (!confirmClear) return;
    const t = setTimeout(() => setConfirmClear(false), 4500);
    return () => clearTimeout(t);
  }, [confirmClear]);

  const handleClear = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setUndoIds([...saved]);
    setConfirmClear(false);
    clearSaved();
  };

  const handleUndo = () => {
    if (!undoIds?.length) return;
    addManySaved(undoIds);
    setUndoIds(null);
  };

  useEffect(() => {
    if (!ready && !sharedIds) return;
    if (!idsKey) {
      setItems([]);
      setFetchedKey("");
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetch(`/api/formasi?ids=${encodeURIComponent(idsKey)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((j: { data: Formasi[] }) => {
        if (!cancelled) {
          setItems(j.data ?? []);
          setFetchedKey(idsKey);
        }
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [idsKey, ready, sharedIds]);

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

  const compareHref =
    items.length >= 2
      ? `/dashboard?tab=bandingkan&ids=${encodeURIComponent(items.slice(0, 4).map((f) => f.id).join(","))}`
      : "/dashboard?tab=bandingkan";
  const totalKuota = items.reduce((a, f) => a + f.jumlah, 0);
  const instansiCount = new Set(items.map((f) => f.instansi.slug)).size;
  const gajiTop = items.reduce((a, f) => Math.max(a, f.gaji.max ?? f.gaji.min ?? 0), 0);
  const returnedIds = new Set(items.map((f) => f.id));
  const missingIds = !loading && fetchedKey === idsKey && idsKey ? ids.filter((id) => !returnedIds.has(id)) : [];
  const changedKuotaItems = items.filter((f) => f.riwayatKuota.length > 0);

  return (
    <div className={embedded ? "space-y-4" : "container-page space-y-6 pb-24 pt-6 sm:pt-8"}>
      {(!embedded || items.length > 0) ? (
        <header
          className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${
            embedded ? "px-1" : "border-b border-[#F0F0F3] pb-5"
          }`}
        >
          <div>
            {!embedded ? (
              <>
                <Breadcrumbs items={[{ label: "Tersimpan" }]} />
                <h1 className="mt-2 text-[24px] font-semibold tracking-[-0.03em] text-ink sm:text-[28px]">
                  {sharedIds ? "Shortlist Dibagikan" : "Formasi Tersimpan"}
                </h1>
              </>
            ) : null}
            {items.length > 0 ? (
              <p className={`${embedded ? "" : "mt-1 "}text-[13px] text-muted`}>
                <span className="font-semibold text-ink tabular-nums">{num(items.length)}</span> formasi ·{" "}
                <span className="font-semibold text-[#DC2626] tabular-nums">{num(totalKuota)}</span> kuota ·{" "}
                <span className="font-semibold text-ink tabular-nums">{num(instansiCount)}</span> instansi
                {gajiTop > 0 && (
                  <>
                    {" "}· Gaji maks <span className="font-semibold text-ink tabular-nums">{gajiRange(null, gajiTop)}</span>
                  </>
                )}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {items.length > 0 ? (
              <>
                {sharedIds && (
                  <button
                    type="button"
                    onClick={() => addManySaved(items.map((f) => f.id))}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#DC2626] px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
                  >
                    <Bookmark aria-hidden className="size-3.5" />
                    Simpan Semua
                  </button>
                )}
                {items.length >= 2 && (
                  <Link
                    href={compareHref}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0F172A] px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#1E293B]"
                  >
                    <Scale aria-hidden className="size-3.5" />
                    Bandingkan ({Math.min(4, items.length)})
                  </Link>
                )}
                <button
                  type="button"
                  onClick={shareLink}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-[12.5px] font-medium text-ink shadow-[0_1px_4px_rgba(15,23,42,0.04)] transition-colors hover:bg-[#F3F5F9]"
                >
                  {copied ? <Check aria-hidden className="size-3.5 text-emerald-600" /> : <Link2 aria-hidden className="size-3.5" />}
                  {copied ? "Tersalin" : "Bagikan"}
                </button>
                {!sharedIds && (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-red-50 px-3.5 text-[12.5px] font-medium text-[#DC2626] transition-colors hover:bg-red-100"
                    aria-label={confirmClear ? "Konfirmasi hapus semua formasi tersimpan" : "Hapus semua formasi tersimpan"}
                  >
                    <Trash2 aria-hidden className="size-3.5" />
                    <span>{confirmClear ? "Yakin hapus semua?" : "Hapus semua"}</span>
                  </button>
                )}
              </>
            ) : (
              <Link
                href="/cari"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#DC2626] px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
              >
                Cari Formasi <ArrowRight aria-hidden className="size-3.5" />
              </Link>
            )}
          </div>
        </header>
      ) : null}

      <div className="space-y-4">
        {undoIds && undoIds.length > 0 && !sharedIds && (
          <div
            role="status"
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-[#FAFAFB] px-4 py-3 text-[13px] text-ink"
          >
            <span>
              <strong className="font-semibold tabular-nums">{num(undoIds.length)}</strong> formasi dihapus dari daftar tersimpan.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleUndo}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-ink px-3.5 text-[12px] font-medium text-white transition-colors hover:bg-ink/85"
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
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-[13px] text-amber-950"
          >
            <span className="flex items-center gap-2">
              <AlertTriangle aria-hidden className="size-4 shrink-0 text-amber-600" />
              <span>
                <strong className="font-semibold tabular-nums">{num(missingIds.length)}</strong> formasi tersimpan sudah tidak tersedia di SSCASN BKN (kemungkinan dihapus atau diganti).
              </span>
            </span>
            {!sharedIds && (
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

        {!sharedIds && userEmail && <RadarFormasi email={userEmail} />}

        {sharedIds && changedKuotaItems.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-sky-200/80 bg-sky-50/70 px-4 py-3 text-[12.5px] text-sky-950">
            <RefreshCw aria-hidden className="size-3.5 shrink-0 text-sky-700" />
            <span>
              <strong className="font-semibold tabular-nums">{num(changedKuotaItems.length)}</strong> formasi di daftarmu pernah mengalami perubahan kuota sejak pertama dirilis:{" "}
              {changedKuotaItems.slice(0, 2).map((f, i) => {
                const last = f.riwayatKuota[f.riwayatKuota.length - 1];
                return (
                  <span key={f.id}>
                    {i > 0 && ", "}
                    <Link href={`/formasi/${f.id}`} className="font-medium underline underline-offset-2 hover:text-sky-700">
                      {f.jabatan.nama}
                    </Link>{" "}
                    <span className="tabular-nums text-sky-800">({num(last.from)} → {num(last.to)})</span>
                  </span>
                );
              })}
              {changedKuotaItems.length > 2 && ` +${changedKuotaItems.length - 2} lainnya`}
            </span>
          </div>
        )}

        {loading && (
          <div className="overflow-hidden rounded-[24px] bg-white shadow-[0_10px_30px_-22px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04]">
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

        {!loading && ready && items.length === 0 && (
          <section className="rounded-[24px] bg-white px-6 py-12 text-center shadow-[0_10px_30px_-22px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04]">
            <span className="mx-auto inline-flex size-12 items-center justify-center rounded-2xl bg-[#FEF2F2] text-[#DC2626]">
              <Bookmark aria-hidden className="size-5.5" />
            </span>
            <h2 className="mt-3.5 text-[16px] font-semibold tracking-[-0.015em] text-[#0F172A]">
              Belum ada formasi tersimpan
            </h2>
            <p className="mx-auto mt-1 max-w-md text-[13px] text-[#64748B]">
              Klik ikon bookmark pada hasil pencarian atau halaman detail formasi untuk menyimpannya di sini.
            </p>
            <Link
              href="/cari"
              className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-full bg-[#DC2626] px-5 text-[13px] font-medium text-white shadow-[0_10px_22px_-12px_rgba(220,38,38,0.65)] transition-all hover:-translate-y-0.5 hover:bg-[#B91C1C]"
            >
              Cari Formasi <ArrowRight aria-hidden className="size-3.5" />
            </Link>
          </section>
        )}

        {!loading && items.length > 0 && (
          <section className="space-y-4">
            {/* 4 Ringkasan Stat Cards saat embedded di Dashboard */}
            {embedded ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: "Formasi Disimpan", val: num(items.length), sub: "Kandidat aktif" },
                  { label: "Total Kuota", val: num(totalKuota), sub: "Kursi tersedia" },
                  { label: "Instansi", val: num(instansiCount), sub: "Kementerian / badan" },
                  { label: "Gaji Tertinggi", val: gajiTop > 0 ? (gajiRange(null, gajiTop) ?? "–") : "–", sub: "Estimasi per bulan" },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="rounded-[20px] bg-white px-4 py-3.5 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04]"
                  >
                    <p className="text-[11.5px] font-medium text-[#64748B]">{s.label}</p>
                    <p className="mt-1 text-[20px] font-semibold leading-none tracking-[-0.025em] text-[#0F172A] tabular-nums">
                      {s.val}
                    </p>
                    <p className="mt-1.5 truncate text-[11px] text-[#94A3B8]">{s.sub}</p>
                  </div>
                ))}
              </div>
            ) : null}

            <div className="overflow-hidden rounded-[24px] bg-white shadow-[0_10px_30px_-22px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
                <h2 className="text-[14.5px] font-semibold tracking-[-0.015em] text-[#0F172A]">
                  {num(items.length)} kandidat formasi
                </h2>
                {compare.length > 0 && !sharedIds ? (
                  <Link href="/dashboard?tab=bandingkan" className="group inline-flex items-center gap-1 text-[12px] font-medium text-[#64748B] hover:text-[#DC2626]">
                    <span className="font-semibold text-[#0F172A] tabular-nums">{compare.length}</span> di daftar Bandingkan
                    <ChevronRight aria-hidden className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                ) : (
                  <span className="text-[12px] text-[#94A3B8]">Urut sesuai waktu disimpan</span>
                )}
              </div>
              <div>
                {items.map((f) => (
                  <FormasiCard key={f.id} inset f={toCard(f)} />
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
      <button type="button" onClick={() => items[0] && toggleCompare(items[0].id)} className="sr-only">
        Bandingkan
      </button>
    </div>
  );
}
