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
    <div className="container-page py-8 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted">Perbandingan berdampingan</p>
          <h1 className="mt-2 text-[30px] font-semibold leading-[1.1] tracking-[-0.035em] text-ink sm:text-[40px]">Bandingkan formasi</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-[15px]">
            Bandingkan hingga {MAX_COMPARE} formasi berdampingan untuk menentukan 1 pilihan terbaik sebelum mendaftar di SSCASN.
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={copyLink}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line/80 bg-white px-4 font-medium text-ink transition-colors hover:border-ink/40"
            >
              {copied ? <Check aria-hidden className="size-3.5 text-success" /> : <Link2 aria-hidden className="size-3.5" />}
              {copied ? "Link tersalin" : "Salin link perbandingan"}
            </button>
            {!sharedIds && (
              <button
                type="button"
                onClick={clearCompare}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line/80 bg-white px-4 font-medium text-muted transition-colors hover:border-accent hover:text-accent"
              >
                <Trash2 aria-hidden className="size-3.5" />
                Kosongkan
              </button>
            )}
          </div>
        )}
      </div>

      {loading && (
        <div className="mt-8 rounded-3xl border border-line/80 bg-surface/40 p-10 text-center text-sm text-muted">
          Memuat perbandingan…
        </div>
      )}

      {!loading && ready && items.length === 0 && (
        <div className="mt-8 rounded-3xl border border-dashed border-line bg-surface/40 p-10 text-center sm:p-14">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl border border-line/80 bg-white text-muted">
            <Scale aria-hidden className="size-5" />
          </div>
          <p className="mt-4 text-base font-semibold tracking-[-0.015em] text-ink">Belum ada formasi untuk dibandingkan</p>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-muted">
            Klik ikon timbangan (Bandingkan) pada 2–{MAX_COMPARE} formasi di halaman pencarian atau detail.
          </p>
          <Link
            href="/cari"
            className="mt-6 inline-flex h-10 items-center rounded-full bg-ink px-5 text-sm font-medium text-white transition-colors hover:bg-[#1E293B]"
          >
            Pilih formasi
          </Link>
        </div>
      )}

      {!loading && items.length > 0 && (
        <div className="mt-8 overflow-hidden rounded-3xl border border-line/80 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-line/80 bg-surface/40 align-top">
                  <th scope="col" className="sticky left-0 z-10 w-44 bg-surface/95 px-5 py-4 text-left text-[11px] font-medium uppercase tracking-[0.08em] text-muted backdrop-blur-sm">
                    Aspek
                  </th>
                  {items.map((f) => (
                    <th key={f.id} scope="col" className="min-w-[220px] border-l border-line/70 px-5 py-4 text-left font-normal">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <InstansiLogo nama={f.instansi.nama} logo={f.instansi.logo} singkatan={f.instansi.singkatan} size={28} />
                          <span className="line-clamp-1 text-xs text-muted">{f.instansi.nama}</span>
                        </div>
                        {!sharedIds && (
                          <button
                            type="button"
                            onClick={() => toggleCompare(f.id)}
                            aria-label={`Hapus ${f.jabatan.nama} dari perbandingan`}
                            className="rounded-full p-1 text-muted transition-colors hover:bg-white hover:text-ink"
                          >
                            <X className="size-3.5" />
                          </button>
                        )}
                      </div>
                      <Link href={`/formasi/${f.id}`} className="mt-2.5 block text-[15px] font-semibold leading-snug text-ink transition-colors hover:text-[#B91C1C]">
                        {prettyJabatan(f.jabatan.nama)}
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                <tr className="transition-colors hover:bg-surface/30">
                  <th scope="row" className="sticky left-0 bg-white px-5 py-3.5 text-left text-xs font-medium text-muted">
                    Kuota
                  </th>
                  {items.map((f) => (
                    <td key={f.id} className="border-l border-line/70 px-5 py-3.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`num text-lg font-semibold ${f.jumlah === maxKuota ? "text-[#B91C1C]" : "text-ink"}`}>{num(f.jumlah)}</span>
                        {f.jumlah === maxKuota && (
                          <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-medium text-[#B91C1C]">Terbanyak</span>
                        )}
                      </div>
                    </td>
                  ))}
                </tr>
                <tr className="transition-colors hover:bg-surface/30">
                  <th scope="row" className="sticky left-0 bg-white px-5 py-3.5 text-left text-xs font-medium text-muted">
                    Penghasilan / bulan
                  </th>
                  {items.map((f) => {
                    const topG = f.gaji.max ?? f.gaji.min ?? 0;
                    const best = topG > 0 && topG === maxGaji;
                    return (
                      <td key={f.id} className="border-l border-line/70 px-5 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`num font-medium ${best ? "text-emerald-700" : "text-ink"}`}>{gajiRange(f.gaji.min, f.gaji.max) ?? "–"}</span>
                          {best && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">Tertinggi</span>}
                        </div>
                      </td>
                    );
                  })}
                </tr>
                <tr className="transition-colors hover:bg-surface/30">
                  <th scope="row" className="sticky left-0 bg-white px-5 py-3.5 text-left text-xs font-medium text-muted">
                    Lokasi
                  </th>
                  {items.map((f) => (
                    <td key={f.id} className="border-l border-line/70 px-5 py-3.5 text-ink">
                      {lokasiLabel(f.lokasi.nama, f.instansi.nama)}
                      {f.lokasi.provinsi && <span className="mt-0.5 block text-xs text-muted">{f.lokasi.provinsi}</span>}
                    </td>
                  ))}
                </tr>
                <tr className="transition-colors hover:bg-surface/30">
                  <th scope="row" className="sticky left-0 bg-white px-5 py-3.5 text-left text-xs font-medium text-muted">
                    Usia
                  </th>
                  {items.map((f) => (
                    <td key={f.id} className="num border-l border-line/70 px-5 py-3.5 text-ink">
                      {usiaRange(f.usia.min, f.usia.max) ?? "–"}
                    </td>
                  ))}
                </tr>
                <tr className="transition-colors hover:bg-surface/30">
                  <th scope="row" className="sticky left-0 bg-white px-5 py-3.5 text-left text-xs font-medium text-muted">
                    Jenis formasi
                  </th>
                  {items.map((f) => (
                    <td key={f.id} className="border-l border-line/70 px-5 py-3.5 text-ink">
                      {titleCase(f.jenisFormasi)}
                    </td>
                  ))}
                </tr>
                <tr className="transition-colors hover:bg-surface/30">
                  <th scope="row" className="sticky left-0 bg-white px-5 py-3.5 text-left text-xs font-medium text-muted">
                    Jumlah prodi diterima
                  </th>
                  {items.map((f) => {
                    const best = f.prodi.length > 0 && f.prodi.length === minProdi;
                    return (
                      <td key={f.id} className="border-l border-line/70 px-5 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="num font-medium text-ink">{num(f.prodi.length)} prodi</span>
                          {best && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">Paling spesifik</span>}
                        </div>
                      </td>
                    );
                  })}
                </tr>
                <tr className="transition-colors hover:bg-surface/30">
                  <th scope="row" className="sticky left-0 bg-white px-5 py-3.5 text-left text-xs font-medium text-muted">
                    Butuh STR
                  </th>
                  {items.map((f) => (
                    <td key={f.id} className="border-l border-line/70 px-5 py-3.5">
                      {f.butuhStr ? (
                        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">Ya</span>
                      ) : (
                        <span className="text-muted">Tidak</span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr className="transition-colors hover:bg-surface/30">
                  <th scope="row" className="sticky left-0 bg-white px-5 py-3.5 text-left text-xs font-medium text-muted">
                    Ramah disabilitas
                  </th>
                  {items.map((f) => {
                    const ok = f.disabilitas === true || f.jenisFormasi === "PENYANDANG DISABILITAS";
                    return (
                      <td key={f.id} className="border-l border-line/70 px-5 py-3.5">
                        {ok ? (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">Ya</span>
                        ) : (
                          <span className="text-muted">Tidak dicantumkan</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
                <tr className="transition-colors hover:bg-surface/30">
                  <th scope="row" className="sticky left-0 bg-white px-5 py-3.5 text-left text-xs font-medium text-muted">
                    Dokumen wajib
                  </th>
                  {items.map((f) => (
                    <td key={f.id} className="num border-l border-line/70 px-5 py-3.5 text-ink">
                      {f.persyaratan.filter((p) => p.wajib).length} dokumen
                    </td>
                  ))}
                </tr>
                <tr className="transition-colors hover:bg-surface/30">
                  <th scope="row" className="sticky left-0 bg-white px-5 py-3.5 text-left text-xs font-medium text-muted">
                    Syarat kritis
                  </th>
                  {items.map((f) => {
                    const tags = extractSyaratKritis(f.persyaratan);
                    return (
                      <td key={f.id} className="border-l border-line/70 px-5 py-3.5">
                        {tags.length ? (
                          <div className="flex flex-wrap gap-1.5">
                            {tags.map((t) => (
                              <span
                                key={t.id}
                                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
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
                <tr className="bg-surface/30">
                  <th scope="row" className="sticky left-0 bg-surface/95 px-5 py-4 text-left text-xs font-medium text-muted backdrop-blur-sm">
                    Tindakan
                  </th>
                  {items.map((f) => (
                    <td key={f.id} className="border-l border-line/70 px-5 py-4">
                      <div className="flex flex-col gap-2.5">
                        <Link
                          href={`/formasi/${f.id}`}
                          className="inline-flex h-9 items-center justify-center rounded-full border border-line/80 bg-white px-4 text-xs font-medium text-ink transition-colors hover:border-ink/40"
                        >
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
        </div>
      )}
    </div>
  );
}
