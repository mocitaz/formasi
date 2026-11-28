"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, Link2, Scale, Trash2, X } from "lucide-react";
import { InstansiLogo } from "./InstansiLogo";
import { SscasnButton } from "./ui";
import { lokasiLabel } from "@/lib/card";
import { gajiRange, num, usiaRange } from "@/lib/format";
import { prettyJabatan, titleCase } from "@/lib/normalize";
import { MAX_COMPARE, useShortlist } from "@/lib/shortlist";
import { extractSyaratKritis } from "@/lib/syarat";
import type { Formasi } from "@/lib/types";

export function BandingkanPage() {
  const sp = useSearchParams();
  const sharedParam = sp.get("ids");
  const sharedIds = sharedParam ? sharedParam.split(",").map((s) => s.trim()).filter(Boolean).slice(0, MAX_COMPARE) : null;
  const { ready, compare, toggleCompare, clearCompare } = useShortlist();

  const ids = sharedIds ?? compare;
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

  const copyLink = async () => {
    if (!ids.length) return;
    const url = `${window.location.origin}/bandingkan?ids=${encodeURIComponent(ids.join(","))}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* abaikan */
    }
  };

  const maxKuota = items.length > 1 ? Math.max(...items.map((f) => f.jumlah)) : -1;
  const maxGaji = items.length > 1 ? Math.max(...items.map((f) => f.gaji.max ?? f.gaji.min ?? 0)) : -1;
  const minProdi = items.length > 1 ? Math.min(...items.map((f) => f.prodi.length || 999)) : -1;

  return (
    <div className="container-page py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">Bandingkan formasi</h1>
          <p className="mt-1 text-sm text-muted">
            Bandingkan hingga {MAX_COMPARE} formasi berdampingan untuk menentukan 1 pilihan terbaik sebelum mendaftar di SSCASN.
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <button
              type="button"
              onClick={copyLink}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 font-medium text-ink hover:border-ink/40"
            >
              {copied ? <Check aria-hidden className="size-4 text-success" /> : <Link2 aria-hidden className="size-4" />}
              {copied ? "Link tersalin" : "Salin link perbandingan"}
            </button>
            {!sharedIds && (
              <button
                type="button"
                onClick={clearCompare}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-muted hover:border-accent hover:text-accent"
              >
                <Trash2 aria-hidden className="size-4" />
                Kosongkan
              </button>
            )}
          </div>
        )}
      </div>

      {loading && <p className="mt-8 text-sm text-muted">Memuat perbandingan…</p>}

      {!loading && ready && items.length === 0 && (
        <div className="mt-8 rounded-lg border border-line bg-surface/50 p-8 text-center">
          <Scale aria-hidden className="mx-auto size-7 text-muted" />
          <p className="mt-3 text-base font-medium text-ink">Belum ada formasi untuk dibandingkan</p>
          <p className="mt-1 text-sm text-muted">Klik ikon timbangan (Bandingkan) pada 2–{MAX_COMPARE} formasi di halaman pencarian atau detail.</p>
          <Link href="/cari" className="mt-5 inline-flex h-10 items-center rounded-lg bg-[#B91C1C] px-4 text-sm font-medium text-white hover:bg-[#991B1B]">
            Pilih formasi
          </Link>
        </div>
      )}

      {!loading && items.length > 0 && (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line align-top">
                <th scope="col" className="w-40 py-3 pr-4 text-left text-xs font-normal text-muted">
                  Aspek
                </th>
                {items.map((f) => (
                  <th key={f.id} scope="col" className="min-w-[210px] border-l border-line px-4 py-3 text-left font-normal">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <InstansiLogo nama={f.instansi.nama} logo={f.instansi.logo} singkatan={f.instansi.singkatan} size={28} />
                        <span className="text-xs text-muted">{f.instansi.nama}</span>
                      </div>
                      {!sharedIds && (
                        <button
                          type="button"
                          onClick={() => toggleCompare(f.id)}
                          aria-label={`Hapus ${f.jabatan.nama} dari perbandingan`}
                          className="rounded p-1 text-muted hover:bg-surface hover:text-ink"
                        >
                          <X className="size-3.5" />
                        </button>
                      )}
                    </div>
                    <Link href={`/formasi/${f.id}`} className="mt-2 block text-base font-semibold leading-snug text-ink hover:text-[#B91C1C]">
                      {prettyJabatan(f.jabatan.nama)}
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              <tr>
                <th scope="row" className="py-3 pr-4 text-left text-xs font-normal text-muted">
                  Kuota
                </th>
                {items.map((f) => (
                  <td key={f.id} className="border-l border-line px-4 py-3">
                    <span className={`num text-lg font-semibold ${f.jumlah === maxKuota ? "text-[#B91C1C]" : "text-ink"}`}>{num(f.jumlah)}</span>
                    {f.jumlah === maxKuota && <span className="ml-2 text-[11px] font-medium text-[#B91C1C]">Terbanyak</span>}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row" className="py-3 pr-4 text-left text-xs font-normal text-muted">
                  Penghasilan / bulan
                </th>
                {items.map((f) => {
                  const topG = f.gaji.max ?? f.gaji.min ?? 0;
                  const best = topG > 0 && topG === maxGaji;
                  return (
                    <td key={f.id} className="border-l border-line px-4 py-3">
                      <span className={`num font-medium ${best ? "text-success" : "text-ink"}`}>{gajiRange(f.gaji.min, f.gaji.max) ?? "–"}</span>
                      {best && <span className="ml-2 text-[11px] font-medium text-success">Tertinggi</span>}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <th scope="row" className="py-3 pr-4 text-left text-xs font-normal text-muted">
                  Lokasi
                </th>
                {items.map((f) => (
                  <td key={f.id} className="border-l border-line px-4 py-3 text-ink">
                    {lokasiLabel(f.lokasi.nama, f.instansi.nama)}
                    {f.lokasi.provinsi && <span className="block text-xs text-muted">{f.lokasi.provinsi}</span>}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row" className="py-3 pr-4 text-left text-xs font-normal text-muted">
                  Usia
                </th>
                {items.map((f) => (
                  <td key={f.id} className="num border-l border-line px-4 py-3 text-ink">
                    {usiaRange(f.usia.min, f.usia.max) ?? "–"}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row" className="py-3 pr-4 text-left text-xs font-normal text-muted">
                  Jenis formasi
                </th>
                {items.map((f) => (
                  <td key={f.id} className="border-l border-line px-4 py-3 text-ink">
                    {titleCase(f.jenisFormasi)}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row" className="py-3 pr-4 text-left text-xs font-normal text-muted">
                  Jumlah prodi diterima
                </th>
                {items.map((f) => {
                  const best = f.prodi.length > 0 && f.prodi.length === minProdi;
                  return (
                    <td key={f.id} className="border-l border-line px-4 py-3">
                      <span className="num font-medium text-ink">{num(f.prodi.length)} prodi</span>
                      {best && <span className="ml-2 text-[11px] font-medium text-success">Paling spesifik</span>}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <th scope="row" className="py-3 pr-4 text-left text-xs font-normal text-muted">
                  Butuh STR
                </th>
                {items.map((f) => (
                  <td key={f.id} className="border-l border-line px-4 py-3">
                    {f.butuhStr ? <span className="font-medium text-amber-800">Ya</span> : <span className="text-muted">Tidak</span>}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row" className="py-3 pr-4 text-left text-xs font-normal text-muted">
                  Ramah disabilitas
                </th>
                {items.map((f) => {
                  const ok = f.disabilitas === true || f.jenisFormasi === "PENYANDANG DISABILITAS";
                  return (
                    <td key={f.id} className="border-l border-line px-4 py-3">
                      {ok ? <span className="font-medium text-emerald-800">Ya</span> : <span className="text-muted">Tidak dicantumkan</span>}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <th scope="row" className="py-3 pr-4 text-left text-xs font-normal text-muted">
                  Dokumen wajib
                </th>
                {items.map((f) => (
                  <td key={f.id} className="num border-l border-line px-4 py-3 text-ink">
                    {f.persyaratan.filter((p) => p.wajib).length} dokumen
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row" className="py-3 pr-4 text-left text-xs font-normal text-muted">
                  Syarat kritis
                </th>
                {items.map((f) => {
                  const tags = extractSyaratKritis(f.persyaratan);
                  return (
                    <td key={f.id} className="border-l border-line px-4 py-3">
                      {tags.length ? (
                        <div className="flex flex-wrap gap-1">
                          {tags.map((t) => (
                            <span
                              key={t.id}
                              className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
                                t.tone === "warn" ? "bg-amber-50 text-amber-800" : "bg-surface text-muted"
                              }`}
                            >
                              {t.label}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted">–</span>
                      )}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <th scope="row" className="py-3 pr-4 text-left text-xs font-normal text-muted">
                  Tindakan
                </th>
                {items.map((f) => (
                  <td key={f.id} className="border-l border-line px-4 py-4">
                    <div className="flex flex-col gap-2">
                      <Link href={`/formasi/${f.id}`} className="text-xs font-medium text-ink underline underline-offset-4 hover:text-[#B91C1C]">
                        Buka detail formasi →
                      </Link>
                      <SscasnButton className="w-full" />
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
