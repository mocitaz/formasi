"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Briefcase, Building2, FileWarning, Users } from "lucide-react";
import { InstansiLogo } from "@/components/InstansiLogo";
import { num, relatif } from "@/lib/format";
import { PageHeader, StatCards, StatusText, TabLabel } from "./page";
import { Button, callApi, Empty, Panel, SearchInput, Segmented, Select, type Notify } from "./ui";
import { ListLoading } from "./Loading";

type RadarResponse = {
  sync: { checkedAt: string | null; lastAttemptAt: string | null; failStreak: number; lastError: string | null } | null;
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
    formasi: number;
    lastChanged: string;
  }[];
};

export function FormasiRadar({ notify }: { notify: Notify }) {
  const [data, setData] = useState<RadarResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [revalidating, setRevalidating] = useState(false);
  const [tab, setTab] = useState<"instansi" | "changes">("instansi");
  const [search, setSearch] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [now] = useState(() => Date.now());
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

  const runNow = async () => {
    setSyncing(true);
    const r = await callApi<{ changed: boolean }>("/api/admin/formasi-radar", "POST", { action: "sync" });
    setSyncing(false);
    if (!r.ok) notify(r.error, "error");
    else notify(r.data.changed ? "Data formasi diperbarui." : "Sinkron berhasil, tidak ada perubahan.");
    await load();
  };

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

  if (loading && !data) return <ListLoading />;

  if (!data) {
    return (
      <Panel>
        <Empty title="Gagal memuat Radar Formasi">
          <div className="mt-4">
            <Button variant="primary" onClick={() => void load()}>
              Muat ulang
            </Button>
          </div>
        </Empty>
      </Panel>
    );
  }

  const checked = data.sync?.checkedAt;
  const stale = !checked || now - Date.parse(checked) > 24 * 3600_000;

  const failing = data.sync?.failStreak ?? 0;
  const missing = data.instansiList.length - data.summary.edaranMatchedCount;

  return (
    <div className="mx-auto max-w-[1160px] space-y-5">
      <PageHeader title="Radar formasi" desc={`${checked ? `Terakhir disinkronkan ${relatif(checked)}` : "Belum pernah berhasil sinkron"}${stale && checked ? ", sudah lebih dari sehari" : ""}`}>
        <Button disabled={revalidating} onClick={() => void revalidate()}>{revalidating ? "Menyegarkan…" : "Segarkan halaman publik"}</Button>
        <Button variant="primary" disabled={syncing} onClick={() => void runNow()}>{syncing ? "Menyinkronkan…" : "Jalankan sinkron"}</Button>
      </PageHeader>

      {failing > 0 && (
        <p role="alert" className="rounded-xl bg-amber-50 px-4 py-3 text-[13px] text-amber-950 [overflow-wrap:anywhere]">Sinkron gagal {num(failing)} kali berturut-turut.{data.sync?.lastError && ` Pesan terakhir: ${data.sync.lastError}`}</p>
      )}

      <StatCards items={[
        { label: "Kuota", value: num(data.summary.totalKuota), note: `dari ${num(data.summary.totalFormasi)} formasi`, icon: Users, tone: "blue" },
        { label: "Instansi", value: num(data.summary.totalInstansi), note: `${num(data.summary.totalLokasi)} lokasi`, icon: Building2, tone: "violet" },
        { label: "Jabatan", value: num(data.summary.totalJabatan), note: `${num(data.summary.totalProdi)} jurusan`, icon: Briefcase, tone: "green" },
        { label: "Tanpa edaran", value: num(missing), note: missing ? "instansi" : "semua sudah ada", icon: FileWarning, tone: "red", active: edaranFilter === "MISSING", onClick: () => { setEdaranFilter(edaranFilter === "MISSING" ? "ALL" : "MISSING"); setTab("instansi"); } },
      ]} />

      <Panel>
        <div className="flex flex-wrap items-center gap-2 p-4 pb-3 sm:p-5 sm:pb-3">
          <Segmented label="Data formasi" value={tab} onChange={setTab} options={[
            { value: "instansi", label: <TabLabel n={num(data.instansiList.length)}>Instansi</TabLabel> },
            { value: "changes", label: <TabLabel n={num(data.recentChanges.length)}>Baru berubah</TabLabel> },
          ]} />
          {tab === "instansi" && (
            <>
              <SearchInput value={search} onChange={setSearch} placeholder="Cari instansi atau singkatan" className="w-full sm:ml-auto sm:w-60" />
              <Select aria-label="Surat edaran" value={edaranFilter} onChange={(e) => setEdaranFilter(e.target.value as typeof edaranFilter)} className="w-44">
                <option value="ALL">Semua edaran</option>
                <option value="HAS">Ada edaran ({num(data.summary.edaranMatchedCount)})</option>
                <option value="MISSING">Belum ada ({num(missing)})</option>
              </Select>
            </>
          )}
        </div>

        <div className="px-4 pb-4 sm:px-5">
          {tab === "instansi" ? (filteredInstansi.length === 0 ? <Empty title="Instansi tidak ditemukan" /> : (
            <ul className="max-h-[640px] divide-y divide-slate-100 overflow-y-auto">
              {filteredInstansi.map((inst) => (
                <li key={inst.slug} className="flex items-center gap-3 px-3 py-3 text-[12.5px]">
                  <InstansiLogo logo={inst.logo} singkatan={inst.singkatan || inst.nama.slice(0, 3).toUpperCase()} nama={inst.nama} size={32} />
                  <div className="min-w-0 flex-1">
                    <a href={`/instansi/${inst.slug}`} target="_blank" rel="noopener noreferrer" className="block truncate text-[13px] text-slate-900 hover:text-maroon-700">{inst.nama}</a>
                    <p className="text-[12px] text-slate-400 tabular-nums">{num(inst.formasiCount)} formasi · {num(inst.kuotaTotal)} kuota</p>
                  </div>
                  <StatusText tone={inst.hasEdaran ? "green" : "slate"}>{inst.hasEdaran ? "Ada edaran" : "Belum ada"}</StatusText>
                </li>
              ))}
            </ul>
          )) : data.recentChanges.length === 0 ? <Empty title="Belum ada catatan perubahan" /> : (
            <ul className="divide-y divide-slate-100">
              {data.recentChanges.map((f) => (
                <li key={f.id} className="flex items-center gap-4 px-3 py-3 text-[12.5px]">
                  <div className="min-w-0 flex-1">
                    <a href={`/formasi/${f.id}`} target="_blank" rel="noopener noreferrer" className="block truncate text-[13px] text-slate-900 hover:text-maroon-700">{f.jabatan}</a>
                    <p className="truncate text-[12px] text-slate-400">{f.instansiNama}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-slate-700 tabular-nums">{num(f.kuota)} kuota</p>
                    <time className="text-[12px] text-slate-400" suppressHydrationWarning>{relatif(f.lastChanged)}</time>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Panel>
    </div>
  );
}
