"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Copy, RefreshCw } from "lucide-react";
import type { ChatInsightsSummary } from "@/lib/chat/insights";
import { num, relatif } from "@/lib/format";
import { BarList, heroPrimary, HeroRange, PageHero } from "./PageHero";
import { Button, callApi, Empty, Panel, PanelHeader, SearchInput, Select, type Notify } from "./ui";
import { PageLoading } from "./Loading";

const RANGES = [
  { value: "7", label: "7 hari" },
  { value: "14", label: "14 hari" },
  { value: "30", label: "30 hari" },
] as const;

export function ChatInsights({ notify }: { notify: Notify }) {
  const [data, setData] = useState<ChatInsightsSummary | null>(null);
  const [days, setDays] = useState<7 | 14 | 30>(14);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [mark, setMark] = useState<"ALL" | "BAD" | "FAQ" | "ARTICLE">("ALL");
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const load = useCallback(
    async (targetDays: number) => {
      setLoading(true);
      const r = await callApi<ChatInsightsSummary>(`/api/admin/chat-insights?days=${targetDays}`);
      setLoading(false);
      if (!r.ok) return notify(r.error, "error");
      setData(r.data);
    },
    [notify],
  );

  useEffect(() => {
    void load(14);
  }, [load]);

  const copyIdea = (question: string) => {
    void navigator.clipboard?.writeText(question).then(() => {
      setCopiedText(question);
      notify("Pertanyaan disalin sebagai ide konten / artikel SEO.");
      setTimeout(() => setCopiedText((cur) => (cur === question ? null : cur)), 2000);
    });
  };

  const filteredLogs = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    const logs = data.recentLogs.filter((l) => mark === "ALL" || l.flag === mark);
    if (!q) return logs;
    return logs.filter(
      (l) =>
        l.question.toLowerCase().includes(q) ||
        l.topic.toLowerCase().includes(q) ||
        l.pathname.toLowerCase().includes(q),
    );
  }, [data, search, mark]);

  const setFlag = async (id: string, flag: string) => {
    const r = await callApi("/api/admin/chat-insights", "POST", { id, flag: flag || null });
    if (!r.ok) return notify(r.error, "error");
    setData((d) => d && { ...d, recentLogs: d.recentLogs.map((l) => (l.id === id ? { ...l, flag: (flag || null) as typeof l.flag } : l)) });
  };

  if (loading && !data) return <PageLoading />;

  if (!data) {
    return (
      <Panel>
        <Empty title="Gagal memuat Insight AI Chat">
          <div className="mt-4">
            <Button variant="dark" onClick={() => void load(days)}>
              Muat Ulang
            </Button>
          </div>
        </Empty>
      </Panel>
    );
  }

  const flagged = data.recentLogs.filter((l) => l.flag).length;
  const rt = data.runtime;

  return (
    <div aria-busy={loading} className="space-y-4 sm:space-y-5">
      <PageHero
        eyebrow="Insight AI Chat"
        title={data.totalQuestions ? `${num(data.totalQuestions)} pertanyaan ke Zoey` : "Belum ada pertanyaan ke Zoey"}
        detail={data.topics[0] ? `Paling banyak soal ${data.topics[0].topic}, ${data.topics[0].pct}% dari semua pertanyaan.` : "Pertanyaan peserta terkumpul di sini sebagai bahan konten."}
        art="peserta-cpns"
        actions={
          <>
            <button type="button" className={heroPrimary} disabled={loading} onClick={() => void load(days)}>
              <RefreshCw aria-hidden className={`size-4 ${loading ? "animate-spin" : ""}`} /> Muat ulang
            </button>
            <HeroRange value={String(days) as "7" | "14" | "30"} options={RANGES} disabled={loading} onChange={(v) => { const n = Number(v) as 7 | 14 | 30; setDays(n); void load(n); }} />
          </>
        }
        stats={[
          { label: "Pakai data asli", value: `${data.toolHitRatePct}%`, note: "mencari formasi atau jadwal dulu" },
          { label: "Gagal terjawab", value: num(data.fallbackCount), note: data.fallbackCount ? "perlu dievaluasi" : "semua terjawab", warn: data.fallbackCount > 0 },
          { label: "Ditandai", value: num(flagged), note: "dari 50 terbaru" },
          { label: "Jawaban buruk", value: num(data.recentLogs.filter((l) => l.flag === "BAD").length), note: "klik untuk menyaring", active: mark === "BAD", onClick: () => setMark(mark === "BAD" ? "ALL" : "BAD") },
        ]}
      />

      <dl className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[
          ["Sedang dijawab", `${num(rt.active)} dari ${num(rt.capacity)}`, `${num(rt.rejected)} ditolak saat penuh`],
          ["Lama menjawab", rt.avgMs === null ? "–" : `${(rt.avgMs / 1000).toFixed(1).replace(".", ",")} dtk`, `${num(rt.cancelled)} dibatalkan peserta`],
          ["Kegagalan", rt.errorPct === null ? "–" : `${rt.errorPct}%`, `${num(rt.timeouts)} lewat batas waktu`],
          ["Token terpakai", rt.reportedTurns ? num(rt.tokens) : "–", `dari ${num(rt.turns)} panggilan`],
        ].map(([label, value, note]) => (
          <div key={label} className="rounded-[20px] bg-white p-4 shadow-[0_3px_18px_#401a2008]">
            <dt className="text-[12px] text-slate-500">{label}</dt>
            <dd className="mt-1.5 text-[20px] leading-none font-semibold tracking-[-0.03em] text-slate-900 tabular-nums">{value}</dd>
            <dd className="mt-1.5 text-[11.5px] text-slate-500">{note}</dd>
          </div>
        ))}
      </dl>

      <div className="grid items-stretch gap-4 sm:gap-5 xl:grid-cols-2">
        <Panel className="flex flex-col">
          <PanelHeader title="Paling sering ditanyakan" desc="Salin untuk jadi ide artikel atau konten." />
          {data.topQuestions.length === 0 ? <Empty title="Belum ada pertanyaan di rentang ini" /> : (
            <ul className="max-h-[420px] flex-1 divide-y divide-black/[0.05] overflow-y-auto">
              {data.topQuestions.map((item, i) => (
                <li key={`${item.question}-${i}`} className="flex items-center gap-3 px-5 py-3">
                  <b className="grid size-9 shrink-0 place-items-center rounded-xl bg-maroon-50 text-[13px] font-semibold text-maroon-700 tabular-nums" title="Berapa kali ditanyakan">{num(item.count)}×</b>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-[13px] font-medium text-slate-900">{item.question}</p>
                    <p className="text-[11.5px] text-slate-500" suppressHydrationWarning>{item.topic} · {relatif(item.lastAskedAt)}</p>
                  </div>
                  <Button size="sm" aria-label={`Salin: ${item.question}`} onClick={() => copyIdea(item.question)}>
                    {copiedText === item.question ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />} {copiedText === item.question ? "Tersalin" : "Salin"}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel className="flex flex-col">
          <PanelHeader title="Topik" desc="Yang paling membingungkan peserta." />
          {data.topics.length === 0 ? <Empty title="Belum ada data topik" /> : (
            <BarList rows={data.topics.map((t) => ({ key: t.topic, label: t.topic, size: t.count, value: `${t.pct}%`, note: `${num(t.count)} pertanyaan` }))} />
          )}
        </Panel>
      </div>

      {/* Recent Raw Chat Questions */}
      <Panel>
        <PanelHeader
          title="Pertanyaan terbaru"
          desc="50 terakhir, tandai yang jawabannya buruk atau layak jadi konten."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Select aria-label="Tanda" value={mark} onChange={(e) => setMark(e.target.value as typeof mark)} className="!w-44">
                <option value="ALL">Semua pertanyaan</option>
                <option value="BAD">Jawaban buruk</option>
                <option value="FAQ">Ide FAQ</option>
                <option value="ARTICLE">Ide artikel</option>
              </Select>
              <SearchInput value={search} onChange={setSearch} placeholder="Cari pertanyaan, topik, atau halaman..." className="w-full sm:w-72" />
            </div>
          }
        />
        {filteredLogs.length === 0 ? (
          <Empty title={data.recentLogs.length === 0 ? "Belum ada percakapan tercatat" : "Tidak ada pertanyaan yang cocok"} />
        ) : (
          <ul className="divide-y divide-black/[0.05]">
            {filteredLogs.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50 sm:px-6">
                <div className="min-w-0 flex-1 basis-72">
                  <p className="text-[13px] font-medium text-slate-900 wrap-anywhere">{l.question}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11.5px] text-slate-500">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700">{l.topic}</span>
                    <span className="font-mono text-slate-400">{l.pathname}</span>
                    {l.toolsUsed.length > 0 && (
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                        {l.toolsUsed.join(", ")}
                      </span>
                    )}
                  </div>
                </div>
                <span className="shrink-0 text-[11.5px] text-slate-400" suppressHydrationWarning>
                  {relatif(l.createdAt)}
                </span>
                <Select aria-label={`Tandai: ${l.question}`} value={l.flag ?? ""} onChange={(e) => void setFlag(l.id, e.target.value)} className="!w-36">
                  <option value="">Tandai…</option>
                  <option value="BAD">Jawaban buruk</option>
                  <option value="FAQ">Ide FAQ</option>
                  <option value="ARTICLE">Ide artikel</option>
                </Select>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
