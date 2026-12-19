"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, ExternalLink, FileCheck2, MinusCircle, Search, X } from "lucide-react";
import { InstansiLogo } from "./InstansiLogo";
import { num } from "@/lib/format";

export type PadananStatus = "resmi" | "info" | "tidak_tersedia";

export type PadananRow = {
  slug: string;
  nama: string;
  singkatan: string;
  logo: string | null;
  totalFormasi: number;
  totalKuota: number;
  status: PadananStatus;
  sumberLabel: string | null;
  sumberUrl: string | null;
  catatan: string;
};

type FilterKey = "semua" | PadananStatus;

const STATUS_META: Record<
  PadananStatus,
  { label: string; pillCls: string; icon: "check" | "warn" | "none" }
> = {
  resmi: {
    label: "Tersedia Resmi",
    pillCls: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15",
    icon: "check",
  },
  info: {
    label: "Info IG · Belum Ada SK",
    pillCls: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/20",
    icon: "warn",
  },
  tidak_tersedia: {
    label: "Tidak Tersedia",
    pillCls: "bg-[#F0F0F3] text-muted",
    icon: "none",
  },
};

export function PadananClient({ rows, updatedLabel }: { rows: PadananRow[]; updatedLabel: string }) {
  const [filter, setFilter] = useState<FilterKey>("semua");
  const [q, setQ] = useState("");

  const counts = useMemo(() => {
    let resmi = 0;
    let info = 0;
    let tidakTersedia = 0;
    for (const r of rows) {
      if (r.status === "resmi") resmi++;
      else if (r.status === "info") info++;
      else tidakTersedia++;
    }
    return { semua: rows.length, resmi, info, tidak_tersedia: tidakTersedia };
  }, [rows]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter !== "semua" && r.status !== filter) return false;
      if (!query) return true;
      return (
        r.nama.toLowerCase().includes(query) ||
        r.singkatan.toLowerCase().includes(query) ||
        r.catatan.toLowerCase().includes(query)
      );
    });
  }, [rows, filter, q]);

  const tabs: { key: FilterKey; label: string; count: number }[] = [
    { key: "semua", label: "Semua", count: counts.semua },
    { key: "resmi", label: "Tersedia Resmi", count: counts.resmi },
    { key: "info", label: "Belum Ada SK", count: counts.info },
    { key: "tidak_tersedia", label: "Tidak Tersedia", count: counts.tidak_tersedia },
  ];

  return (
    <div className="space-y-5">
      {/* Toolbar: Filter status + Search */}
      <div className="rounded-[20px] bg-[#F5F5F7] p-2 sm:rounded-[24px] sm:p-3">
        <div className="flex flex-col gap-2.5 rounded-2xl bg-white p-2.5 sm:flex-row sm:items-center sm:justify-between sm:p-3">
          <div
            role="tablist"
            aria-label="Filter status padanan"
            className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible sm:pb-0"
          >
            {tabs.map((t) => {
              const on = filter === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setFilter(t.key)}
                  className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-medium transition-colors ${
                    on ? "bg-ink text-white" : "bg-[#F5F5F7] text-ink/75 hover:bg-[#EDEDF0] hover:text-ink"
                  }`}
                >
                  <span>{t.label}</span>
                  <span
                    className={`rounded-md px-1.5 py-px text-[11px] font-semibold tabular-nums ${
                      on ? "bg-white/20 text-white" : "bg-white text-muted"
                    }`}
                  >
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>

          <label className="flex h-9 items-center gap-2 rounded-xl bg-[#F5F5F7] px-3 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#DC2626]/25 sm:w-64">
            <Search aria-hidden className="size-3.5 shrink-0 text-muted" />
            <span className="sr-only">Cari instansi</span>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari instansi (mis. Kemenkeu, BPS)…"
              className="min-w-0 flex-1 bg-transparent text-[12.5px] text-ink placeholder:text-muted focus:outline-none"
            />
            {q && (
              <button type="button" onClick={() => setQ("")} aria-label="Hapus pencarian" className="text-muted hover:text-ink">
                <X className="size-3.5" />
              </button>
            )}
          </label>
        </div>

        {/* Daftar Instansi */}
        <div className="mt-2 overflow-hidden rounded-2xl bg-white">
          {filtered.length === 0 ? (
            <div className="px-5 py-10 text-center text-[13px] text-muted">Instansi tidak ditemukan.</div>
          ) : (
            <ul className="divide-y divide-[#F0F0F3]">
              {filtered.map((r, idx) => {
                const st = STATUS_META[r.status];
                const isAvailable = r.status === "resmi";
                const isInfo = r.status === "info";
                return (
                  <li
                    key={r.slug}
                    className={`flex flex-col gap-2.5 px-3.5 py-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5 sm:py-4 ${
                      isAvailable ? "bg-emerald-50/[0.22] hover:bg-emerald-50/[0.4]" : isInfo ? "bg-amber-50/[0.25] hover:bg-amber-50/[0.45]" : "hover:bg-[#FAFAFB]"
                    }`}
                  >
                    <div className="flex min-w-0 items-start gap-3.5">
                      <span className="mt-0.5 inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#F5F5F7] ring-1 ring-inset ring-black/[0.04]">
                        <InstansiLogo nama={r.nama} logo={r.logo} singkatan={r.singkatan} size={26} />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="text-[11.5px] font-semibold text-muted tabular-nums">#{idx + 1}</span>
                          <Link
                            href={`/instansi/${r.slug}`}
                            prefetch={false}
                            className="text-[14.5px] font-semibold leading-snug tracking-[-0.01em] text-ink transition-colors hover:text-[#DC2626] sm:text-[15px]"
                          >
                            {r.nama}
                          </Link>
                          <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${st.pillCls}`}>
                            {st.icon === "check" && <CheckCircle2 aria-hidden className="size-3" />}
                            {st.icon === "warn" && <AlertTriangle aria-hidden className="size-3" />}
                            {st.icon === "none" && <MinusCircle aria-hidden className="size-3" />}
                            {st.label}
                          </span>
                        </div>

                        <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">{r.catatan}</p>

                        <p className="mt-1 text-[11.5px] text-muted tabular-nums">
                          {r.singkatan} · {num(r.totalKuota)} kuota ({num(r.totalFormasi)} formasi)
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2 pl-[54px] sm:pl-0">
                      {r.sumberUrl && (
                        <a
                          href={r.sumberUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-[12.5px] font-semibold transition-colors ${
                            isAvailable
                              ? "bg-ink text-white hover:bg-slate-800"
                              : "border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                          }`}
                        >
                          <FileCheck2 aria-hidden className="size-3.5 shrink-0" />
                          <span>{r.sumberLabel ?? "Buka Sumber Resmi"}</span>
                          <ExternalLink aria-hidden className="size-3 shrink-0 opacity-75" />
                        </a>
                      )}
                      <Link
                        href={`/instansi/${r.slug}`}
                        prefetch={false}
                        className="inline-flex h-9 items-center rounded-xl bg-[#F5F5F7] px-3 text-[12px] font-medium text-ink transition-colors hover:bg-[#EDEDF0]"
                      >
                        Lihat Formasi
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="border-t border-[#F0F0F3] bg-[#FAFAFB] px-4 py-3 text-[11.5px] leading-relaxed text-muted sm:px-5">
            Pemantauan terakhir: <strong className="font-semibold text-ink">{updatedLabel}</strong>. Daftar ini dapat bertambah jika instansi lain merilis SK/pengumuman padanan baru selama masa pendaftaran.
          </div>
        </div>
      </div>

      {/* Panduan Singkat Anti-TMS */}
      <section className="rounded-[24px] bg-[#F5F5F7] p-3">
        <div className="rounded-2xl bg-white p-5">
          <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-ink">
            Cara Aman Mendaftar Menggunakan Padanan Jurusan (Anti-TMS)
          </h2>
          <ol className="mt-3 space-y-2.5 text-[13px] leading-relaxed text-slate-600">
            <li className="flex gap-2.5">
              <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-md bg-red-50 text-[11.5px] font-bold text-[#DC2626]">
                1
              </span>
              <span>
                <strong className="font-semibold text-ink">Pastikan tertulis di dokumen resmi instansi:</strong> Hanya gunakan penyetaraan jika nama prodi di ijazahmu tercantum eksplisit pada PDF/laman padanan resmi instansi. Jika instansi berstatus <em>Tidak Tersedia</em>, wajib pakai nama prodi persis seperti di SSCASN.
              </span>
            </li>
            <li className="flex gap-2.5">
              <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-md bg-red-50 text-[11.5px] font-bold text-[#DC2626]">
                2
              </span>
              <span>
                <strong className="font-semibold text-ink">Pilih kualifikasi utama di dropdown Pendidikan SSCASN:</strong> Di menu pilihan formasi SSCASN, pilih kualifikasi pendidikan utama yang dipadankan dengan jurusannmu agar formasi muncul — namun pada kolom isian data ijazah, tetap ketik nama program studi asli sesuai ijazah.
              </span>
            </li>
            <li className="flex gap-2.5">
              <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-md bg-red-50 text-[11.5px] font-bold text-[#DC2626]">
                3
              </span>
              <span>
                <strong className="font-semibold text-ink">Konfirmasi helpdesk bila status masih ambigu:</strong> Khusus instansi yang baru merilis info via media sosial tanpa SK tertulis, pastikan konfirmasi ke helpdesk resmi instansi sebelum klik akhiri pendaftaran.
              </span>
            </li>
          </ol>
        </div>
      </section>
    </div>
  );
}
