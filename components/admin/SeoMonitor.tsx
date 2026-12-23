"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  FileCode2,
  Globe,
  Lightbulb,
  Monitor,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { num } from "@/lib/format";
import type { SeoAiStrategy } from "@/lib/seo/advisor";
import type { SeoMonitorSummary, SeoPageAudit } from "@/lib/seo/monitor";
import { Figures } from "./Figures";
import { Badge, Button, callApi, Empty, Input, Panel, Segmented, type Notify } from "./ui";

const RANGES = [
  { value: "7", label: "7 hari" },
  { value: "14", label: "14 hari" },
  { value: "30", label: "30 hari" },
] as const;

type SectionTab = "advisor" | "audit" | "sitemap" | "organic" | "gsc";

export function SeoMonitor({ notify }: { notify: Notify }) {
  const [data, setData] = useState<SeoMonitorSummary | null>(null);
  const [days, setDays] = useState<7 | 14 | 30>(14);
  const [section, setSection] = useState<SectionTab>("advisor");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [serpPath, setSerpPath] = useState("/");
  const [serpAudit, setSerpAudit] = useState<SeoPageAudit | null>(null);
  const [serpDevice, setSerpDevice] = useState<"desktop" | "mobile">("desktop");
  const [auditingUrl, setAuditingUrl] = useState(false);
  const [pingingIndexNow, setPingingIndexNow] = useState(false);
  const [indexNowPath, setIndexNowPath] = useState("");
  const [gscTab, setGscTab] = useState<"topQueries" | "quickWins" | "majorQueries">("topQueries");
  const [aiStrategy, setAiStrategy] = useState<SeoAiStrategy | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const load = useCallback(
    async (targetDays: number, refresh = false) => {
      setLoading(true);
      setError(null);
      const r = await callApi<SeoMonitorSummary>(`/api/admin/seo?days=${targetDays}${refresh ? "&refresh=1" : ""}`);
      setLoading(false);
      if (!r.ok) {
        setError(r.error);
        notify(r.error, "error");
        return;
      }
      setData(r.data);
      setSerpAudit((prev) => prev ?? r.data.audits[0] ?? null);
    },
    [notify],
  );

  useEffect(() => {
    void load(14, false);
  }, [load]);

  const runUrlAudit = async (targetPath: string) => {
    const clean = targetPath.trim() || "/";
    setSerpPath(clean);
    setAuditingUrl(true);
    const r = await callApi<{ audit: SeoPageAudit }>("/api/admin/seo", "POST", { action: "audit_url", path: clean });
    setAuditingUrl(false);
    if (!r.ok) return notify(r.error, "error");
    setSerpAudit(r.data.audit);
  };

  const triggerIndexNow = async (customPath?: string) => {
    setPingingIndexNow(true);
    const paths = customPath && customPath.trim() ? [customPath.trim()] : undefined;
    const r = await callApi<{ result: { message: string } }>("/api/admin/seo", "POST", {
      action: "ping_indexnow",
      ...(paths ? { paths } : {}),
    });
    setPingingIndexNow(false);
    if (!r.ok) return notify(r.error, "error");
    notify(r.data.result.message);
    if (customPath) setIndexNowPath("");
  };

  const requestAiStrategy = async () => {
    setLoadingAi(true);
    const r = await callApi<{ strategy: SeoAiStrategy }>("/api/admin/seo", "POST", {
      action: "ai_strategy",
      days,
    });
    setLoadingAi(false);
    if (!r.ok) return notify(r.error, "error");
    setAiStrategy(r.data.strategy);
    notify("Strategi SEO AI selesai dibuat.");
  };

  const copyText = (id: string, text: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  const maxSitemapCount = useMemo(() => Math.max(1, ...(data?.sitemaps.map((s) => s.count) ?? [1])), [data]);
  const healthyAudits = useMemo(() => (data ? data.audits.filter((a) => a.issues.length === 0).length : 0), [data]);
  const totalOrganicSrc = useMemo(
    () => Math.max(1, (data?.organic.sources.reduce((s, x) => s + x.uniqueVisitors, 0) ?? 0)),
    [data],
  );

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[108px] animate-pulse rounded-[18px] bg-white/80" />
          ))}
        </div>
        <div className="h-[380px] animate-pulse rounded-[20px] bg-white/80" />
      </div>
    );
  }

  if (!data) {
    return (
      <Panel>
        <Empty title="Gagal memuat data SEO">
          <p>{error ?? "Silakan coba muat ulang."}</p>
          <div className="mt-4">
            <Button variant="dark" onClick={() => void load(days, true)}>
              Muat Ulang
            </Button>
          </div>
        </Empty>
      </Panel>
    );
  }

  const activeSerp = serpAudit ?? data.audits[0] ?? null;

  return (
    <div className="space-y-4">
      {/* Row 1: 4-Card Bento KPI */}
      <Figures
        items={[
          {
            label: "Skor Kesehatan SEO",
            value: `${data.healthScore}/100`,
            note: `${healthyAudits}/${data.audits.length} halaman optimal`,
            icon: ShieldCheck,
            hero: true,
            onClick: () => setSection("audit"),
          },
          {
            label: "URL di Sitemap",
            value: num(data.totalIndexableUrls),
            note: data.robotsOk && data.sitemapOk ? "robots & sitemap OK" : "cek robots/sitemap",
            tone: data.robotsOk && data.sitemapOk ? "emerald" : "crimson",
            icon: FileCode2,
            onClick: () => setSection("sitemap"),
          },
          {
            label: "Trafik Search Engine",
            value: num(data.organic.totalSearchUnique),
            note: `Google, Bing (${days} hari)`,
            tone: "emerald",
            icon: Search,
            onClick: () => setSection("organic"),
          },
          {
            label: "AI Search (GEO)",
            value: num(data.organic.totalAiUnique),
            note: `ChatGPT, Perplexity (${days}h)`,
            icon: Sparkles,
            onClick: () => setSection("organic"),
          },
        ]}
      />

      {/* Row 2: Unified Clean Tabbed Workspace */}
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.05] px-5 py-4 sm:px-6">
          <Segmented
            label="Bagian SEO"
            value={section}
            onChange={setSection}
            options={[
              {
                value: "advisor",
                label: `Rekomendasi (${data.advisor.gaps.length})`,
              },
              { value: "audit", label: "Audit & SERP" },
              { value: "sitemap", label: `Sitemap (${data.sitemaps.length})` },
              { value: "organic", label: "Organik & AI" },
              { value: "gsc", label: "Search Console" },
            ]}
          />

          <div className="flex flex-wrap items-center gap-2">
            {section === "advisor" || section === "organic" || section === "gsc" ? (
              <Segmented
                label="Rentang"
                value={String(days) as "7" | "14" | "30"}
                disabled={loading}
                onChange={(v) => {
                  const n = Number(v) as 7 | 14 | 30;
                  setDays(n);
                  void load(n, false);
                }}
                options={RANGES}
              />
            ) : null}
            <Button variant="outline" size="sm" disabled={loading} onClick={() => void load(days, true)}>
              <RefreshCw aria-hidden className={`size-3.5 ${loading ? "animate-spin" : ""}`} /> Audit Ulang
            </Button>
          </div>
        </div>

        {/* SUB-TAB 0: REKOMENDASI & PENILAIAN OTOMATIS */}
        {section === "advisor" && (
          <div className="space-y-6 p-5 sm:p-6">
            {/* Header Penilaian & 4 Pilar */}
            <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
              <div className="flex flex-col justify-between rounded-2xl border border-black/[0.06] bg-slate-50 p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-semibold uppercase tracking-wider text-slate-500">
                      Rapor SEO Sistem
                    </span>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[12px] font-bold ${
                        data.advisor.overallScore >= 80
                          ? "bg-emerald-50 text-emerald-700"
                          : data.advisor.overallScore >= 60
                            ? "bg-amber-50 text-amber-700"
                            : "bg-maroon-50 text-maroon-600"
                      }`}
                    >
                      Grade {data.advisor.grade}
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline gap-1.5">
                    <span className="text-[36px] font-bold leading-none tracking-tight text-slate-900 tabular-nums">
                      {data.advisor.overallScore}
                    </span>
                    <span className="text-[13px] font-medium text-slate-500">/ 100</span>
                  </div>
                  <p className="mt-2.5 text-[12.5px] leading-relaxed text-slate-600">{data.advisor.verdict}</p>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5 border-t border-black/[0.05] pt-3.5 text-[11px] font-semibold">
                  {data.advisor.summaryCounts.kritis > 0 && (
                    <span className="rounded-full bg-maroon-50 px-2.5 py-0.5 text-maroon-600">
                      {data.advisor.summaryCounts.kritis} Kritis
                    </span>
                  )}
                  {data.advisor.summaryCounts.penting > 0 && (
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-amber-700">
                      {data.advisor.summaryCounts.penting} Penting
                    </span>
                  )}
                  {data.advisor.summaryCounts.peluang > 0 && (
                    <span className="rounded-full bg-maroon-50 px-2.5 py-0.5 text-maroon-700">
                      {data.advisor.summaryCounts.peluang} Peluang
                    </span>
                  )}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {data.advisor.pillars.map((p) => (
                  <div
                    key={p.key}
                    className="flex flex-col justify-between rounded-2xl border border-black/[0.06] bg-white p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-semibold text-slate-900">{p.label}</span>
                      <span
                        className={`text-[13px] font-bold tabular-nums ${
                          p.status === "optimal"
                            ? "text-emerald-700"
                            : p.status === "perlu_perhatian"
                              ? "text-amber-700"
                              : "text-maroon-600"
                        }`}
                      >
                        {p.score}/100
                      </span>
                    </div>
                    <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${
                          p.status === "optimal"
                            ? "bg-emerald-500"
                            : p.status === "perlu_perhatian"
                              ? "bg-amber-500"
                              : "bg-maroon-600"
                        }`}
                        style={{ width: `${Math.max(4, p.score)}%` }}
                      />
                    </div>
                    <p className="mt-2 text-[11.5px] text-slate-500">{p.detail}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Banner AI Strategist On-Demand */}
            <div className="rounded-2xl border border-black/[0.06] bg-gradient-to-r from-slate-50 to-white p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-maroon-600 text-white">
                    <Sparkles className="size-4" />
                  </div>
                  <div>
                    <p className="text-[13.5px] font-semibold text-slate-900">Konsultan Strategi SEO AI (Gemini)</p>
                    <p className="text-[12px] text-slate-500">
                      Minta rencana aksi 7 hari, saran rewrite judul/deskripsi CTR tinggi, dan ide konten spesifik dari data GSC terbaru.
                    </p>
                  </div>
                </div>
                <Button variant="dark" size="sm" disabled={loadingAi} onClick={() => void requestAiStrategy()}>
                  <Sparkles aria-hidden className={`size-3.5 ${loadingAi ? "animate-pulse" : ""}`} />
                  {loadingAi ? "Menganalisis data…" : aiStrategy ? "Analisis Ulang AI" : "Minta Strategi AI"}
                </Button>
              </div>

              {aiStrategy && (
                <div className="mt-4 space-y-4 border-t border-black/[0.06] pt-4">
                  <p className="text-[13px] leading-relaxed text-slate-800">{aiStrategy.summary}</p>

                  {aiStrategy.priorities.length > 0 && (
                    <div>
                      <p className="mb-2 text-[11.5px] font-semibold uppercase tracking-wider text-slate-500">
                        Prioritas Aksi 7 Hari
                      </p>
                      <div className="grid gap-3 md:grid-cols-2">
                        {aiStrategy.priorities.map((pr, idx) => (
                          <div key={idx} className="rounded-xl border border-black/[0.06] bg-white p-3.5">
                            <p className="text-[13px] font-semibold text-slate-900">
                              {idx + 1}. {pr.title}
                            </p>
                            <p className="mt-1 text-[12px] text-slate-500">{pr.why}</p>
                            <ul className="mt-2 space-y-1 text-[12px] text-slate-700">
                              {pr.steps.map((st, sIdx) => (
                                <li key={sIdx} className="flex items-start gap-1.5">
                                  <span className="mt-1.5 size-1 shrink-0 rounded-full bg-slate-900" />
                                  <span>{st}</span>
                                </li>
                              ))}
                            </ul>
                            <p className="mt-2 text-[11.5px] font-medium text-emerald-700">Dampak: {pr.expectedImpact}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {aiStrategy.titleRewrites.length > 0 && (
                    <div>
                      <p className="mb-2 text-[11.5px] font-semibold uppercase tracking-wider text-slate-500">
                        Saran Rewrite Title &amp; Meta Description
                      </p>
                      <div className="space-y-2.5">
                        {aiStrategy.titleRewrites.map((rw, idx) => (
                          <div key={idx} className="rounded-xl border border-black/[0.06] bg-white p-3.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[11.5px] font-semibold text-maroon-600">{rw.target}</span>
                              <button
                                type="button"
                                onClick={() => copyText(`rw-${idx}`, `${rw.suggestedTitle}\n${rw.suggestedDescription}`)}
                                className="inline-flex items-center gap-1 rounded-lg border border-black/[0.08] px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                              >
                                {copiedId === `rw-${idx}` ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
                                Salin
                              </button>
                            </div>
                            <p className="mt-1 text-[13px] font-semibold text-[#1A0DAB]">{rw.suggestedTitle}</p>
                            <p className="mt-0.5 text-[12px] text-[#4D5156]">{rw.suggestedDescription}</p>
                            <p className="mt-1.5 text-[11.5px] text-slate-500">{rw.reason}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {aiStrategy.contentIdeas.length > 0 && (
                    <div>
                      <p className="mb-2 text-[11.5px] font-semibold uppercase tracking-wider text-slate-500">
                        Ide Konten Rekomendasi AI
                      </p>
                      <div className="grid gap-3 md:grid-cols-3">
                        {aiStrategy.contentIdeas.map((ci, idx) => (
                          <div key={idx} className="rounded-xl border border-black/[0.06] bg-white p-3.5">
                            <p className="text-[12.5px] font-semibold text-slate-900">{ci.title}</p>
                            <p className="mt-1 font-mono text-[11px] text-maroon-600">KW: {ci.keyword}</p>
                            <p className="mt-1.5 text-[11.5px] text-slate-500">{ci.angle}</p>
                            {ci.outline?.length > 0 && (
                              <ul className="mt-2 space-y-0.5 border-t border-black/[0.05] pt-2 text-[11.5px] text-slate-600">
                                {ci.outline.map((h2, hIdx) => (
                                  <li key={hIdx}>• {h2}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Celah & Saran Aksi Otomatis */}
            <div>
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Target className="size-4 text-maroon-600" />
                  <h3 className="text-[13.5px] font-semibold text-slate-900">
                    Celah Terdeteksi &amp; Saran Perbaikan ({data.advisor.gaps.length})
                  </h3>
                </div>
                <span className="text-[11.5px] text-slate-500">Otomatis dari audit teknis, organik &amp; GSC</span>
              </div>

              {data.advisor.gaps.length === 0 ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 text-[13px] text-emerald-900">
                  Tidak ada celah kritis atau penting yang terdeteksi saat ini. Pertahankan ritme pembaruan konten dan ping IndexNow!
                </div>
              ) : (
                <div className="space-y-3">
                  {data.advisor.gaps.map((g) => (
                    <div
                      key={g.id}
                      className="rounded-2xl border border-black/[0.06] bg-white p-4 transition-colors hover:border-black/[0.12]"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                              g.severity === "kritis"
                                ? "bg-maroon-50 text-maroon-600"
                                : g.severity === "penting"
                                  ? "bg-amber-50 text-amber-700"
                                  : "bg-maroon-50 text-maroon-700"
                            }`}
                          >
                            {g.severity}
                          </span>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                            {g.category}
                          </span>
                          <h4 className="text-[13.5px] font-semibold text-slate-900">{g.title}</h4>
                        </div>

                        {g.actionKind === "audit_serp" && g.targetPath && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSection("audit");
                              void runUrlAudit(g.targetPath!);
                            }}
                          >
                            Cek di SERP <ArrowUpRight className="size-3.5" />
                          </Button>
                        )}
                        {g.actionKind === "ping_indexnow" && (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={pingingIndexNow}
                            onClick={() => void triggerIndexNow()}
                          >
                            {pingingIndexNow ? "Mengirim…" : "Ping IndexNow"}
                          </Button>
                        )}
                        {g.actionKind === "open_gsc" && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setGscTab("quickWins");
                              setSection("gsc");
                            }}
                          >
                            Lihat di GSC <ArrowUpRight className="size-3.5" />
                          </Button>
                        )}
                      </div>

                      <p className="mt-2 text-[12.5px] text-slate-600">
                        <span className="font-semibold text-slate-900">Temuan:</span> {g.finding}
                      </p>
                      <p className="mt-1 text-[12.5px] text-slate-700">
                        <span className="font-semibold text-slate-900">Saran aksi:</span> {g.action}
                      </p>
                      <p className="mt-1.5 text-[12px] font-medium text-emerald-700">Estimasi dampak: {g.impact}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Ide Konten & Halaman Baru Otomatis dari Data GSC */}
            <div>
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Lightbulb className="size-4 text-amber-600" />
                  <h3 className="text-[13.5px] font-semibold text-slate-900">
                    Ide Konten &amp; Halaman Baru dari Query GSC ({data.advisor.contentIdeas.length})
                  </h3>
                </div>
                <span className="text-[11.5px] text-slate-500">Disusun dari pencarian riil dengan impresi tertinggi</span>
              </div>

              {data.advisor.contentIdeas.length === 0 ? (
                <div className="rounded-2xl border border-black/[0.06] bg-slate-50 p-5 text-[12.5px] text-slate-500">
                  Belum ada query non-brand dengan impresi cukup di rentang {days} hari ini. Coba ganti rentang ke 30 hari.
                </div>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {data.advisor.contentIdeas.map((idea) => (
                    <div
                      key={idea.id}
                      className="flex flex-col justify-between rounded-2xl border border-black/[0.06] bg-white p-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                            {idea.format}
                          </span>
                          <span className="text-[11.5px] font-semibold text-emerald-700 tabular-nums">
                            +{num(idea.potentialClicks)} klik/{days}h
                          </span>
                        </div>
                        <p className="mt-2 text-[13.5px] font-semibold leading-snug text-slate-900">
                          {idea.suggestedTitle}
                        </p>
                        <p className="mt-1 font-mono text-[11.5px] text-slate-500">{idea.suggestedSlug}</p>
                        <p className="mt-2 text-[12px] leading-relaxed text-slate-600">{idea.reason}</p>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.05] pt-2.5 text-[11.5px] text-slate-500 tabular-nums">
                        <span>
                          KW: <strong className="text-slate-900">{idea.keyword}</strong> · {num(idea.impressions)} impr · #{idea.position}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText(idea.id, `${idea.suggestedTitle}\nSlug: ${idea.suggestedSlug}\nKeyword: ${idea.keyword}`)}
                          className="inline-flex items-center gap-1 rounded-lg border border-black/[0.08] px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                        >
                          {copiedId === idea.id ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
                          Salin Ide
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SUB-TAB 1: AUDIT & SERP PREVIEW (Symmetrical 2-Column Split) */}
        {section === "audit" && (
          <div className="grid divide-y divide-black/[0.05] lg:grid-cols-[1fr_1.15fr] lg:divide-x lg:divide-y-0">
            {/* Left: Core Pages Audit List */}
            <div>
              <div className="border-b border-black/[0.05] bg-slate-50/70 px-5 py-3 sm:px-6">
                <p className="text-[12px] font-semibold text-slate-900">Audit Metadata Halaman Utama</p>
                <p className="text-[11.5px] text-slate-500">Klik baris untuk melihat preview Google SERP di samping</p>
              </div>
              <ul className="divide-y divide-black/[0.05]">
                {data.audits.map((a) => {
                  const isSel = activeSerp?.path === a.path;
                  return (
                    <li key={a.path}>
                      <button
                        type="button"
                        onClick={() => {
                          setSerpPath(a.path);
                          setSerpAudit(a);
                        }}
                        className={`flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors sm:px-6 ${
                          isSel ? "bg-slate-100" : "hover:bg-slate-50"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`size-1.5 shrink-0 rounded-full ${
                                isSel ? "bg-maroon-600" : a.issues.length === 0 ? "bg-emerald-500" : "bg-amber-500"
                              }`}
                            />
                            <p className="truncate font-mono text-[12.5px] font-semibold text-slate-900">{a.path}</p>
                          </div>
                          <p className="mt-0.5 truncate pl-3.5 text-[12px] text-slate-500">
                            {a.title || "Title kosong"} · {a.titleLen} kar
                          </p>
                        </div>
                        {a.issues.length === 0 ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 tabular-nums">
                            <CheckCircle2 className="size-3" /> {a.score}
                          </span>
                        ) : (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                            <AlertTriangle className="size-3" /> {a.issues.length}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Right: Google SERP Simulator & Inspector */}
            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-[14px] font-semibold text-slate-900">Simulator Google SERP</h3>
                  <p className="text-[12px] text-slate-500">Cek URL halaman mana pun secara langsung</p>
                </div>
                <div className="inline-flex rounded-full bg-slate-100 p-0.5">
                  <button
                    type="button"
                    onClick={() => setSerpDevice("desktop")}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-medium ${
                      serpDevice === "desktop" ? "bg-maroon-600 text-white" : "text-slate-500"
                    }`}
                  >
                    <Monitor className="size-3" /> Desktop
                  </button>
                  <button
                    type="button"
                    onClick={() => setSerpDevice("mobile")}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-medium ${
                      serpDevice === "mobile" ? "bg-maroon-600 text-white" : "text-slate-500"
                    }`}
                  >
                    <Smartphone className="size-3" /> Mobile
                  </button>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void runUrlAudit(serpPath);
                }}
                className="mt-4 flex items-center gap-2"
              >
                <Input
                  value={serpPath}
                  onChange={(e) => setSerpPath(e.target.value)}
                  placeholder="/panduan/passing-grade-skd-cpns-2026"
                  className="flex-1 font-mono text-[12.5px]"
                />
                <Button type="submit" variant="dark" disabled={auditingUrl}>
                  {auditingUrl ? "Cek…" : "Preview"}
                </Button>
              </form>

              {activeSerp && (
                <div className="mt-4 space-y-4">
                  {/* Google Search Card */}
                  <div
                    className={`rounded-2xl border border-black/[0.07] bg-slate-50 p-4 sm:p-5 ${
                      serpDevice === "mobile" ? "mx-auto max-w-[360px]" : ""
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex size-7 items-center justify-center rounded-full bg-white text-[11px] font-bold text-maroon-600 ring-1 ring-black/[0.06]">
                        PC
                      </span>
                      <div className="min-w-0 leading-tight">
                        <p className="text-[12.5px] font-medium text-slate-900">Portal CPNS</p>
                        <p className="truncate text-[11.5px] text-slate-500">
                          {data.siteUrl.replace(/^https?:\/\//, "")}
                          {activeSerp.path === "/" ? "" : activeSerp.path.replaceAll("/", " › ")}
                        </p>
                      </div>
                    </div>
                    <p className="mt-2.5 line-clamp-2 text-[17px] leading-snug font-medium text-[#1A0DAB]">
                      {activeSerp.title || "(Tag <title> belum diisi)"}
                    </p>
                    <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-slate-600">
                      {activeSerp.description || "(Meta description belum diisi)"}
                    </p>
                  </div>

                  {/* 5-Chip Technical Checklist */}
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                    {[
                      { label: "HTTP", val: activeSerp.status === 200 ? "200" : String(activeSerp.status), ok: activeSerp.status === 200 },
                      { label: "Title", val: `${activeSerp.titleLen} kar`, ok: activeSerp.titleLen >= 25 && activeSerp.titleLen <= 68 },
                      { label: "Deskripsi", val: `${activeSerp.descLen} kar`, ok: activeSerp.descLen >= 70 && activeSerp.descLen <= 165 },
                      { label: "Canonical", val: activeSerp.canonical ? "Ada" : "Kosong", ok: Boolean(activeSerp.canonical) },
                      { label: "JSON-LD", val: activeSerp.hasJsonLd ? "Aktif" : "Belum", ok: activeSerp.hasJsonLd },
                    ].map((chk) => (
                      <div key={chk.label} className="rounded-xl bg-slate-50 px-3 py-2.5">
                        <p className="text-[11px] text-slate-500">{chk.label}</p>
                        <p className={`mt-0.5 text-[12.5px] font-semibold tabular-nums ${chk.ok ? "text-emerald-700" : "text-amber-700"}`}>
                          {chk.val}
                        </p>
                      </div>
                    ))}
                  </div>

                  {activeSerp.issues.length > 0 ? (
                    <div className="rounded-2xl bg-amber-50 px-4 py-3 text-[12.5px] text-amber-950">
                      <p className="font-semibold">Catatan perbaikan ({activeSerp.path}):</p>
                      <ul className="mt-1 list-disc pl-5">
                        {activeSerp.issues.map((iss) => (
                          <li key={iss}>{iss}</li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 rounded-2xl bg-emerald-50/80 px-4 py-3 text-[12.5px] font-medium text-emerald-800">
                      <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                      Metadata halaman ini sudah optimal untuk indeks Google.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SUB-TAB 2: SITEMAP & INFRASTRUCTURE (Clean Symmetrical 2-Col Grid) */}
        {section === "sitemap" && (
          <div className="space-y-5 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3.5">
              <div className="flex flex-wrap items-center gap-2.5 text-[12.5px]">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium ${
                    data.robotsOk ? "bg-emerald-50 text-emerald-700" : "bg-maroon-50 text-maroon-600"
                  }`}
                >
                  <span className={`size-1.5 rounded-full ${data.robotsOk ? "bg-emerald-500" : "bg-maroon-600"}`} />
                  robots.txt {data.robotsOk ? "200 OK" : "Error"}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium ${
                    data.sitemapOk ? "bg-emerald-50 text-emerald-700" : "bg-maroon-50 text-maroon-600"
                  }`}
                >
                  <span className={`size-1.5 rounded-full ${data.sitemapOk ? "bg-emerald-500" : "bg-maroon-600"}`} />
                  sitemap.xml {data.sitemapOk ? "200 OK" : "Error"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href="/robots.txt"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-xl border border-black/[0.08] bg-white px-3 py-1.5 text-[12px] font-medium text-slate-900 hover:bg-slate-100"
                >
                  robots.txt <ArrowUpRight className="size-3.5" />
                </a>
                <a
                  href="/sitemap.xml"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-xl bg-maroon-600 px-3 py-1.5 text-[12px] font-medium text-white hover:bg-maroon-700"
                >
                  sitemap.xml <ArrowUpRight className="size-3.5" />
                </a>
              </div>
            </div>

            {/* IndexNow Instant Indexing Control */}
            <div className="rounded-2xl border border-black/[0.06] bg-slate-50 p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-[14px] font-semibold text-slate-900">Ping IndexNow (Bing, Yandex &amp; ChatGPT Search)</h3>
                  <p className="mt-0.5 text-[12px] text-slate-500">
                    Kirim sinyal indeks instan setiap kali merilis artikel panduan atau pembaruan formasi baru.
                  </p>
                </div>
                <Button variant="dark" size="sm" disabled={pingingIndexNow} onClick={() => void triggerIndexNow()}>
                  <Sparkles className="size-3.5" /> {pingingIndexNow ? "Mengirim…" : "Ping Halaman Utama & Panduan"}
                </Button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (indexNowPath.trim()) void triggerIndexNow(indexNowPath);
                }}
                className="mt-3.5 flex flex-wrap items-center gap-2"
              >
                <Input
                  value={indexNowPath}
                  onChange={(e) => setIndexNowPath(e.target.value)}
                  placeholder="Atau kirim 1 URL spesifik, mis: /panduan/passing-grade-skd-cpns-2026"
                  className="min-w-56 flex-1 bg-white font-mono text-[12px]"
                />
                <Button type="submit" variant="outline" size="sm" disabled={pingingIndexNow || !indexNowPath.trim()}>
                  Kirim 1 URL
                </Button>
              </form>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              {data.sitemaps.map((s) => {
                const pct = Math.max(4, Math.round((s.count / maxSitemapCount) * 100));
                return (
                  <a
                    key={s.name}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group rounded-2xl border border-black/[0.06] bg-white p-4 transition-all hover:border-black/[0.12] hover:bg-slate-50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[13.5px] font-semibold text-slate-900 group-hover:text-maroon-600">
                        {s.label}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-0.5 text-[12px] font-semibold text-slate-900 tabular-nums">
                        {num(s.count)} URL <ArrowUpRight className="size-3 text-slate-400" />
                      </span>
                    </div>
                    <p className="mt-0.5 font-mono text-[11.5px] text-slate-400">{s.url}</p>
                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-black/[0.05]">
                      <div className="h-full rounded-full bg-slate-900 group-hover:bg-maroon-600" style={{ width: `${pct}%` }} />
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        )}

        {/* SUB-TAB 3: ORGANIC & AI SEARCH TRAFFIC (Symmetrical 2-Col Split) */}
        {section === "organic" && (
          <div className="grid divide-y divide-black/[0.05] lg:grid-cols-[1.35fr_1fr] lg:divide-x lg:divide-y-0">
            <div>
              <div className="border-b border-black/[0.05] bg-slate-50/70 px-5 py-3 sm:px-6">
                <p className="text-[12px] font-semibold text-slate-900">Halaman Pintu Masuk Organik ({days} Hari)</p>
                <p className="text-[11.5px] text-slate-500">Rute teratas yang didatangi dari Google, Bing, ChatGPT &amp; Perplexity</p>
              </div>
              {data.organic.topLandingPages.length === 0 ? (
                <Empty title="Belum ada kunjungan organik di rentang ini">
                  Kunjungan dari mesin pencari &amp; AI search akan otomatis tampil di sini.
                </Empty>
              ) : (
                <ul className="divide-y divide-black/[0.05]">
                  {data.organic.topLandingPages.map((p, idx) => (
                    <li key={p.path} className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50 sm:px-6">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`inline-flex size-6.5 shrink-0 items-center justify-center rounded-lg text-[11px] font-semibold tabular-nums ${
                            idx === 0 ? "bg-maroon-600 text-white" : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <a
                          href={p.path}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="truncate text-[13px] font-medium text-slate-900 hover:text-maroon-600"
                        >
                          {p.path}
                        </a>
                      </div>
                      <div className="shrink-0 text-right tabular-nums">
                        <p className="text-[13px] font-semibold text-slate-900">{num(p.uniqueVisitors)} unik</p>
                        <p className="text-[11px] text-slate-400">{num(p.views)} tayangan</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <div className="border-b border-black/[0.05] bg-slate-50/70 px-5 py-3 sm:px-6">
                <p className="text-[12px] font-semibold text-slate-900">Kanal Pencarian &amp; AI</p>
                <p className="text-[11.5px] text-slate-500">Proporsi pengunjung unik per mesin pencari</p>
              </div>
              {data.organic.sources.length === 0 ? (
                <Empty title="Belum ada sumber organik" />
              ) : (
                <ul className="space-y-3.5 p-5 sm:p-6">
                  {data.organic.sources.map((s) => {
                    const pct = Math.max(2, Math.round((s.uniqueVisitors / totalOrganicSrc) * 100));
                    return (
                      <li key={s.source}>
                        <div className="flex items-center justify-between text-[13px]">
                          <span className="flex items-center gap-2 font-semibold text-slate-900">
                            {s.source}
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                s.kind === "ai" ? "bg-maroon-600 text-white" : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              {s.kind === "ai" ? "AI" : "Search"}
                            </span>
                          </span>
                          <span className="tabular-nums text-slate-500">
                            <strong className="font-semibold text-slate-900">{num(s.uniqueVisitors)}</strong> ({pct}%)
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/[0.06]">
                          <div
                            className={`h-full rounded-full ${s.kind === "ai" ? "bg-maroon-600" : "bg-slate-900"}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* SUB-TAB 4: GOOGLE SEARCH CONSOLE */}
        {section === "gsc" && (
          <div className="p-5 sm:p-6">
            {!data.gsc.configured ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[14.5px] font-semibold text-slate-900">Hubungkan Google Search Console</h3>
                    <p className="mt-0.5 text-[12.5px] text-slate-500">
                      Quick Wins menampilkan jabatan dan instansi dengan minimal 20 impresi, posisi 1–15, dan CTR di bawah 3%.
                    </p>
                  </div>
                  <Badge tone="neutral">Belum Terhubung</Badge>
                </div>
                <div className="grid gap-3.5 sm:grid-cols-3">
                  {[
                    {
                      step: "1",
                      title: "Buat Service Account",
                      desc: "Aktifkan Google Search Console API di Google Cloud Console lalu buat 1 Service Account JSON.",
                    },
                    {
                      step: "2",
                      title: "Tambahkan di GSC",
                      desc: "Masuk Google Search Console → Pengaturan → Pengguna, lalu tambah email service account (Read-only).",
                    },
                    {
                      step: "3",
                      title: "Set Environment VPS",
                      desc: "Pasang GSC_SERVICE_ACCOUNT_JSON & GSC_SITE_URL di env server, lalu restart aplikasi.",
                    },
                  ].map((s) => (
                    <div key={s.step} className="rounded-2xl bg-slate-50 p-4">
                      <span className="inline-flex size-7 items-center justify-center rounded-lg bg-slate-900 text-[12px] font-semibold text-white">
                        {s.step}
                      </span>
                      <p className="mt-2.5 text-[13.5px] font-semibold text-slate-900">{s.title}</p>
                      <p className="mt-1 text-[12.5px] leading-relaxed text-slate-500">{s.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : data.gsc.error ? (
              <p className="rounded-2xl bg-amber-50 px-4 py-3 text-[13px] text-amber-950">{data.gsc.error}</p>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      { label: "Total Klik", val: num(data.gsc.clicks), icon: TrendingUp },
                      { label: "Total Impresi", val: num(data.gsc.impressions), icon: Globe },
                      { label: "Rata-rata CTR", val: `${data.gsc.ctr}%`, icon: Sparkles },
                      { label: "Posisi Rata-rata", val: `#${data.gsc.position}`, icon: Search },
                    ].map((m) => (
                      <div key={m.label} className="rounded-2xl bg-slate-50 px-4 py-3">
                        <p className="text-[11.5px] text-slate-500">{m.label}</p>
                        <p className="mt-1 text-[20px] font-semibold text-slate-900 tabular-nums">{m.val}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <Segmented
                    label="Tampilan GSC"
                    value={gscTab}
                    onChange={setGscTab}
                    options={[
                      { value: "topQueries", label: `Top Keywords (${data.gsc.topQueries.length})` },
                      { value: "quickWins", label: `Quick Wins (${data.gsc.quickWins.length})` },
                      { value: "majorQueries", label: `Jurusan (${data.gsc.majorQueries.length})` },
                    ]}
                  />
                  <span className="text-[12px] text-slate-500">{data.gsc.siteUrl}</span>
                </div>

                <p className="text-xs text-slate-500">
                  {data.gsc.startDate} – {data.gsc.endDate} (Pasifik). Total mencakup seluruh properti.
                  Sampel berdasarkan klik teratas, hingga 500 kueri dan 1.000 pasangan kueri dan halaman.
                  {gscTab === "majorQueries" && " Tinjau kueri pendidikan dengan minimal 20 impresi sebelum membuat halaman jurusan."}
                </p>
                {data.gsc[gscTab].length === 0 ? (
                  <Empty title="Belum ada kueri yang sesuai dalam sampel ini" />
                ) : (
                  <div className="overflow-hidden rounded-2xl border border-black/[0.06]">
                    <table className="w-full min-w-[600px] text-[13px]">
                      <thead className="border-b border-black/[0.05] bg-slate-50 text-[11.5px] text-slate-500">
                        <tr>
                          <th className="py-2.5 pl-5 text-left font-medium">Kata Kunci (Query)</th>
                          <th className="px-4 py-2.5 text-right font-medium">Klik</th>
                          <th className="px-4 py-2.5 text-right font-medium">Impresi</th>
                          <th className="px-4 py-2.5 text-right font-medium">CTR</th>
                          <th className="py-2.5 pr-5 text-right font-medium">Posisi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/[0.05] tabular-nums">
                        {data.gsc[gscTab].map((q) => (
                          <tr key={JSON.stringify([q.query, q.path])} className="hover:bg-slate-50">
                            <td className="py-3 pl-5 font-medium text-slate-900">
                              {q.query}
                              {q.path && <a className="block text-xs text-maroon-700 underline" href={q.path}>{q.path}</a>}
                            </td>
                            <td className="px-4 py-3 text-right font-semibold text-slate-900">{num(q.clicks)}</td>
                            <td className="px-4 py-3 text-right text-slate-500">{num(q.impressions)}</td>
                            <td className="px-4 py-3 text-right text-slate-600">{q.ctr}%</td>
                            <td className="py-3 pr-5 text-right">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${
                                  q.position <= 3
                                    ? "bg-emerald-50 text-emerald-700"
                                    : q.position <= 10
                                      ? "bg-maroon-50 text-maroon-600"
                                      : "bg-slate-100 text-slate-500"
                                }`}
                              >
                                #{q.position}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Panel>
    </div>
  );
}
