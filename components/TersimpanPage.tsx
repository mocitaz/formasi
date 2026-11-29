"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Bookmark, Check, ChevronRight, Link2, Scale, Trash2 } from "lucide-react";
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
  const totalKuota = items.reduce((a, f) => a + f.jumlah, 0);
  const instansiCount = new Set(items.map((f) => f.instansi.slug)).size;
  const gajiTop = items.reduce((a, f) => Math.max(a, f.gaji.max ?? f.gaji.min ?? 0), 0);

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
                <button type="button" onClick={clearSaved} className={headBtn("danger")} aria-label="Hapus semua formasi tersimpan">
                  <Trash2 aria-hidden className="size-4" />
                  <span className="hidden sm:inline">Hapus semua</span>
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
