"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, Check, Copy, MessageSquareText, RefreshCw, Sparkles, Wrench } from "lucide-react";
import type { ChatInsightsSummary } from "@/lib/chat/insights";
import { num, relatif } from "@/lib/format";
import { Figures } from "./Figures";
import { Button, callApi, Empty, Panel, PanelHeader, SearchInput, Segmented, type Notify } from "./ui";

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
    if (!q) return data.recentLogs;
    return data.recentLogs.filter(
      (l) =>
        l.question.toLowerCase().includes(q) ||
        l.topic.toLowerCase().includes(q) ||
        l.pathname.toLowerCase().includes(q),
    );
  }, [data, search]);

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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[12.5px] text-slate-500">
          Pertanyaan nyata peserta ke asisten AI <strong className="font-semibold text-slate-900">Zoey</strong> — sumber riset artikel panduan SEO &amp; konten viral.
        </p>
        <div className="flex items-center gap-2">
          <Segmented
            label="Rentang waktu"
            value={String(days) as "7" | "14" | "30"}
            disabled={loading}
            onChange={(v) => {
              const n = Number(v) as 7 | 14 | 30;
              setDays(n);
              void load(n);
            }}
            options={RANGES}
          />
          <Button variant="outline" size="sm" disabled={loading} onClick={() => void load(days)}>
            <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} /> Muat Ulang
          </Button>
        </div>
      </div>

      <Figures
        items={[
          {
            label: "Total Pertanyaan Zoey",
            value: num(data.totalQuestions),
            note: `dalam ${days} hari terakhir`,
            icon: MessageSquareText,
            hero: true,
          },
          {
            label: "Jawaban Berbasis Data",
            value: `${data.toolHitRatePct}%`,
            note: "memanggil tool formasi/jadwal asli",
            tone: "emerald",
            icon: Wrench,
          },
          {
            label: "Topik Terpopuler",
            value: data.topics[0]?.topic ?? "—",
            note: data.topics[0] ? `${data.topics[0].pct}% dari total chat` : "belum ada data",
            icon: Sparkles,
          },
          {
            label: "Perlu Evaluasi",
            value: num(data.fallbackCount),
            note: data.fallbackCount > 0 ? "jawaban kosong / gagal" : "semua terjawab mulus",
            tone: data.fallbackCount > 0 ? "crimson" : "emerald",
            icon: AlertTriangle,
          },
        ]}
      />

      <Panel>
        <PanelHeader title="Kinerja Zoey" desc="Sejak proses server dimulai. Rentang tanggal di atas hanya berlaku untuk riwayat pertanyaan." />
        <dl className="grid grid-cols-2 gap-4 px-5 py-4 text-xs text-slate-500 lg:grid-cols-4">
          {[
            ["Chat aktif", `${data.runtime.active} / ${data.runtime.capacity}`, `${num(data.runtime.rejected)} ditolak saat penuh`],
            ["Durasi rata-rata", data.runtime.avgMs === null ? "—" : `${num(data.runtime.avgMs)} ms`, `${num(data.runtime.cancelled)} dibatalkan pengguna`],
            ["Tingkat kegagalan", data.runtime.errorPct === null ? "—" : `${data.runtime.errorPct}%`, `${num(data.runtime.errors)} gagal, termasuk ${num(data.runtime.timeouts)} lewat batas waktu`],
            ["Token dilaporkan", data.runtime.reportedTurns ? num(data.runtime.tokens) : "—", `${num(data.runtime.reportedTurns)} dari ${num(data.runtime.turns)} panggilan AI`],
          ].map(([label, value, note]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd className="my-1 text-lg font-semibold tabular-nums text-slate-900">{value}</dd>
              <dd>{note}</dd>
            </div>
          ))}
        </dl>
      </Panel>

      <div className="grid items-stretch gap-4 xl:grid-cols-[1.4fr_1fr]">
        {/* Top Questions for Content & SEO Research */}
        <Panel>
          <PanelHeader
            title="Pertanyaan Paling Sering Ditanyakan"
            desc="Klik tombol salin untuk langsung dijadikan ide artikel /panduan atau konten IG & Threads."
          />
          {data.topQuestions.length === 0 ? (
            <Empty title="Belum ada pertanyaan tercatat di rentang ini">
              Setiap pertanyaan peserta ke Zoey akan otomatis dikelompokkan dan diranking di sini.
            </Empty>
          ) : (
            <ul className="divide-y divide-black/[0.05]">
              {data.topQuestions.map((item, idx) => (
                <li
                  key={`${item.question}-${idx}`}
                  className="flex items-start justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50 sm:px-6"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span
                      className={`mt-0.5 inline-flex size-6.5 shrink-0 items-center justify-center rounded-lg text-[11px] font-semibold tabular-nums ${
                        idx === 0 ? "bg-maroon-600 text-white" : idx < 3 ? "bg-maroon-600 text-white" : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] font-medium text-slate-900 wrap-anywhere">{item.question}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11.5px] text-slate-500">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700">
                          {item.topic}
                        </span>
                        <span className="tabular-nums font-semibold text-slate-900">{num(item.count)}× ditanyakan</span>
                        <span aria-hidden>·</span>
                        <span suppressHydrationWarning>{relatif(item.lastAskedAt)}</span>
                      </div>
                    </div>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => copyIdea(item.question)}>
                    {copiedText === item.question ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                    {copiedText === item.question ? "Tersalin" : "Salin Ide"}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {/* Topic Breakdown */}
        <Panel>
          <PanelHeader title="Distribusi Topik Pertanyaan" desc="Peta kebingungan terbesar peserta CPNS 2026" />
          {data.topics.length === 0 ? (
            <Empty title="Belum ada data topik" />
          ) : (
            <ul className="space-y-4 p-5 sm:p-6">
              {data.topics.map((t, idx) => (
                <li key={t.topic}>
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-semibold text-slate-900">{t.topic}</span>
                    <span className="tabular-nums text-slate-500">
                      <strong className="font-semibold text-slate-900">{t.pct}%</strong> ({num(t.count)})
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-black/[0.06]">
                    <div
                      className={`h-full rounded-full ${idx === 0 ? "bg-maroon-600" : "bg-slate-900"}`}
                      style={{ width: `${Math.max(4, t.pct)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {/* Recent Raw Chat Questions */}
      <Panel>
        <PanelHeader
          title="Riwayat Pertanyaan Terbaru (50 Terakhir)"
          desc="Termasuk halaman asal tempat peserta membuka Zoey"
          action={
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Cari pertanyaan, topik, atau halaman..."
              className="w-full sm:w-72"
            />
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
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
