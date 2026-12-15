"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Building2, Clock3, Database, FileCheck2, GraduationCap, RefreshCw, Sparkles } from "lucide-react";
import { InstansiLogo } from "@/components/InstansiLogo";
import { num, relatif } from "@/lib/format";
import { Figures } from "./Figures";
import { Button, callApi, Empty, Panel, PanelHeader, SearchInput, Segmented, type Notify } from "./ui";

type RadarResponse = {
  summary: {
    totalFormasi: number;
    totalKuota: number;
    totalInstansi: number;
    totalProdi: number;
    totalJabatan: number;
    totalLokasi: number;
    edaranCount: number;
    edaranMatchedCount: number;
    latestChangeAt: string | null;
  };
  instansiList: {
    slug: string;
    nama: string;
    singkatan: string | null;
    logo: string | null;
    formasiCount: number;
    kuotaTotal: number;
    hasEdaran: boolean;
    latestChange: string | null;
  }[];
  recentChanges: {
    id: string;
    jabatan: string;
    instansiNama: string;
    instansiSlug: string;
    kuota: number;
    lastChanged: string;
  }[];
};

export function FormasiRadar({ notify }: { notify: Notify }) {
  const [data, setData] = useState<RadarResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [revalidating, setRevalidating] = useState(false);
  const [search, setSearch] = useState("");
  const [edaranFilter, setEdaranFilter] = useState<"ALL" | "HAS" | "MISSING">("ALL");

  const load = useCallback(async () => {
    setLoading(true);
    const r = await callApi<RadarResponse>("/api/admin/formasi-radar");
    setLoading(false);
    if (!r.ok) return notify(r.error, "error");
    setData(r.data);
  }, [notify]);

  useEffect(() => {
    void load();
  }, [load]);

  const revalidate = async () => {
    setRevalidating(true);
    const r = await callApi<{ revalidatedPaths: string[] }>("/api/admin/formasi-radar", "POST");
    setRevalidating(false);
    if (!r.ok) return notify(r.error, "error");
    notify(`Cache publik (${r.data.revalidatedPaths.length} rute + sitemap) berhasil disegarkan.`);
  };

  const filteredInstansi = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.instansiList.filter(
      (i) =>
        (edaranFilter === "ALL" || (edaranFilter === "HAS" ? i.hasEdaran : !i.hasEdaran)) &&
        (!q || i.nama.toLowerCase().includes(q) || (i.singkatan?.toLowerCase().includes(q) ?? false)),
    );
  }, [data, search, edaranFilter]);

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[108px] animate-pulse rounded-[18px] bg-white/80" />
          ))}
        </div>
        <div className="h-[320px] animate-pulse rounded-[20px] bg-white/80" />
      </div>
    );
  }

  if (!data) {
    return (
      <Panel>
        <Empty title="Gagal memuat Radar Formasi">
          <div className="mt-4">
            <Button variant="dark" onClick={() => void load()}>
              Muat Ulang
            </Button>
          </div>
        </Empty>
      </Panel>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[12.5px] text-[#64748B]">
          <span className="size-2 rounded-full bg-emerald-500" />
          <span>
            Dataset BKN aktif · {num(data.summary.totalLokasi)} lokasi penempatan · {num(data.summary.edaranCount)} surat edaran resmi
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" disabled={loading} onClick={() => void load()}>
            <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} /> Muat Ulang
          </Button>
          <Button variant="dark" size="sm" disabled={revalidating} onClick={() => void revalidate()}>
            <Sparkles className="size-3.5" /> {revalidating ? "Menyegarkan…" : "Revalidate Cache Publik"}
          </Button>
        </div>
      </div>

      <Figures
        items={[
          {
            label: "Total Formasi BKN",
            value: num(data.summary.totalFormasi),
            note: `${num(data.summary.totalKuota)} total kuota`,
            icon: Database,
            hero: true,
          },
          {
            label: "Instansi Terdaftar",
            value: num(data.summary.totalInstansi),
            note: `${num(data.summary.edaranMatchedCount)} ada surat edaran`,
            tone: "emerald",
            icon: Building2,
          },
          {
            label: "Jurusan & Jabatan",
            value: num(data.summary.totalProdi),
            note: `${num(data.summary.totalJabatan)} jenis jabatan`,
            icon: GraduationCap,
          },
          {
            label: "Pembaruan Terakhir",
            value: data.summary.latestChangeAt ? relatif(data.summary.latestChangeAt) : "—",
            note: "sinkronisasi data BKN",
            icon: Clock3,
          },
        ]}
      />

      <div className="grid items-stretch gap-4 xl:grid-cols-[1.45fr_1fr]">
        <Panel>
          <div className="space-y-3 border-b border-black/[0.05] p-5 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-semibold text-[#0F172A]">Direktori Instansi &amp; Surat Edaran</h2>
                <p className="text-[12px] text-[#64748B]">Pantau jumlah formasi, kuota, dan kelengkapan edaran per kementerian/badan</p>
              </div>
              <Segmented
                label="Filter edaran"
                value={edaranFilter}
                onChange={setEdaranFilter}
                options={[
                  { value: "ALL", label: `Semua (${data.instansiList.length})` },
                  { value: "HAS", label: `Ada Edaran (${data.summary.edaranMatchedCount})` },
                  { value: "MISSING", label: `Belum (${data.instansiList.length - data.summary.edaranMatchedCount})` },
                ]}
              />
            </div>
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Cari kementerian, badan, atau singkatan..."
              className="w-full"
            />
          </div>

          {filteredInstansi.length === 0 ? (
            <Empty title="Instansi tidak ditemukan" />
          ) : (
            <ul className="max-h-[540px] divide-y divide-black/[0.05] overflow-y-auto">
              {filteredInstansi.map((inst) => (
                <li
                  key={inst.slug}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[#F8F9FA] sm:px-6"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <InstansiLogo
                      logo={inst.logo}
                      singkatan={inst.singkatan || inst.nama.slice(0, 3).toUpperCase()}
                      nama={inst.nama}
                      size={36}
                    />
                    <div className="min-w-0">
                      <a
                        href={`/instansi/${inst.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 truncate text-[13px] font-semibold text-[#0F172A] hover:text-[#DC2626]"
                      >
                        <span className="truncate">{inst.nama}</span>
                        <ArrowUpRight className="size-3 shrink-0 text-[#94A3B8]" />
                      </a>
                      <p className="mt-0.5 text-[11.5px] text-[#64748B] tabular-nums">
                        {num(inst.formasiCount)} formasi · {num(inst.kuotaTotal)} kuota
                      </p>
                    </div>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      inst.hasEdaran ? "bg-emerald-50 text-emerald-700" : "bg-[#F4F5F7] text-[#64748B]"
                    }`}
                  >
                    {inst.hasEdaran && <FileCheck2 className="size-3" />}
                    {inst.hasEdaran ? "Ada Edaran" : "Belum Ada"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel>
          <PanelHeader title="Perubahan Formasi Terbaru" desc="15 formasi yang terakhir diperbarui dari sinkronisasi BKN" />
          {data.recentChanges.length === 0 ? (
            <Empty title="Belum ada catatan perubahan" />
          ) : (
            <ul className="divide-y divide-black/[0.05]">
              {data.recentChanges.map((f) => (
                <li key={f.id} className="flex items-start justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[#F8F9FA] sm:px-6">
                  <div className="min-w-0 flex-1">
                    <a
                      href={`/formasi/${f.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="line-clamp-1 text-[13px] font-semibold text-[#0F172A] hover:text-[#DC2626]"
                    >
                      {f.jabatan}
                    </a>
                    <p className="mt-0.5 truncate text-[12px] text-[#64748B]">{f.instansiNama}</p>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <span className="inline-block rounded-md bg-[#F4F5F7] px-2 py-0.5 text-[11.5px] font-semibold text-[#0F172A]">
                      {num(f.kuota)} kursi
                    </span>
                    <p className="mt-1 text-[11px] text-[#94A3B8]" suppressHydrationWarning>
                      {relatif(f.lastChanged)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
