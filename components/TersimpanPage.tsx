"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, ArrowRight, Bookmark, Check, ChevronRight, Link2, RefreshCw, RotateCcw, Scale, Trash2 } from "lucide-react";
import { EmptyPanel, PageHead, headBtn } from "./PageHead";
import { FormasiCard } from "./FormasiCard";
import { toCard } from "@/lib/card";
import { useShortlist } from "@/lib/shortlist";
import { gajiRange, num } from "@/lib/format";
import type { Formasi } from "@/lib/types";

export function TersimpanPage() {
  const sp = useSearchParams();
  const sharedParam = sp.get("ids");
  const sharedIds = sharedParam ? sharedParam.split(",").map((s) => s.trim()).filter(Boolean) : null;
  const { ready, saved, addManySaved, removeManySaved, clearSaved, toggleCompare, compare } = useShortlist();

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

  const compareHref = items.length >= 2 ? `/bandingkan?ids=${encodeURIComponent(items.slice(0, 4).map((f) => f.id).join(","))}` : "/bandingkan";
  const totalKuota = items.reduce((a, f) => a + f.jumlah, 0);
  const instansiCount = new Set(items.map((f) => f.instansi.slug)).size;
  const gajiTop = items.reduce((a, f) => Math.max(a, f.gaji.max ?? f.gaji.min ?? 0), 0);
  const returnedIds = new Set(items.map((f) => f.id));
  const missingIds = !loading && fetchedKey === idsKey && idsKey ? ids.filter((id) => !returnedIds.has(id)) : [];
  const changedKuotaItems = items.filter((f) => f.riwayatKuota.length > 0);

  return (
    <div className="container-page pb-20 pt-6 sm:pt-8">
      <PageHead
        crumb="Tersimpan"
        eyebrow={sharedIds ? "Shortlist dibagikan" : "Shortlist pribadi · tanpa login"}
        title={sharedIds ? "Shortlist formasi dibagikan" : "Formasi tersimpan"}
        desc={
          sharedIds
            ? `${num(items.length)} formasi dalam tautan shortlist ini. Simpan ke daftarmu untuk dibandingkan.`
            : "Tersimpan otomatis di browser ini. Saring kandidatmu, bandingkan, lalu daftar di SSCASN."
        }
        actions={
          items.length > 0 && (
            <>
              {sharedIds && (
                <button type="button" onClick={() => addManySaved(items.map((f) => f.id))} className={headBtn("primary")}>
                  <Bookmark aria-hidden className="size-4" />
                  Simpan semua
                </button>
              )}
              {items.length >= 2 && (
                <Link href={compareHref} className={headBtn("dark")}>
                  <Scale aria-hidden className="size-4" />
                  Bandingkan {Math.min(4, items.length)}
                </Link>
              )}
              <button type="button" onClick={shareLink} className={headBtn()}>
                {copied ? <Check aria-hidden className="size-4 text-success" /> : <Link2 aria-hidden className="size-4" />}
                {copied ? "Tersalin" : "Bagikan"}
              </button>
              {!sharedIds && (
                <button
                  type="button"
                  onClick={handleClear}
                  className={headBtn("danger")}
                  aria-label={confirmClear ? "Konfirmasi hapus semua formasi tersimpan" : "Hapus semua formasi tersimpan"}
                >
                  <Trash2 aria-hidden className="size-4" />
                  <span className={confirmClear ? "inline" : "hidden sm:inline"}>{confirmClear ? "Yakin hapus semua?" : "Hapus semua"}</span>
                </button>
              )}
            </>
          )
        }
        stats={
          items.length > 0
            ? [
                { k: "Formasi", v: num(items.length) },
                { k: "Total kuota", v: num(totalKuota), tone: "red" },
                { k: "Instansi", v: num(instansiCount) },
                { k: "Gaji tertinggi", v: gajiRange(null, gajiTop || null) ?? "–", tone: "green" },
              ]
            : undefined
        }
      />

      <div className="mt-6">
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

        {changedKuotaItems.length > 0 && (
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
          <div className="rounded-[24px] bg-[#F5F5F7] p-3">
            <div className="overflow-hidden rounded-2xl bg-white">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex gap-4 border-b border-[#F0F0F3] px-5 py-4 last:border-b-0">
                  <div className="skeleton size-11 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <div className="skeleton h-4 w-1/2" />
                    <div className="skeleton h-3 w-3/4" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {!loading && ready && items.length === 0 && (
          <EmptyPanel
            icon={<Bookmark aria-hidden className="size-5" />}
            title="Belum ada formasi tersimpan"
            desc="Klik ikon bookmark di hasil pencarian atau halaman detail untuk menyimpan kandidat formasimu di sini."
            cta={
              <Link href="/cari" className={headBtn("primary")}>
                Cari formasi
                <ArrowRight aria-hidden className="size-4" />
              </Link>
            }
          />
        )}

        {!loading && items.length > 0 && (
          <section className="rounded-[24px] bg-[#F5F5F7] p-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2 px-2 pb-2.5 pt-1">
              <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-ink">{num(items.length)} kandidat formasi</h2>
              {compare.length > 0 && !sharedIds ? (
                <Link href="/bandingkan" className="group inline-flex items-center gap-1 text-[12px] text-muted hover:text-ink">
                  <span className="font-semibold text-ink tabular-nums">{compare.length}</span> di daftar Bandingkan
                  <ChevronRight aria-hidden className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              ) : (
                <span className="text-[12px] text-muted">Urut sesuai waktu disimpan</span>
              )}
            </div>
            <div className="overflow-hidden rounded-2xl bg-white">
              {items.map((f) => (
                <FormasiCard key={f.id} inset f={toCard(f)} />
              ))}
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
