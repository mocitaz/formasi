"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Accessibility,
  AlertTriangle,
  ArrowRight,
  Award,
  BadgeCheck,
  BarChart3,
  Bookmark,
  Cake,
  Check,
  FileDown,
  FileText,
  Filter,
  GitCompareArrows,
  GraduationCap,
  Languages,
  Link2,
  MapPin,
  Plus,
  Ruler,
  Scale,
  ShieldCheck,
  Tag,
  Trash2,
  Trophy,
  Users,
  Wallet,
  X,
  CloudOff,
  RotateCcw,
} from "lucide-react";
import { InstansiLogo } from "./InstansiLogo";
import { Breadcrumbs, SscasnButton } from "./ui";
import {
  computeRationalVerdict,
  exportBandingkanPdf,
  extractToeflSummary,
  rasioTier,
  type InstansiCompareStat,
} from "@/lib/bandingkan-pdf";
import { lokasiLabel } from "@/lib/card";
import { fmtRasio, gajiRange, num, usiaRange } from "@/lib/format";
import { prettyJabatan, titleCase } from "@/lib/normalize";
import { MAX_COMPARE, useShortlist } from "@/lib/shortlist";
import { extractAngkaSyarat, extractSyaratKritis, formatIpk, formatTinggiDetail } from "@/lib/syarat";
import type { Formasi } from "@/lib/types";

type CompareApiResponse = {
  data?: Formasi[];
  pelamarUpdatedLabel?: string | null;
  instansiStats?: Record<string, InstansiCompareStat>;
};

