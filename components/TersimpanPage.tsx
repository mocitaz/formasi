"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Bookmark, Check, Link2, Scale, Trash2 } from "lucide-react";
import { FormasiCard } from "./FormasiCard";
import { toCard } from "@/lib/card";
import { useShortlist } from "@/lib/shortlist";
import { num } from "@/lib/format";
import type { Formasi } from "@/lib/types";

export function TersimpanPage() {
  const sp = useSearchParams();
  const sharedParam = sp.get("ids");
  const sharedIds = sharedParam ? sharedParam.split(",").map((s) => s.trim()).filter(Boolean) : null;
  const { ready, saved, addManySaved, clearSaved, toggleCompare, compare } = useShortlist();

  const ids = sharedIds ?? saved;
  const idsKey = ids.join(",");

  const [items, setItems] = useState<Formasi[]>([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!ready && !sharedIds) return;
    if (!idsKey) {
      setItems([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetch(`/api/formasi?ids=${encodeURIComponent(idsKey)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((j: { data: Formasi[] }) => {
        if (!cancelled) setItems(j.data ?? []);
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

  return (
    <div className="container-page py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">
            {sharedIds ? "Shortlist formasi dibagikan" : "Formasi tersimpan"}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {sharedIds
              ? `${num(items.length)} formasi dalam tautan shortlist ini.`
              : "Tersimpan otomatis di browser ini tanpa login. Gunakan untuk menyaring pilihan sebelum mendaftar di SSCASN."}
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {sharedIds && (
              <button
                type="button"
                onClick={() => addManySaved(items.map((f) => f.id))}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#B91C1C] px-3 font-medium text-white hover:bg-[#991B1B]"
              >
                <Bookmark aria-hidden className="size-4" />
                Simpan semua ke daftar saya
              </button>
            )}
            {items.length >= 2 && (
              <Link
                href={compareHref}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-ink bg-ink px-3 font-medium text-white hover:bg-ink/90"
              >
                <Scale aria-hidden className="size-4" />
                Bandingkan ({Math.min(4, items.length)})
              </Link>
            )}
            <button
              type="button"
              onClick={shareLink}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 font-medium text-ink hover:border-ink/40"
            >
              {copied ? <Check aria-hidden className="size-4 text-success" /> : <Link2 aria-hidden className="size-4" />}
              {copied ? "Link tersalin" : "Bagikan shortlist"}
            </button>
            {!sharedIds && (
              <button
                type="button"
                onClick={clearSaved}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-muted hover:border-accent hover:text-accent"
              >
                <Trash2 aria-hidden className="size-4" />
                Hapus semua
              </button>
            )}
          </div>
        )}
      </div>

      {loading && <p className="mt-8 text-sm text-muted">Memuat formasi tersimpan…</p>}

      {!loading && ready && items.length === 0 && (
        <div className="mt-8 rounded-lg border border-line bg-surface/50 p-8 text-center">
          <Bookmark aria-hidden className="mx-auto size-7 text-muted" />
          <p className="mt-3 text-base font-medium text-ink">Belum ada formasi tersimpan</p>
          <p className="mt-1 text-sm text-muted">Klik ikon bookmark di daftar pencarian atau halaman detail untuk menyimpan kandidat formasi Anda.</p>
          <Link href="/cari" className="mt-5 inline-flex h-10 items-center rounded-lg bg-[#B91C1C] px-4 text-sm font-medium text-white hover:bg-[#991B1B]">
            Cari formasi
          </Link>
        </div>
      )}

      {!loading && items.length > 0 && (
        <div className="mt-6 border-t border-line">
          {items.map((f) => (
            <FormasiCard key={f.id} f={toCard(f)} />
          ))}
        </div>
      )}

      {compare.length > 0 && !sharedIds && (
        <p className="mt-6 text-xs text-muted">
          Tip: Anda juga memiliki <span className="num font-medium text-ink">{compare.length}</span> formasi di daftar{" "}
          <Link href="/bandingkan" className="underline underline-offset-2 hover:text-ink">
            Bandingkan
          </Link>
          .
          <button type="button" onClick={() => items[0] && toggleCompare(items[0].id)} className="sr-only">
            Bandingkan
          </button>
        </p>
      )}
    </div>
  );
}
