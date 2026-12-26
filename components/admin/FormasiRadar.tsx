"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { InstansiLogo } from "@/components/InstansiLogo";
import { num, relatif } from "@/lib/format";
import { heroPrimary, heroSecondary, PageHero } from "./PageHero";
import { Badge, Button, callApi, Empty, Panel, PanelHeader, SearchInput, Select, type Notify } from "./ui";
import { PageLoading } from "./Loading";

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

  if (loading && !data) return <PageLoading />;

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

  const checked = data.sync?.checkedAt;
  const stale = !checked || now - Date.parse(checked) > 24 * 3600_000;

  const failing = data.sync?.failStreak ?? 0;
  const missing = data.instansiList.length - data.summary.edaranMatchedCount;
  const pick = (v: typeof edaranFilter) => setEdaranFilter(edaranFilter === v ? "ALL" : v);

  return (
    <div className="space-y-4 sm:space-y-5">
      <PageHero
        eyebrow="Radar formasi"
        title={failing ? `Sinkron gagal ${num(failing)}× berturut-turut` : stale ? "Data lebih dari sehari belum disinkronkan" : `${num(data.summary.totalFormasi)} formasi, data terbaru`}
        detail={`${checked ? `Terakhir berhasil ${relatif(checked)}.` : "Belum pernah berhasil sinkron."}${failing ? " Lihat rincian di bawah." : ""}`}
        art="cpns-duo-banner"
        actions={
          <>
            <button type="button" className={heroPrimary} disabled={syncing} onClick={() => void runNow()}>
              <RefreshCw aria-hidden className={`size-4 ${syncing ? "animate-spin" : ""}`} /> {syncing ? "Menyinkronkan…" : "Jalankan sinkron"}
            </button>
            <button type="button" className={heroSecondary} disabled={revalidating} onClick={() => void revalidate()}>{revalidating ? "Menyegarkan…" : "Segarkan halaman publik"}</button>
          </>
        }
        stats={[
          { label: "Kuota", value: num(data.summary.totalKuota), note: `dari ${num(data.summary.totalFormasi)} formasi` },
          { label: "Instansi", value: num(data.summary.totalInstansi), note: `${num(data.summary.totalLokasi)} lokasi penempatan` },
          { label: "Jabatan", value: num(data.summary.totalJabatan), note: `${num(data.summary.totalProdi)} jurusan` },
          { label: "Belum ada edaran", value: num(missing), note: "klik untuk melihat", warn: missing > 0, active: edaranFilter === "MISSING", onClick: () => pick("MISSING") },
        ]}
      />

      {failing > 0 && data.sync?.lastError && (
        <p role="alert" className="rounded-2xl bg-amber-50 px-4 py-2.5 text-[13px] text-amber-950 [overflow-wrap:anywhere]">Pesan kegagalan terakhir: {data.sync.lastError}</p>
      )}

      <div className="grid items-stretch gap-4 sm:gap-5 xl:grid-cols-2">
        <Panel className="flex flex-col">
          <PanelHeader title="Instansi dan surat edaran" desc="Diurutkan menurut kuota terbanyak." />
          <div className="grid gap-2.5 border-b border-black/[0.05] p-4 sm:grid-cols-[minmax(0,1fr)_190px] sm:px-5">
            <SearchInput value={search} onChange={setSearch} placeholder="Cari instansi atau singkatan…" />
            <Select aria-label="Surat edaran" value={edaranFilter} onChange={(e) => setEdaranFilter(e.target.value as typeof edaranFilter)}>
              <option value="ALL">Semua ({num(data.instansiList.length)})</option>
              <option value="HAS">Ada edaran ({num(data.summary.edaranMatchedCount)})</option>
              <option value="MISSING">Belum ada ({num(missing)})</option>
            </Select>
          </div>
          {filteredInstansi.length === 0 ? <Empty title="Instansi tidak ditemukan" /> : (
            <ul className="h-[520px] divide-y divide-black/[0.05] overflow-y-auto">
              {filteredInstansi.map((inst) => (
                <li key={inst.slug} className="flex items-center gap-3 px-5 py-3">
                  <InstansiLogo logo={inst.logo} singkatan={inst.singkatan || inst.nama.slice(0, 3).toUpperCase()} nama={inst.nama} size={36} />
                  <div className="min-w-0 flex-1">
                    <a href={`/instansi/${inst.slug}`} target="_blank" rel="noopener noreferrer" className="block truncate text-[13px] font-semibold text-slate-900 hover:text-maroon-700">{inst.nama}</a>
                    <p className="text-[11.5px] text-slate-500 tabular-nums">{num(inst.formasiCount)} formasi · {num(inst.kuotaTotal)} kuota</p>
                  </div>
                  <Badge tone={inst.hasEdaran ? "green" : "neutral"}>{inst.hasEdaran ? "Ada edaran" : "Belum ada"}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel className="flex flex-col">
          <PanelHeader title="Jabatan yang baru berubah" desc="15 terakhir dari BKN, angka di kiri adalah kuotanya." />
          {data.recentChanges.length === 0 ? <Empty title="Belum ada catatan perubahan" /> : (
            <ul className="h-[588px] flex-1 divide-y divide-black/[0.05] overflow-y-auto">
              {data.recentChanges.map((f) => (
                <li key={f.id} className="flex items-center gap-3 px-5 py-3">
                  <b className="grid h-10 min-w-12 shrink-0 place-items-center rounded-xl bg-maroon-50 px-2 text-[14px] font-semibold text-maroon-700 tabular-nums" title="Kuota">{num(f.kuota)}</b>
                  <div className="min-w-0 flex-1">
                    <a href={`/formasi/${f.id}`} target="_blank" rel="noopener noreferrer" className="block truncate text-[13px] font-semibold text-slate-900 hover:text-maroon-700">{f.jabatan}</a>
                    <p className="truncate text-[11.5px] text-slate-500">{f.instansiNama} · {num(f.formasi)} formasi</p>
                  </div>
                  <time className="shrink-0 text-[11.5px] text-slate-400" suppressHydrationWarning>{relatif(f.lastChanged)}</time>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
