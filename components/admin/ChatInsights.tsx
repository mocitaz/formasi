"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CircleAlert, Database, MessageCircle, ThumbsDown } from "lucide-react";
import type { ChatInsightsSummary } from "@/lib/chat/insights";
import { num, relatif } from "@/lib/format";
import { CountList, PageHeader, StatCards } from "./page";
import { ReloadButton, useRefreshStatus } from "./Refresh";
import { Button, callApi, Empty, Panel, SearchInput, Segmented, Select, type Notify } from "./ui";
import { ListLoading } from "./Loading";

const RANGES = [
  { value: "7", label: "7 hari" },
  { value: "14", label: "14 hari" },
  { value: "30", label: "30 hari" },
] as const;

export function ChatInsights({ notify }: { notify: Notify }) {
  const [data, setData] = useState<ChatInsightsSummary | null>(null);
  const [days, setDays] = useState<7 | 14 | 30>(14);
  const [loading, setLoading] = useState(true);
  useRefreshStatus(loading && Boolean(data));
  const [tab, setTab] = useState<"latest" | "top" | "topics" | "runtime">("latest");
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

  if (loading && !data) return <ListLoading />;

  if (!data) {
    return (
      <Panel>
        <Empty title="Gagal memuat Insight AI Chat">
          <div className="mt-4">
            <Button variant="primary" onClick={() => void load(days)}>
              Muat ulang
            </Button>
          </div>
        </Empty>
      </Panel>
    );
  }

  const rt = data.runtime;

  return (
    <div className="mx-auto max-w-[1160px] space-y-5">
      <PageHeader title="Insight AI Chat" desc={data.topics[0] ? `Paling banyak ditanyakan: ${data.topics[0].topic}, ${data.topics[0].pct}%` : "Pertanyaan peserta ke Zoey terkumpul di sini"}>
        <ReloadButton busy={loading} stamp={data.topics} onClick={() => void load(days)} />
        <Select aria-label="Rentang waktu" value={String(days)} disabled={loading} onChange={(e) => { const n = Number(e.target.value) as 7 | 14 | 30; setDays(n); void load(n); }} className="w-28">
          {RANGES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </Select>
      </PageHeader>

      <StatCards items={[
        { label: "Pertanyaan", value: num(data.totalQuestions), note: `dalam ${days} hari`, icon: MessageCircle, tone: "blue" },
        { label: "Pakai data asli", value: `${data.toolHitRatePct}%`, note: "dari semua jawaban", icon: Database, tone: "green" },
        { label: "Gagal terjawab", value: num(data.fallbackCount), note: data.fallbackCount ? "perlu dievaluasi" : "semua terjawab", icon: CircleAlert, tone: "amber" },
        { label: "Jawaban buruk", value: num(data.recentLogs.filter((l) => l.flag === "BAD").length), note: "dari 50 terbaru", icon: ThumbsDown, tone: "red", active: mark === "BAD", onClick: () => { setMark(mark === "BAD" ? "ALL" : "BAD"); setTab("latest"); } },
      ]} />

      <Panel>
        <div className="flex flex-wrap items-center gap-2 p-4 pb-3 sm:p-5 sm:pb-3">
          <Segmented label="Rincian percakapan" value={tab} onChange={setTab} options={[
            { value: "latest", label: "Terbaru" },
            { value: "top", label: "Sering ditanyakan" },
            { value: "topics", label: "Topik" },
            { value: "runtime", label: "Kinerja" },
          ]} />
          {tab === "latest" && (
            <>
              <SearchInput value={search} onChange={setSearch} placeholder="Cari pertanyaan atau topik" className="w-full sm:ml-auto sm:w-56" />
              <Select aria-label="Tanda" value={mark} onChange={(e) => setMark(e.target.value as typeof mark)} className="w-44">
                <option value="ALL">Semua tanda</option>
                <option value="BAD">Jawaban buruk</option>
                <option value="FAQ">Ide FAQ</option>
                <option value="ARTICLE">Ide artikel</option>
              </Select>
            </>
          )}
        </div>

        <div className="px-5 pb-5 sm:px-6">
          {tab === "latest" && (filteredLogs.length === 0 ? <Empty title={data.recentLogs.length === 0 ? "Belum ada percakapan tercatat" : "Tidak ada pertanyaan yang cocok"} /> : (
            <ul className="divide-y divide-slate-100">
              {filteredLogs.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3.5">
                  <div className="min-w-0 flex-1 basis-72">
                    <p className="text-[13px] text-slate-900 wrap-anywhere">{l.question}</p>
                    <p className="mt-0.5 text-[12px] text-slate-400 wrap-anywhere" suppressHydrationWarning>
                      {l.topic} · {l.pathname}{l.toolsUsed.length > 0 && ` · ${l.toolsUsed.join(", ")}`} · {relatif(l.createdAt)}
                    </p>
                  </div>
                  <Select aria-label={`Tandai: ${l.question}`} value={l.flag ?? ""} onChange={(e) => void setFlag(l.id, e.target.value)} className="w-36">
                    <option value="">Tandai</option>
                    <option value="BAD">Jawaban buruk</option>
                    <option value="FAQ">Ide FAQ</option>
                    <option value="ARTICLE">Ide artikel</option>
                  </Select>
                </li>
              ))}
            </ul>
          ))}

          {tab === "top" && (data.topQuestions.length === 0 ? <Empty title="Belum ada pertanyaan di rentang ini" /> : (
            <ul className="divide-y divide-slate-100">
              {data.topQuestions.map((item, i) => (
                <li key={`${item.question}-${i}`} className="flex items-center gap-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-[13px] text-slate-900">{item.question}</p>
                    <p className="mt-0.5 text-[12px] text-slate-400" suppressHydrationWarning>{num(item.count)} kali · {item.topic} · {relatif(item.lastAskedAt)}</p>
                  </div>
                  <Button size="sm" aria-label={`Salin: ${item.question}`} onClick={() => copyIdea(item.question)}>{copiedText === item.question ? "Tersalin" : "Salin"}</Button>
                </li>
              ))}
            </ul>
          ))}

          {tab === "topics" && (data.topics.length === 0 ? <Empty title="Belum ada data topik" /> : (
            <CountList rows={data.topics.map((t) => ({ key: t.topic, label: t.topic, note: `${num(t.count)} pertanyaan`, value: `${t.pct}%` }))} />
          ))}

          {tab === "runtime" && (
            <CountList rows={[
              { key: "active", label: "Sedang dijawab", note: `${num(rt.rejected)} ditolak saat penuh`, value: `${num(rt.active)} dari ${num(rt.capacity)}` },
              { key: "speed", label: "Lama menjawab", note: `${num(rt.cancelled)} dibatalkan peserta`, value: rt.avgMs === null ? "–" : `${(rt.avgMs / 1000).toFixed(1).replace(".", ",")} dtk` },
              { key: "error", label: "Kegagalan", note: `${num(rt.timeouts)} lewat batas waktu`, value: rt.errorPct === null ? "–" : `${rt.errorPct}%` },
              { key: "token", label: "Token terpakai", note: `dari ${num(rt.turns)} panggilan`, value: rt.reportedTurns ? num(rt.tokens) : "–" },
            ]} />
          )}
        </div>
      </Panel>
    </div>
  );
}
