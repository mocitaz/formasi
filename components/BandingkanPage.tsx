"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Accessibility,
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Cake,
  Check,
  FileText,
  GraduationCap,
  Link2,
  MapPin,
  Plus,
  Scale,
  Tag,
  Trash2,
  Trophy,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { EmptyPanel, PageHead, headBtn } from "./PageHead";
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

  // Pemenang hanya ditandai bila nilainya tidak sama untuk semua formasi
  const pick = (vals: number[], fn: (...v: number[]) => number) => (items.length > 1 && new Set(vals).size > 1 ? fn(...vals) : -1);
  const maxKuota = pick(items.map((f) => f.jumlah), Math.max);
  const maxGaji = pick(items.map((f) => f.gaji.max ?? f.gaji.min ?? 0), Math.max);
  const minProdi = pick(items.map((f) => f.prodi.length || 999), Math.min);
  const emptySlots = sharedIds ? 0 : Math.max(0, MAX_COMPARE - items.length);

  const Win = ({ children, tone = "red" }: { children: React.ReactNode; tone?: "red" | "green" }) => (
    <span className={`mt-1 inline-flex items-center gap-1 text-[11px] font-semibold ${tone === "red" ? "text-[#DC2626]" : "text-emerald-700"}`}>
      <Trophy aria-hidden className="size-3" />
      {children}
    </span>
  );

  const rows: { label: string; icon: React.ReactNode; cell: (f: Formasi) => React.ReactNode }[] = [
    {
      label: "Kuota",
      icon: <Users aria-hidden className="size-3.5" />,
      cell: (f) => (
        <>
          <span className={`block text-[22px] font-semibold leading-none tracking-[-0.04em] tabular-nums ${f.jumlah === maxKuota ? "text-[#DC2626]" : "text-ink"}`}>{num(f.jumlah)}</span>
          {f.jumlah === maxKuota && <Win>Kuota terbanyak</Win>}
        </>
      ),
    },
    {
      label: "Penghasilan / bulan",
      icon: <Wallet aria-hidden className="size-3.5" />,
      cell: (f) => {
        const topG = f.gaji.max ?? f.gaji.min ?? 0;
        const best = topG > 0 && topG === maxGaji;
        return (
          <>
            <span className={`block font-semibold tabular-nums ${best ? "text-emerald-700" : "text-ink"}`}>{gajiRange(f.gaji.min, f.gaji.max) ?? "–"}</span>
            {best && <Win tone="green">Gaji tertinggi</Win>}
          </>
        );
      },
    },
    {
      label: "Lokasi",
      icon: <MapPin aria-hidden className="size-3.5" />,
      cell: (f) => (
        <>
          <span className="block text-ink">{lokasiLabel(f.lokasi.nama, f.instansi.nama)}</span>
          {f.lokasi.provinsi && <span className="mt-0.5 block text-[12px] text-muted">{f.lokasi.provinsi}</span>}
        </>
      ),
    },
    { label: "Usia", icon: <Cake aria-hidden className="size-3.5" />, cell: (f) => <span className="tabular-nums text-ink">{usiaRange(f.usia.min, f.usia.max) ?? "–"}</span> },
    { label: "Jenis formasi", icon: <Tag aria-hidden className="size-3.5" />, cell: (f) => <span className="text-ink">{titleCase(f.jenisFormasi)}</span> },
    {
      label: "Prodi diterima",
      icon: <GraduationCap aria-hidden className="size-3.5" />,
      cell: (f) => {
        const best = f.prodi.length > 0 && f.prodi.length === minProdi;
        return (
          <>
            <span className="block font-medium tabular-nums text-ink">{num(f.prodi.length)} prodi</span>
            {best && <Win tone="green">Paling spesifik</Win>}
          </>
        );
      },
    },
    {
      label: "Butuh STR",
      icon: <BadgeCheck aria-hidden className="size-3.5" />,
      cell: (f) =>
        f.butuhStr ? (
          <span className="inline-flex items-center gap-1.5 font-medium text-amber-700">
            <span className="size-1.5 rounded-full bg-amber-500" /> Ya, wajib STR
          </span>
        ) : (
          <span className="text-muted">Tidak</span>
        ),
    },
    {
      label: "Ramah disabilitas",
      icon: <Accessibility aria-hidden className="size-3.5" />,
      cell: (f) =>
        f.disabilitas === true || f.jenisFormasi === "PENYANDANG DISABILITAS" ? (
          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
            <span className="size-1.5 rounded-full bg-emerald-500" /> Ya
          </span>
        ) : (
          <span className="text-muted">Tidak dicantumkan</span>
        ),
    },
    {
      label: "Dokumen wajib",
      icon: <FileText aria-hidden className="size-3.5" />,
      cell: (f) => <span className="tabular-nums text-ink">{f.persyaratan.filter((p) => p.wajib).length} dokumen</span>,
    },
    {
      label: "Syarat kritis",
      icon: <AlertTriangle aria-hidden className="size-3.5" />,
      cell: (f) => {
        const tags = extractSyaratKritis(f.persyaratan);
        return tags.length ? (
          <div className="flex flex-wrap gap-1">
            {tags.map((t) => (
              <span key={t.id} className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ${t.tone === "warn" ? "bg-amber-50 text-amber-800" : "bg-[#F5F5F7] text-muted"}`}>
                {t.label}
              </span>
            ))}
          </div>
        ) : (
          <span className="text-muted">–</span>
        );
      },
    },
  ];

  const colW = "min-w-[230px]";

  return (
    <div className="container-page pb-20 pt-6 sm:pt-8">
      <PageHead
        crumb="Bandingkan"
        eyebrow={`Perbandingan berdampingan · maks. ${MAX_COMPARE} formasi`}
        title="Bandingkan formasi"
        desc={`Sandingkan kuota, gaji, syarat, dan dokumen hingga ${MAX_COMPARE} formasi untuk menentukan satu pilihan terbaik sebelum mendaftar di SSCASN.`}
        actions={
          items.length > 0 && (
            <>
              <button type="button" onClick={copyLink} className={headBtn()}>
                {copied ? <Check aria-hidden className="size-4 text-success" /> : <Link2 aria-hidden className="size-4" />}
                {copied ? "Tersalin" : "Salin link"}
              </button>
              {!sharedIds && (
                <button type="button" onClick={clearCompare} className={headBtn("danger")}>
                  <Trash2 aria-hidden className="size-4" />
                  Kosongkan
                </button>
              )}
            </>
          )
        }
      />

      {/* Indikator slot */}
      {items.length > 0 && (
        <div className="mt-5 flex items-center gap-3">
          <div aria-hidden className="flex w-40 gap-1">
            {Array.from({ length: MAX_COMPARE }, (_, k) => (
              <span key={k} className={`h-1.5 flex-1 rounded-full ${k < items.length ? "bg-[#DC2626]" : "bg-[#E5E5EA]"}`} />
            ))}
          </div>
          <span className="text-[12px] text-muted">
            <span className="font-semibold text-ink tabular-nums">{items.length}</span> dari {MAX_COMPARE} slot terisi
          </span>
        </div>
      )}

      <div className="mt-5">
        {loading && (
          <div className="rounded-[24px] bg-[#F5F5F7] p-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="skeleton h-40 rounded-2xl" />
              ))}
            </div>
          </div>
        )}

        {!loading && ready && items.length === 0 && (
          <EmptyPanel
            icon={<Scale aria-hidden className="size-5" />}
            title="Belum ada formasi untuk dibandingkan"
            desc={`Klik ikon timbangan (Bandingkan) pada 2–${MAX_COMPARE} formasi di hasil pencarian atau halaman detail.`}
            cta={
              <Link href="/cari" className={headBtn("dark")}>
                Pilih formasi
                <ArrowRight aria-hidden className="size-4" />
              </Link>
            }
          />
        )}

        {!loading && items.length > 0 && (
          <div className="rounded-[24px] bg-[#F5F5F7] p-3">
            <div className="overflow-x-auto rounded-2xl bg-white [scrollbar-width:thin]">
              <table className="w-full border-collapse text-[13px]">
                <thead>
                  <tr className="align-top">
                    <th scope="col" className="sticky left-0 z-10 w-40 min-w-[140px] bg-white px-4 py-4 text-left align-bottom text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                      Aspek
                    </th>
                    {items.map((f, i) => (
                      <th key={f.id} scope="col" className={`${colW} border-l border-[#F0F0F3] p-3 text-left font-normal`}>
                        <div className={`relative h-full rounded-2xl p-3.5 ${i === 0 ? "bg-[#FEF2F2]" : "bg-[#F5F5F7]"}`}>
                          <div className="flex items-start justify-between gap-2">
                            <span className="inline-flex size-10 items-center justify-center rounded-xl bg-white">
                              <InstansiLogo nama={f.instansi.nama} logo={f.instansi.logo} singkatan={f.instansi.singkatan} size={26} />
                            </span>
                            {!sharedIds && (
                              <button
                                type="button"
                                onClick={() => toggleCompare(f.id)}
                                aria-label={`Hapus ${f.jabatan.nama} dari perbandingan`}
                                className="inline-flex size-7 items-center justify-center rounded-full bg-white text-muted transition-colors hover:bg-ink hover:text-white"
                              >
                                <X className="size-3.5" />
                              </button>
                            )}
                          </div>
                          <Link href={`/formasi/${f.id}`} className="mt-3 line-clamp-2 block text-[14.5px] font-semibold leading-snug tracking-[-0.01em] text-ink transition-colors hover:text-[#DC2626]">
                            {prettyJabatan(f.jabatan.nama)}
                          </Link>
                          <span className="mt-1 line-clamp-1 block text-[12px] text-muted">{f.instansi.nama}</span>
                        </div>
                      </th>
                    ))}
                    {Array.from({ length: emptySlots }, (_, k) => (
                      <th key={`empty-${k}`} scope="col" className={`${colW} border-l border-[#F0F0F3] p-3 font-normal`}>
                        <Link
                          href="/cari"
                          className="flex h-full min-h-[132px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#E5E5EA] text-[12px] font-medium text-muted transition-colors hover:border-[#DC2626]/40 hover:text-[#DC2626]"
                        >
                          <span className="inline-flex size-8 items-center justify-center rounded-full bg-[#F5F5F7]">
                            <Plus aria-hidden className="size-4" />
                          </span>
                          Tambah formasi
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.label} className="border-t border-[#F0F0F3] transition-colors hover:bg-[#FAFAFB]">
                      <th scope="row" className="sticky left-0 z-10 bg-white px-4 py-3.5 text-left align-top font-medium text-muted">
                        <span className="inline-flex items-center gap-2">
                          <span className="inline-flex size-6 items-center justify-center rounded-lg bg-[#F5F5F7] text-ink/70">{r.icon}</span>
                          {r.label}
                        </span>
                      </th>
                      {items.map((f) => (
                        <td key={f.id} className="border-l border-[#F0F0F3] px-4 py-3.5 align-top">
                          {r.cell(f)}
                        </td>
                      ))}
                      {Array.from({ length: emptySlots }, (_, k) => (
                        <td key={`e-${k}`} className="border-l border-[#F0F0F3] px-4 py-3.5 text-[#D1D1D6]">
                          –
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr className="border-t border-[#F0F0F3]">
                    <th scope="row" className="sticky left-0 z-10 bg-white px-4 py-4 text-left align-top font-medium text-muted">
                      Tindakan
                    </th>
                    {items.map((f) => (
                      <td key={f.id} className="border-l border-[#F0F0F3] px-4 py-4 align-top">
                        <div className="flex flex-col gap-2">
                          <Link href={`/formasi/${f.id}`} className={`${headBtn("dark")} justify-center text-[12px]`}>
                            Buka detail
                            <ArrowRight aria-hidden className="size-3.5" />
                          </Link>
                          <SscasnButton copyText={f.jabatan.nama} className="w-full" />
                        </div>
                      </td>
                    ))}
                    {Array.from({ length: emptySlots }, (_, k) => (
                      <td key={`a-${k}`} className="border-l border-[#F0F0F3]" />
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