export function BandingkanPage({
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
            .slice(0, MAX_COMPARE)
        : null,
    [sharedParam],
  );
  const hasSharedIds = Boolean(sharedIds && sharedIds.length > 0);

  const { ready, saved, compare, toggleCompare, clearCompare } = useShortlist(userEmail);

  const ids = hasSharedIds && sharedIds ? sharedIds : compare;
  const idsKey = ids.join(",");

  const [items, setItems] = useState<Formasi[]>([]);
  const [instansiStats, setInstansiStats] = useState<Record<string, InstansiCompareStat>>({});
  const [pelamarUpdatedLabel, setPelamarUpdatedLabel] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [copied, setCopied] = useState(false);
  const [onlyDiff, setOnlyDiff] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [savedItems, setSavedItems] = useState<Formasi[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(false);

  // Daftar formasi tersimpan yang belum masuk perbandingan (untuk quick-picker)
  const savedCandidateKey = useMemo(() => {
    if (hasSharedIds || !ready || saved.length === 0) return "";
    const inCompare = new Set(compare);
    return saved
      .filter((id) => !inCompare.has(id))
      .slice(0, 12)
      .join(",");
  }, [hasSharedIds, ready, saved, compare]);

  useEffect(() => {
    if (!ready && !hasSharedIds) return;
    setLoadError(false);
    if (!idsKey) {
      setItems([]);
      setInstansiStats({});
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    fetch(`/api/formasi?ids=${encodeURIComponent(idsKey)}&stats=1`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((j: CompareApiResponse) => {
        setItems(j.data ?? []);
        setInstansiStats(j.instansiStats ?? {});
        setPelamarUpdatedLabel(j.pelamarUpdatedLabel ?? null);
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

  // Fetch data formasi tersimpan hanya ketika user membuka quick-picker atau saat perbandingan masih kosong
  useEffect(() => {
    if (!savedCandidateKey) {
      setSavedItems([]);
      return;
    }
    if (!pickerOpen && items.length > 0) return;
    const controller = new AbortController();
    setLoadingSaved(true);
    fetch(`/api/formasi?ids=${encodeURIComponent(savedCandidateKey)}`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((j: { data?: Formasi[] }) => {
        setSavedItems(j.data ?? []);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setSavedItems([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingSaved(false);
      });
    return () => {
      controller.abort();
    };
  }, [savedCandidateKey, pickerOpen, items.length]);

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

  const verdict = useMemo(
    () => computeRationalVerdict(items, instansiStats),
    [items, instansiStats],
  );

  // Pemenang hanya ditandai bila nilainya tidak sama untuk semua formasi
  const pick = (vals: number[], fn: (...v: number[]) => number) =>
    items.length > 1 && new Set(vals).size > 1 ? fn(...vals) : -1;

  const maxKuota = pick(
    items.map((f) => f.jumlah),
    Math.max,
  );
  const maxGaji = pick(
    items.map((f) => f.gaji.max ?? f.gaji.min ?? 0),
    Math.max,
  );
  const prodiIndices = items.map((f) => (f.prodi.length > 0 ? f.jumlah / f.prodi.length : f.jumlah));
  const maxProdiIdx = pick(prodiIndices, Math.max);
  const validRasios = items
    .map((f) => instansiStats[f.instansi.slug]?.rasio ?? null)
    .filter((r): r is number => r !== null);
  const minRasio = validRasios.length > 1 && new Set(validRasios).size > 1 ? Math.min(...validRasios) : -1;

  const emptySlots = hasSharedIds ? 0 : Math.max(0, MAX_COMPARE - items.length);

  const Win = ({ children, tone = "red" }: { children: React.ReactNode; tone?: "red" | "green" }) => (
    <span
      className={`mt-1 inline-flex items-center gap-1 text-[11px] font-semibold ${
        tone === "red" ? "text-[#DC2626]" : "text-emerald-700"
      }`}
    >
      <Trophy aria-hidden className="size-3" />
      {children}
    </span>
  );

  const rows: {
    group: "Peluang & Persaingan" | "Benefit & Penempatan" | "Syarat & Kualifikasi";
    label: string;
    icon: React.ReactNode;
    diffKey: (f: Formasi) => string;
    cell: (f: Formasi) => React.ReactNode;
  }[] = [
    {
      group: "Peluang & Persaingan",
      label: "Kuota & Lolos SKB",
      icon: <Users aria-hidden className="size-3.5" />,
      diffKey: (f) => String(f.jumlah),
      cell: (f) => (
        <>
          <span
            className={`block text-[22px] font-semibold leading-none tracking-[-0.04em] tabular-nums ${
              f.jumlah === maxKuota ? "text-[#DC2626]" : "text-ink"
            }`}
          >
            {num(f.jumlah)}
          </span>
          <span className="mt-1 block text-[11.5px] text-muted tabular-nums">
            Lolos SKB (3×): <strong className="font-semibold text-ink">{num(f.jumlah * 3)} besar</strong>
          </span>
          {f.jumlah === maxKuota && <Win>Kuota terbanyak</Win>}
        </>
      ),
    },
    {
      group: "Peluang & Persaingan",
      label: "Rasio Instansi (BKN)",
      icon: <BarChart3 aria-hidden className="size-3.5" />,
      diffKey: (f) => {
        const st = instansiStats[f.instansi.slug];
        return `${st?.rasio ?? "na"}|${st?.pelamar ?? "na"}`;
      },
      cell: (f) => {
        const st = instansiStats[f.instansi.slug];
        if (!st || st.rasio === null || st.pelamar === null) {
          return <span className="text-muted">Belum rilis BKN</span>;
        }
        const tier = rasioTier(st.rasio);
        const best = minRasio > 0 && st.rasio === minRasio;
        return (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`text-[16px] font-bold tabular-nums ${best ? "text-emerald-700" : "text-ink"}`}>
                {fmtRasio(st.rasio)}
              </span>
              <span
                className="rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
                style={{ backgroundColor: tier.badgeBg, color: tier.badgeText }}
              >
                {tier.label}
              </span>
            </div>
            <span className="mt-1 block text-[11.5px] text-muted tabular-nums">
              {num(st.pelamar)} pelamar · {st.submitPct?.toFixed(1).replace(".", ",") ?? "0"}% submit
            </span>
            {best && <Win tone="green">Instansi paling longgar</Win>}
          </>
        );
      },
    },
    {
      group: "Peluang & Persaingan",
      label: "Persaingan Jurusan",
      icon: <GraduationCap aria-hidden className="size-3.5" />,
      diffKey: (f) => `${f.prodi.length}|${f.jumlah}`,
      cell: (f) => {
        const idx = f.prodi.length > 0 ? f.jumlah / f.prodi.length : f.jumlah;
        const best = maxProdiIdx > 0 && idx === maxProdiIdx;
        return (
          <>
            <span className={`block font-semibold tabular-nums ${best ? "text-emerald-700" : "text-ink"}`}>
              {num(f.prodi.length)} prodi diterima
            </span>
            <span className="mt-0.5 block text-[11.5px] text-muted tabular-nums">
              {idx >= 1
                ? `${idx.toFixed(1).replace(".", ",")} kursi per prodi`
                : `1 kursi diperebutkan ~${Math.ceil(f.prodi.length / Math.max(1, f.jumlah))} prodi`}
            </span>
            {best && <Win tone="green">Saingan jurusan tersempit</Win>}
          </>
        );
      },
    },
    {
      group: "Benefit & Penempatan",
      label: "Penghasilan / bulan",
      icon: <Wallet aria-hidden className="size-3.5" />,
      diffKey: (f) => `${f.gaji.min ?? 0}-${f.gaji.max ?? 0}`,
      cell: (f) => {
        const topG = f.gaji.max ?? f.gaji.min ?? 0;
        const best = topG > 0 && topG === maxGaji;
        return (
          <>
            <span className={`block font-semibold tabular-nums ${best ? "text-emerald-700" : "text-ink"}`}>
              {gajiRange(f.gaji.min, f.gaji.max) ?? "–"}
            </span>
            {best && <Win tone="green">Gaji tertinggi</Win>}
          </>
        );
      },
    },
    {
      group: "Benefit & Penempatan",
      label: "Lokasi",
      icon: <MapPin aria-hidden className="size-3.5" />,
      diffKey: (f) => `${f.lokasi.nama}|${f.lokasi.provinsi ?? ""}`,
      cell: (f) => (
        <>
          <span className="block text-ink">{lokasiLabel(f.lokasi.nama, f.instansi.nama)}</span>
          {f.lokasi.provinsi && <span className="mt-0.5 block text-[12px] text-muted">{f.lokasi.provinsi}</span>}
        </>
      ),
    },
    {
      group: "Syarat & Kualifikasi",
      label: "IPK Minimal",
      icon: <Award aria-hidden className="size-3.5" />,
      diffKey: (f) => String(extractAngkaSyarat(f.persyaratan, f.jenisFormasi).ipkMin ?? "none"),
      cell: (f) => {
        const ipk = extractAngkaSyarat(f.persyaratan, f.jenisFormasi).ipkMin;
        return ipk ? (
          <span className="font-semibold tabular-nums text-ink">≥ {formatIpk(ipk)}</span>
        ) : (
          <span className="text-muted">Tidak tercantum (cek SE)</span>
        );
      },
    },
    {
      group: "Syarat & Kualifikasi",
      label: "TOEFL / Bahasa",
      icon: <Languages aria-hidden className="size-3.5" />,
      diffKey: (f) => extractToeflSummary(f),
      cell: (f) => {
        const val = extractToeflSummary(f);
        const wajib = val.startsWith("Wajib");
        return (
          <span className={wajib ? "font-medium text-amber-700" : "text-muted"}>{val}</span>
        );
      },
    },
    {
      group: "Syarat & Kualifikasi",
      label: "Tinggi Badan",
      icon: <Ruler aria-hidden className="size-3.5" />,
      diffKey: (f) => formatTinggiDetail(extractAngkaSyarat(f.persyaratan, f.jenisFormasi)) ?? "none",
      cell: (f) => {
        const detail = formatTinggiDetail(extractAngkaSyarat(f.persyaratan, f.jenisFormasi));
        return detail ? (
          <span className="font-medium text-amber-700 tabular-nums">{detail}</span>
        ) : (
          <span className="text-muted">Tidak disyaratkan</span>
        );
      },
    },
    {
      group: "Benefit & Penempatan",
      label: "Usia",
      icon: <Cake aria-hidden className="size-3.5" />,
      diffKey: (f) => `${f.usia.min ?? ""}-${f.usia.max ?? ""}`,
      cell: (f) => <span className="tabular-nums text-ink">{usiaRange(f.usia.min, f.usia.max) ?? "–"}</span>,
    },
    {
      group: "Benefit & Penempatan",
      label: "Jenis formasi",
      icon: <Tag aria-hidden className="size-3.5" />,
      diffKey: (f) => f.jenisFormasi,
      cell: (f) => <span className="text-ink">{titleCase(f.jenisFormasi)}</span>,
    },
    {
      group: "Syarat & Kualifikasi",
      label: "Padanan Jurusan",
      icon: <GitCompareArrows aria-hidden className="size-3.5" />,
      diffKey: (f) => instansiStats[f.instansi.slug]?.padananStatus ?? "tidak_tersedia",
      cell: (f) => {
        const st = instansiStats[f.instansi.slug];
        if (st?.padananStatus === "resmi") {
          return (
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                Ada SK Resmi
              </span>
              <Link href="/padanan" className="mt-1 block text-[11.5px] font-medium text-[#DC2626] hover:underline">
                Cek daftar padanan →
              </Link>
            </div>
          );
        }
        if (st?.padananStatus === "info") {
          return (
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                Info IG Resmi
              </span>
              <Link href="/padanan" className="mt-1 block text-[11.5px] font-medium text-[#DC2626] hover:underline">
                Lihat catatan →
              </Link>
            </div>
          );
        }
        return <span className="text-muted">Wajib sama persis ijazah</span>;
      },
    },
    {
      group: "Syarat & Kualifikasi",
      label: "Komposisi SKB",
      icon: <ShieldCheck aria-hidden className="size-3.5" />,
      diffKey: (f) => instansiStats[f.instansi.slug]?.skbLabel ?? "std",
      cell: (f) => {
        const st = instansiStats[f.instansi.slug];
        const isCatOnly = st?.skbMode === "CAT_ONLY";
        return (
          <span className={isCatOnly ? "font-semibold text-emerald-700" : "text-ink"}>
            {st?.skbLabel ?? "CAT BKN (cek SE instansi)"}
          </span>
        );
      },
    },
    {
      group: "Syarat & Kualifikasi",
      label: "Butuh STR",
      icon: <BadgeCheck aria-hidden className="size-3.5" />,
      diffKey: (f) => String(Boolean(f.butuhStr)),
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
      group: "Syarat & Kualifikasi",
      label: "Ramah disabilitas",
      icon: <Accessibility aria-hidden className="size-3.5" />,
      diffKey: (f) => String(f.disabilitas === true || f.jenisFormasi === "PENYANDANG DISABILITAS"),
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
      group: "Syarat & Kualifikasi",
      label: "Dokumen wajib",
      icon: <FileText aria-hidden className="size-3.5" />,
      diffKey: (f) => String(f.persyaratan.filter((p) => p.wajib).length),
      cell: (f) => <span className="tabular-nums text-ink">{f.persyaratan.filter((p) => p.wajib).length} dokumen</span>,
    },
    {
      group: "Syarat & Kualifikasi",
      label: "Syarat kritis",
      icon: <AlertTriangle aria-hidden className="size-3.5" />,
      diffKey: (f) => extractSyaratKritis(f.persyaratan).map((t) => t.id).join(","),
      cell: (f) => {
        const tags = extractSyaratKritis(f.persyaratan);
        return tags.length ? (
          <div className="flex flex-wrap gap-1">
            {tags.map((t) => (
              <span
                key={t.id}
                className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ${
                  t.tone === "warn" ? "bg-amber-50 text-amber-800" : "bg-[#F5F5F7] text-muted"
                }`}
              >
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

  const visibleRows = useMemo(() => {
    if (!onlyDiff || items.length < 2) return rows;
    return rows.filter((r) => new Set(items.map((f) => r.diffKey(f))).size > 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onlyDiff, items, instansiStats]);

  const hiddenSameCount = rows.length - visibleRows.length;
  const colW = "min-w-[205px] sm:min-w-[235px]";

  return (
    <div className={embedded ? "space-y-4" : "container-page space-y-6 pb-24 pt-6 sm:pt-8"}>
      {!embedded || items.length > 0 ? (
        <header
          className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${
            embedded ? "px-1" : "border-b border-[#F0F0F3] pb-5"
          }`}
        >
          {!embedded ? (
            <div>
              <Breadcrumbs items={[{ label: "Bandingkan" }]} />
              <h1 className="mt-2 text-[24px] font-semibold tracking-[-0.03em] text-ink sm:text-[28px]">
                Bandingkan Formasi
              </h1>
            </div>
          ) : (
            <span className="text-[13px] font-medium text-[#64748B]">
              <strong className="tabular-nums text-[#0F172A]">{items.length}</strong> / {MAX_COMPARE} formasi dipilih
              {pelamarUpdatedLabel ? (
                <span className="ml-2 hidden text-[11.5px] text-slate-400 sm:inline">
                  · Data BKN {pelamarUpdatedLabel}
                </span>
              ) : null}
            </span>
          )}

          <div className="flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible sm:pb-0 [&>*]:shrink-0">
            {items.length >= 2 && (
              <button
                type="button"
                onClick={() => setOnlyDiff((v) => !v)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-medium transition-colors ${
                  onlyDiff
                    ? "bg-[#FEF2F2] text-[#DC2626] ring-1 ring-[#FECACA]"
                    : "bg-white text-ink shadow-[0_1px_4px_rgba(15,23,42,0.04)] ring-1 ring-slate-200/80 hover:bg-[#F3F5F9]"
                }`}
              >
                <Filter aria-hidden className="size-3.5" />
                {onlyDiff ? `Hanya Beda (${hiddenSameCount} sama)` : "Hanya Beda"}
              </button>
            )}

            {items.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  exportBandingkanPdf({
                    items,
                    stats: instansiStats,
                    verdict,
                    pelamarUpdatedLabel,
                  })
                }
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-[12.5px] font-semibold text-[#0F172A] shadow-[0_1px_4px_rgba(15,23,42,0.04)] ring-1 ring-slate-200/90 transition-colors hover:bg-[#FEF2F2]/60 hover:text-[#DC2626] hover:ring-[#DC2626]/30"
              >
                <FileDown aria-hidden className="size-3.5 text-[#DC2626]" />
                Unduh PDF
              </button>
            )}

            {!hasSharedIds && emptySlots > 0 && savedCandidateKey && (
              <button
                type="button"
                onClick={() => setPickerOpen((v) => !v)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-[12.5px] font-medium text-ink shadow-[0_1px_4px_rgba(15,23,42,0.04)] ring-1 ring-slate-200/80 transition-colors hover:bg-[#F3F5F9]"
              >
                <Bookmark aria-hidden className="size-3.5 text-[#DC2626]" />
                Dari Tersimpan
              </button>
            )}

            <Link
              href="/cari"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#DC2626] px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
            >
              <Plus aria-hidden className="size-3.5" />
              Pilih Formasi
            </Link>

            {items.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={copyLink}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-[12.5px] font-medium text-ink shadow-[0_1px_4px_rgba(15,23,42,0.04)] ring-1 ring-slate-200/80 transition-colors hover:bg-[#F3F5F9]"
                >
                  {copied ? <Check aria-hidden className="size-3.5 text-emerald-600" /> : <Link2 aria-hidden className="size-3.5" />}
                  {copied ? "Tersalin" : "Salin link"}
                </button>
                {!hasSharedIds && (
                  <button
                    type="button"
                    onClick={clearCompare}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-red-50 px-3.5 text-[12.5px] font-medium text-[#DC2626] transition-colors hover:bg-red-100"
                  >
                    <Trash2 aria-hidden className="size-3.5" />
                    Kosongkan
                  </button>
                )}
              </>
            )}
          </div>
        </header>
      ) : null}

      {/* Quick-Picker dari Formasi Tersimpan */}
      {pickerOpen && !hasSharedIds && emptySlots > 0 && (
        <section className="rounded-[20px] border border-slate-200/90 bg-white p-4 shadow-[0_12px_30px_-20px_rgba(15,23,42,0.12)]">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <p className="text-[13px] font-semibold text-[#0F172A]">Tambah cepat dari Formasi Tersimpan</p>
              <p className="text-[11.5px] text-slate-500">Pilih hingga {emptySlots} formasi lagi untuk disandingkan.</p>
            </div>
            <button
              type="button"
              onClick={() => setPickerOpen(false)}
              className="inline-flex size-7 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-ink"
              aria-label="Tutup pemilih formasi tersimpan"
            >
              <X className="size-3.5" />
            </button>
          </div>
          {loadingSaved ? (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="skeleton h-16 rounded-xl" />
              ))}
            </div>
          ) : savedItems.length === 0 ? (
            <p className="text-[12.5px] text-slate-500">Semua formasi tersimpan sudah masuk perbandingan.</p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {savedItems.map((sf) => (
                <button
                  key={sf.id}
                  type="button"
                  onClick={() => {
                    toggleCompare(sf.id);
                    if (emptySlots <= 1) setPickerOpen(false);
                  }}
                  className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-[#FAFAFB] p-2.5 text-left transition-colors hover:border-[#DC2626]/40 hover:bg-[#FEF2F2]/40"
                >
                  <InstansiLogo
                    nama={sf.instansi.nama}
                    logo={sf.instansi.logo}
                    singkatan={sf.instansi.singkatan}
                    size={30}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-semibold text-[#0F172A]">{prettyJabatan(sf.jabatan.nama)}</p>
                    <p className="truncate text-[11px] text-slate-500">
                      {sf.instansi.nama} · {num(sf.jumlah)} kuota
                    </p>
                  </div>
                  <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-white text-[#DC2626] ring-1 ring-slate-200">
                    <Plus className="size-3.5" />
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Kartu Kesimpulan Rasional Otomatis */}
      {!loading && verdict && items.length >= 2 && (() => {
        const win = verdict.winner;
        const winStat = instansiStats[win.instansi.slug];
        return (
          <section className="rounded-[22px] border border-slate-200/90 bg-white px-5 py-4 shadow-[0_10px_28px_-22px_rgba(15,23,42,0.12)] sm:px-6 sm:py-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 flex-1 items-center gap-4">
                <div className="hidden size-12 shrink-0 items-center justify-center rounded-2xl bg-[#F8FAFC] ring-1 ring-slate-200/70 sm:flex">
                  <InstansiLogo
                    nama={win.instansi.nama}
                    logo={win.instansi.logo}
                    singkatan={win.instansi.singkatan}
                    size={34}
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-[10.5px] font-bold tracking-[0.12em] text-[#DC2626] uppercase">
                    Kesimpulan Rasional Berbasis Data
                  </p>
                  <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <h2 className="text-[17px] font-bold leading-snug tracking-[-0.02em] text-[#0F172A] sm:text-[18.5px]">
                      {prettyJabatan(win.jabatan.nama)}
                    </h2>
                    <span className="text-[13px] font-medium text-slate-500">· {win.instansi.nama}</span>
                  </div>

                  {/* Ringkasan metrik singkat */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11.5px] font-medium">
                    <span className="rounded-full bg-[#FEF2F2] px-2.5 py-0.5 font-semibold text-[#DC2626] tabular-nums">
                      {num(win.jumlah)} kuota (SKB {num(win.jumlah * 3)} besar)
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700 tabular-nums">
                      {num(win.prodi.length)} prodi
                    </span>
                    {winStat?.rasio !== null && winStat?.rasio !== undefined && (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700 tabular-nums">
                        Rasio BKN {fmtRasio(winStat.rasio)}
                      </span>
                    )}
                    {gajiRange(win.gaji.min, win.gaji.max) && (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700 tabular-nums">
                        {gajiRange(win.gaji.min, win.gaji.max)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <Link
                href={`/formasi/${win.id}`}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 self-start rounded-xl bg-[#DC2626] px-4 text-[12.5px] font-semibold text-white shadow-[0_10px_22px_-10px_rgba(220,38,38,0.65)] transition-colors hover:bg-[#B91C1C] sm:self-center"
              >
                Lihat Pemenang
                <ArrowRight aria-hidden className="size-3.5" />
              </Link>
            </div>
          </section>
        );
      })()}

      {/* Indikator slot */}
      {items.length > 0 && (
        <div className="flex items-center gap-3 px-0.5">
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

      <div>
        {loading && (
          <div className="rounded-[24px] bg-white p-5 shadow-[0_10px_30px_-22px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04]">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="skeleton h-40 rounded-2xl" />
              ))}
            </div>
          </div>
        )}

        {!loading && loadError && (
          <section role="alert" className="rounded-[24px] bg-white px-6 py-12 text-center shadow-[0_10px_30px_-22px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04]">
            <span className="mx-auto inline-flex size-12 items-center justify-center rounded-2xl bg-[#FEF2F2] text-[#DC2626]">
              <CloudOff aria-hidden className="size-5.5" />
            </span>
            <h2 className="mt-3.5 text-[16px] font-semibold tracking-[-0.015em] text-[#0F172A]">Gagal memuat formasi</h2>
            <p className="mx-auto mt-1 max-w-md text-[13px] text-[#64748B]">
              Daftar pilihanmu tetap aman. Periksa koneksi internet, lalu coba lagi.
            </p>
            <button
              type="button"
              onClick={() => setRetryKey((k) => k + 1)}
              className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-full bg-[#DC2626] px-5 text-[13px] font-medium text-white transition-colors hover:bg-[#B91C1C]"
            >
              <RotateCcw aria-hidden className="size-3.5" /> Coba lagi
            </button>
          </section>
        )}

        {!loading && !loadError && (ready || hasSharedIds) && items.length === 0 && (
          <section className="rounded-[24px] bg-white px-6 py-10 text-center shadow-[0_10px_30px_-22px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04]">
            <span className="mx-auto inline-flex size-12 items-center justify-center rounded-2xl bg-[#FEF2F2] text-[#DC2626]">
              <Scale aria-hidden className="size-5.5" />
            </span>
            <h2 className="mt-3.5 text-[16px] font-semibold tracking-[-0.015em] text-[#0F172A]">
              Belum ada formasi untuk dibandingkan
            </h2>
            <p className="mx-auto mt-1 max-w-md text-[13px] text-[#64748B]">
              Klik ikon timbangan pada 2–{MAX_COMPARE} formasi di hasil pencarian, atau pilih langsung dari daftar Tersimpan di bawah.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <Link
                href="/cari"
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#DC2626] px-5 text-[13px] font-medium text-white shadow-[0_10px_22px_-12px_rgba(220,38,38,0.65)] transition-all hover:-translate-y-0.5 hover:bg-[#B91C1C]"
              >
                Cari Formasi <ArrowRight aria-hidden className="size-3.5" />
              </Link>
            </div>

            {savedItems.length > 0 && (
              <div className="mx-auto mt-7 max-w-3xl border-t border-slate-100 pt-6 text-left">
                <p className="mb-3 text-[12.5px] font-semibold text-[#0F172A]">
                  Atau langsung pilih dari Formasi Tersimpan ({savedItems.length}):
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {savedItems.slice(0, 6).map((sf) => (
                    <button
                      key={sf.id}
                      type="button"
                      onClick={() => toggleCompare(sf.id)}
                      className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-[#FAFAFB] p-3 text-left transition-colors hover:border-[#DC2626]/40 hover:bg-[#FEF2F2]/40"
                    >
                      <InstansiLogo
                        nama={sf.instansi.nama}
                        logo={sf.instansi.logo}
                        singkatan={sf.instansi.singkatan}
                        size={32}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold text-[#0F172A]">{prettyJabatan(sf.jabatan.nama)}</p>
                        <p className="truncate text-[11.5px] text-slate-500">
                          {sf.instansi.nama} · {num(sf.jumlah)} kuota
                        </p>
                      </div>
                      <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-white text-[#DC2626] ring-1 ring-slate-200">
                        <Plus className="size-3.5" />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {!loading && items.length > 0 && (
          <div className="overflow-hidden rounded-[24px] bg-white shadow-[0_10px_30px_-22px_rgba(15,23,42,0.1)] ring-1 ring-black/[0.04]">
            <div className="overflow-x-auto [scrollbar-width:thin]">
              <table className="w-full border-collapse text-[13px]">
                <thead>
                  <tr className="align-top">
                    <th
                      scope="col"
                      className="sticky left-0 z-10 w-32 min-w-[118px] bg-white px-2.5 py-3.5 text-left align-bottom text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted sm:w-44 sm:min-w-[165px] sm:px-4 sm:py-4 sm:text-[11px]"
                    >
                      Aspek
                    </th>
                    {items.map((f) => {
                      const isWinner = verdict?.winner.id === f.id;
                      return (
                        <th key={f.id} scope="col" className={`${colW} border-l border-[#F0F0F3] p-3 text-left font-normal`}>
                          <div
                            className={`relative h-full rounded-2xl p-3.5 ${
                              isWinner ? "bg-[#FFF7F7] ring-1 ring-[#FECACA]" : "bg-[#FAFAFB]"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="inline-flex size-10 items-center justify-center rounded-xl bg-white ring-1 ring-black/[0.04]">
                                <InstansiLogo nama={f.instansi.nama} logo={f.instansi.logo} singkatan={f.instansi.singkatan} size={26} />
                              </span>
                              <div className="flex items-center gap-1.5">
                                {isWinner && (
                                  <span className="rounded-full bg-[#DC2626] px-2 py-0.5 text-[10px] font-bold text-white">
                                    ★ Rasional
                                  </span>
                                )}
                                {!hasSharedIds && (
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
                            </div>
                            <Link
                              href={`/formasi/${f.id}`}
                              className="mt-3 line-clamp-2 block text-[14.5px] font-semibold leading-snug tracking-[-0.01em] text-ink transition-colors hover:text-[#DC2626]"
                            >
                              {prettyJabatan(f.jabatan.nama)}
                            </Link>
                            <span className="mt-1 line-clamp-1 block text-[12px] text-muted">{f.instansi.nama}</span>
                          </div>
                        </th>
                      );
                    })}
                    {Array.from({ length: emptySlots }, (_, k) => (
                      <th key={`empty-${k}`} scope="col" className={`${colW} border-l border-[#F0F0F3] p-3 font-normal`}>
                        <div className="flex h-full min-h-[132px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#E5E5EA] p-3 text-center">
                          <Link
                            href="/cari"
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F5F7] px-3 py-1.5 text-[12px] font-medium text-ink transition-colors hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                          >
                            <Plus aria-hidden className="size-3.5" />
                            Cari formasi
                          </Link>
                          {savedCandidateKey ? (
                            <button
                              type="button"
                              onClick={() => setPickerOpen(true)}
                              className="text-[11.5px] font-medium text-[#DC2626] hover:underline"
                            >
                              atau pilih dari Tersimpan
                            </button>
                          ) : null}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(["Peluang & Persaingan", "Benefit & Penempatan", "Syarat & Kualifikasi"] as const).map((groupName) => {
                    const groupRows = visibleRows.filter((r) => r.group === groupName);
                    if (groupRows.length === 0) return null;
                    return [
                      <tr key={`grp-${groupName}`} className="border-t border-slate-100 bg-slate-50/75">
                        <th
                          colSpan={1 + items.length + emptySlots}
                          className="px-4 py-2 text-left text-[10.5px] font-bold tracking-[0.11em] text-slate-400 uppercase"
                        >
                          {groupName}
                        </th>
                      </tr>,
                      ...groupRows.map((r) => (
                        <tr key={r.label} className="border-t border-slate-100 transition-colors hover:bg-[#FAFAFB]">
                          <th scope="row" className="sticky left-0 z-10 bg-white px-3 py-3.5 text-left align-top font-medium text-slate-600 sm:px-4">
                            <span className="inline-flex items-center gap-2">
                              <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-lg bg-slate-100/90 text-slate-600">
                                {r.icon}
                              </span>
                              <span>{r.label}</span>
                            </span>
                          </th>
                          {items.map((f) => {
                            const isWinner = verdict?.winner.id === f.id;
                            return (
                              <td
                                key={f.id}
                                className={`border-l border-slate-100 px-4 py-3.5 align-top ${
                                  isWinner ? "bg-[#FFFDFD]" : ""
                                }`}
                              >
                                {r.cell(f)}
                              </td>
                            );
                          })}
                          {Array.from({ length: emptySlots }, (_, k) => (
                            <td key={`e-${k}`} className="border-l border-slate-100 px-4 py-3.5 text-slate-300">
                              –
                            </td>
                          ))}
                        </tr>
                      )),
                    ];
                  })}
                  <tr className="border-t border-[#F0F0F3]">
                    <th scope="row" className="sticky left-0 z-10 bg-white px-4 py-4 text-left align-top font-medium text-muted">
                      Tindakan
                    </th>
                    {items.map((f) => (
                      <td key={f.id} className="border-l border-[#F0F0F3] px-4 py-4 align-top">
                        <div className="flex flex-col gap-2">
                          <Link
                            href={`/formasi/${f.id}`}
                            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-ink px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-ink/85"
                          >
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
