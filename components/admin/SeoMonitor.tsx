"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { FileCheck, Map, Search, Sparkles } from "lucide-react";
import { num } from "@/lib/format";
import type { SeoAiStrategy } from "@/lib/seo/advisor";
import type { SeoMonitorSummary, SeoPageAudit } from "@/lib/seo/monitor";
import { CountList, PageHeader, StatCards, StatusText, TabLabel } from "./page";
import { ReloadButton, useRefreshStatus } from "./Refresh";
import { Button, callApi, Empty, Input, Panel, Segmented, Select, type Notify } from "./ui";
import { ListLoading } from "./Loading";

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
  useRefreshStatus(loading && Boolean(data));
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
      const url = `/api/admin/seo?days=${targetDays}${refresh ? "&refresh=1" : ""}`;
      // Tampilkan ringkasan dulu; audit halaman yang lama menyusul
      if (!refresh) {
        const first = await callApi<SeoMonitorSummary>(`${url}&quick=1`);
        if (first.ok) {
          setData(first.data);
          setLoading(false);
          if (!first.data.auditsPending) {
            setSerpAudit((prev) => prev ?? first.data.audits[0] ?? null);
            return;
          }
        }
      }
      const r = await callApi<SeoMonitorSummary>(url);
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

  const healthyAudits = useMemo(() => (data ? data.audits.filter((a) => a.issues.length === 0).length : 0), [data]);
  const totalOrganicSrc = useMemo(
    () => Math.max(1, (data?.organic.sources.reduce((s, x) => s + x.uniqueVisitors, 0) ?? 0)),
    [data],
  );

  if (loading && !data) return <ListLoading />;

  if (!data) {
    return (
      <Panel>
        <Empty title="Gagal memuat data SEO">
          <p>{error ?? "Silakan coba muat ulang."}</p>
          <div className="mt-4">
            <Button variant="primary" onClick={() => void load(days, true)}>
              Muat ulang
            </Button>
          </div>
        </Empty>
      </Panel>
    );
  }

  const activeSerp = serpAudit ?? data.audits[0] ?? null;

  return (
    <div className="mx-auto max-w-[1160px] space-y-5">
      <PageHeader title="Pantau SEO" desc={data.auditsPending ? "Memeriksa halaman kunci, skornya menyusul sebentar lagi" : `Skor ${data.advisor.overallScore} dari 100. ${data.advisor.verdict}`}>
        <ReloadButton busy={loading} stamp={data} onClick={() => void load(days, true)} label="Audit ulang" />
        <Select aria-label="Rentang waktu" value={String(days)} disabled={loading} onChange={(e) => { const n = Number(e.target.value) as 7 | 14 | 30; setDays(n); void load(n, false); }} className="w-28">
          {RANGES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </Select>
      </PageHeader>

      <StatCards items={[
        { label: "Halaman baik", value: data.auditsPending ? "…" : `${healthyAudits}/${data.audits.length}`, note: data.auditsPending ? "sedang diperiksa" : "dari halaman kunci", icon: FileCheck, tone: "green", active: section === "audit", onClick: () => setSection("audit") },
        { label: "Sitemap", value: num(data.totalIndexableUrls), note: data.robotsOk && data.sitemapOk ? "alamat, berjalan baik" : "alamat, perlu dicek", icon: Map, tone: data.robotsOk && data.sitemapOk ? "blue" : "red", active: section === "sitemap", onClick: () => setSection("sitemap") },
        { label: "Pencarian", value: num(data.organic.totalSearchUnique), note: `orang dalam ${days} hari`, icon: Search, tone: "amber", active: section === "organic", onClick: () => setSection("organic") },
        { label: "Dari AI", value: num(data.organic.totalAiUnique), note: "ChatGPT, Perplexity", icon: Sparkles, tone: "violet" },
      ]} />

      <Panel>
        <div className="p-4 pb-2 sm:p-5 sm:pb-2">
          <Segmented label="Bagian SEO" value={section} onChange={setSection} options={[
            { value: "advisor", label: <TabLabel n={num(data.advisor.gaps.length)}>Rekomendasi</TabLabel> },
            { value: "audit", label: "Audit halaman" },
            { value: "sitemap", label: "Sitemap" },
            { value: "organic", label: "Organik dan AI" },
            { value: "gsc", label: "Search Console" },
          ]} />
        </div>

        {section === "advisor" && (
          <div className="space-y-9 px-5 pt-3 pb-7 sm:px-6">
            <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
              {data.advisor.pillars.map((p) => (
                <li key={p.key}>
                  <span className="flex items-baseline justify-between gap-2 text-[12.5px] text-slate-500">
                    {p.label}<b className="text-[15px] font-semibold text-slate-900 tabular-nums">{data.auditsPending ? "…" : p.score}</b>
                  </span>
                  <span className="mt-2 block h-1 overflow-hidden rounded-full bg-slate-100">
                    <span className={`block h-full rounded-full ${p.status === "optimal" ? "bg-emerald-600" : p.status === "perlu_perhatian" ? "bg-amber-500" : "bg-maroon-600"}`} style={{ width: `${data.auditsPending ? 0 : p.score}%` }} />
                  </span>
                  <span className="mt-2 block text-[12px] leading-[18px] text-slate-400">{p.detail}</span>
                </li>
              ))}
            </ul>

            <section>
              <h2 className="text-[13.5px] font-semibold text-slate-900">Yang perlu diperbaiki</h2>
              {data.advisor.gaps.length === 0 ? <p className="mt-1.5 text-[12.5px] text-slate-500">Tidak ada masalah penting saat ini.</p> : (
                <ul className="mt-1 divide-y divide-slate-100">
                  {data.advisor.gaps.map((g) => (
                    <li key={g.id} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 py-4">
                      <div className="min-w-0 flex-1 basis-72 text-[12.5px] leading-5 text-slate-500">
                        <p className="text-[13.5px] text-slate-900">{g.title}</p>
                        <p className="mt-0.5 text-[12px] text-slate-400"><StatusText tone={g.severity === "kritis" ? "red" : g.severity === "penting" ? "amber" : "slate"}><span className="capitalize">{g.severity}</span></StatusText> · {g.category}</p>
                        <p className="mt-2">{g.finding}</p>
                        <p className="mt-1 text-slate-700">{g.action}</p>
                        <p className="mt-1 text-emerald-700">{g.impact}</p>
                      </div>
                      {g.actionKind === "audit_serp" && g.targetPath && (
                        <Button size="sm" onClick={() => { setSection("audit"); void runUrlAudit(g.targetPath!); }}>Cek halaman</Button>
                      )}
                      {g.actionKind === "ping_indexnow" && (
                        <Button size="sm" disabled={pingingIndexNow} onClick={() => void triggerIndexNow()}>{pingingIndexNow ? "Mengirim…" : "Ping IndexNow"}</Button>
                      )}
                      {g.actionKind === "open_gsc" && (
                        <Button size="sm" onClick={() => { setGscTab("quickWins"); setSection("gsc"); }}>Lihat kueri</Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-[13.5px] font-semibold text-slate-900">Saran strategi dari AI</h2>
                  <p className="mt-0.5 text-[12.5px] text-slate-500">Rencana 7 hari, usulan judul, dan ide konten dari data terbaru.</p>
                </div>
                <Button disabled={loadingAi} onClick={() => void requestAiStrategy()}>{loadingAi ? "Menganalisis…" : aiStrategy ? "Buat ulang" : "Minta saran"}</Button>
              </div>
              {aiStrategy && (
                <div className="mt-4 space-y-6 rounded-xl bg-surface p-4 text-[12.5px] leading-5 text-slate-500 sm:p-5">
                  <p className="text-[13px] text-slate-800">{aiStrategy.summary}</p>
                  {aiStrategy.priorities.length > 0 && (
                    <div>
                      <h3 className="text-[13px] font-semibold text-slate-900">Prioritas 7 hari</h3>
                      <ol className="divide-y divide-slate-200/70">
                        {aiStrategy.priorities.map((pr, idx) => (
                          <li key={idx} className="py-3">
                            <p className="text-[13px] text-slate-900">{idx + 1}. {pr.title}</p>
                            <p className="mt-0.5">{pr.why}</p>
                            <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-slate-700">{pr.steps.map((st, k) => <li key={k}>{st}</li>)}</ul>
                            <p className="mt-1.5 text-emerald-700">{pr.expectedImpact}</p>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                  {aiStrategy.titleRewrites.length > 0 && (
                    <div>
                      <h3 className="text-[13px] font-semibold text-slate-900">Usulan judul dan deskripsi</h3>
                      <ul className="divide-y divide-slate-200/70">
                        {aiStrategy.titleRewrites.map((rw, idx) => (
                          <li key={idx} className="flex items-start justify-between gap-4 py-3">
                            <div className="min-w-0">
                              <p className="text-[12px] text-slate-400 wrap-anywhere">{rw.target}</p>
                              <p className="text-[13px] text-slate-900">{rw.suggestedTitle}</p>
                              <p className="mt-0.5">{rw.suggestedDescription}</p>
                              <p className="mt-1 text-[12px] text-slate-400">{rw.reason}</p>
                            </div>
                            <Button size="sm" onClick={() => copyText(`rw-${idx}`, `${rw.suggestedTitle}\n${rw.suggestedDescription}`)}>{copiedId === `rw-${idx}` ? "Tersalin" : "Salin"}</Button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {aiStrategy.contentIdeas.length > 0 && (
                    <div>
                      <h3 className="text-[13px] font-semibold text-slate-900">Ide konten</h3>
                      <ul className="divide-y divide-slate-200/70">
                        {aiStrategy.contentIdeas.map((ci, idx) => (
                          <li key={idx} className="py-3">
                            <p className="text-[13px] text-slate-900">{ci.title}</p>
                            <p className="mt-0.5">{ci.angle}</p>
                            {ci.outline?.length > 0 && <p className="mt-1 text-slate-700">{ci.outline.join(" · ")}</p>}
                            <p className="mt-1 text-[12px] text-slate-400">Kata kunci: {ci.keyword}</p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </section>

            <section>
              <h2 className="text-[13.5px] font-semibold text-slate-900">Ide halaman baru</h2>
              <p className="mt-0.5 text-[12.5px] text-slate-500">Dari pencarian nyata di Search Console dengan impresi tertinggi.</p>
              {data.advisor.contentIdeas.length === 0 ? (
                <p className="mt-3 text-[12.5px] text-slate-400">Belum ada kueri dengan impresi cukup dalam {days} hari. Coba rentang 30 hari.</p>
              ) : (
                <ul className="mt-1 divide-y divide-slate-100">
                  {data.advisor.contentIdeas.map((idea) => (
                    <li key={idea.id} className="flex items-start justify-between gap-4 py-4">
                      <div className="min-w-0 text-[12.5px] leading-5 text-slate-500">
                        <p className="text-[13.5px] text-slate-900">{idea.suggestedTitle}</p>
                        <p className="text-[12px] text-slate-400 wrap-anywhere">{idea.format} · {idea.suggestedSlug}</p>
                        <p className="mt-1.5">{idea.reason}</p>
                        <p className="mt-1 text-[12px] text-slate-400 tabular-nums">
                          <span className="text-emerald-700">+{num(idea.potentialClicks)} klik per {days} hari</span> · “{idea.keyword}” · {num(idea.impressions)} impresi · posisi {idea.position}
                        </p>
                      </div>
                      <Button size="sm" onClick={() => copyText(idea.id, `${idea.suggestedTitle}\nSlug: ${idea.suggestedSlug}\nKeyword: ${idea.keyword}`)}>{copiedId === idea.id ? "Tersalin" : "Salin"}</Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}

        {section === "audit" && (
          <div className="grid gap-x-10 gap-y-8 px-4 pt-2 pb-7 sm:px-5 lg:grid-cols-2">
            <ul className="divide-y divide-slate-100">
              {data.audits.map((a) => (
                <li key={a.path}>
                  <button type="button" aria-pressed={activeSerp?.path === a.path} onClick={() => { setSerpPath(a.path); setSerpAudit(a); }}
                    className="flex w-full items-center justify-between gap-4 rounded-lg px-3 py-3 text-left hover:bg-surface aria-pressed:bg-surface">
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] text-slate-900">{a.path}</span>
                      <span className="block truncate text-[12px] text-slate-400">{a.title || "Judul kosong"}</span>
                    </span>
                    <span className="text-[12.5px]"><StatusText tone={a.issues.length ? "amber" : "green"}>{a.issues.length ? `${num(a.issues.length)} catatan` : `Skor ${a.score}`}</StatusText></span>
                  </button>
                </li>
              ))}
            </ul>

            <section className="px-1">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[13.5px] font-semibold text-slate-900">Tampilan di Google</h2>
                <Segmented label="Perangkat" value={serpDevice} onChange={setSerpDevice} options={[{ value: "desktop", label: "Komputer" }, { value: "mobile", label: "Ponsel" }]} />
              </div>
              <form onSubmit={(e) => { e.preventDefault(); void runUrlAudit(serpPath); }} className="mt-3 flex gap-2">
                <Input aria-label="Alamat halaman" value={serpPath} onChange={(e) => setSerpPath(e.target.value)} placeholder="/panduan/passing-grade-skd-cpns-2026" />
                <Button type="submit" disabled={auditingUrl}>{auditingUrl ? "Mengecek…" : "Cek"}</Button>
              </form>
              {activeSerp && (
                <>
                  <div className={`mt-4 rounded-xl border border-slate-200/70 p-4 sm:p-5 ${serpDevice === "mobile" ? "mx-auto max-w-[360px]" : ""}`}>
                    <p className="text-[12.5px] text-slate-900">Portal CPNS</p>
                    <p className="truncate text-[12px] text-slate-500">{data.siteUrl.replace(/^https?:\/\//, "")}{activeSerp.path === "/" ? "" : activeSerp.path.replaceAll("/", " › ")}</p>
                    <p className="mt-2 line-clamp-2 text-[17px] leading-snug text-[#1A0DAB]">{activeSerp.title || "(Judul belum diisi)"}</p>
                    <p className="mt-1 line-clamp-2 text-[13px] leading-5 text-slate-600">{activeSerp.description || "(Deskripsi belum diisi)"}</p>
                  </div>
                  <dl className="mt-3 divide-y divide-slate-100 text-[12.5px]">
                    {[
                      { label: "Status HTTP", val: String(activeSerp.status), ok: activeSerp.status === 200 },
                      { label: "Judul", val: `${activeSerp.titleLen} karakter`, ok: activeSerp.titleLen >= 25 && activeSerp.titleLen <= 68 },
                      { label: "Deskripsi", val: `${activeSerp.descLen} karakter`, ok: activeSerp.descLen >= 70 && activeSerp.descLen <= 165 },
                      { label: "Canonical", val: activeSerp.canonical ? "Ada" : "Kosong", ok: Boolean(activeSerp.canonical) },
                      { label: "JSON-LD", val: activeSerp.hasJsonLd ? "Aktif" : "Belum", ok: activeSerp.hasJsonLd },
                    ].map((chk) => (
                      <div key={chk.label} className="flex justify-between gap-4 py-2.5"><dt className="text-slate-500">{chk.label}</dt><dd><StatusText tone={chk.ok ? "green" : "amber"}>{chk.val}</StatusText></dd></div>
                    ))}
                  </dl>
                  {activeSerp.issues.length > 0 && (
                    <div className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-[12.5px] leading-5 text-amber-950">
                      <p className="font-medium">Yang perlu diperbaiki</p>
                      <ul className="mt-1 list-disc pl-4">{activeSerp.issues.map((iss) => <li key={iss}>{iss}</li>)}</ul>
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
        )}

        {section === "sitemap" && (
          <div className="space-y-8 px-5 pt-3 pb-6 sm:px-6">
            <section>
              <h2 className="text-[13.5px] font-semibold text-slate-900">Kabari mesin pencari</h2>
              <p className="mt-0.5 text-[12.5px] text-slate-500">Lewat IndexNow ke Bing, Yandex, dan ChatGPT Search setiap ada halaman baru.</p>
              <form onSubmit={(e) => { e.preventDefault(); if (indexNowPath.trim()) void triggerIndexNow(indexNowPath); }} className="mt-3 flex flex-wrap gap-2">
                <Input aria-label="Alamat yang dikirim" value={indexNowPath} onChange={(e) => setIndexNowPath(e.target.value)} placeholder="Satu alamat, mis. /panduan/passing-grade-skd-cpns-2026" className="min-w-56 flex-1" />
                <Button type="submit" disabled={pingingIndexNow || !indexNowPath.trim()}>Kirim alamat ini</Button>
                <Button variant="primary" disabled={pingingIndexNow} onClick={() => void triggerIndexNow()}>{pingingIndexNow ? "Mengirim…" : "Kirim halaman utama"}</Button>
              </form>
            </section>
            <section>
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
                <h2 className="text-[13.5px] font-semibold text-slate-900">Isi sitemap</h2>
                <p className="flex gap-4 text-[12.5px]">
                  <a href="/robots.txt" target="_blank" rel="noopener noreferrer" className="hover:underline"><StatusText tone={data.robotsOk ? "green" : "red"}>robots.txt</StatusText></a>
                  <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="hover:underline"><StatusText tone={data.sitemapOk ? "green" : "red"}>sitemap.xml</StatusText></a>
                </p>
              </div>
              <CountList className="mt-2" rows={data.sitemaps.map((s) => ({
                key: s.name, label: <a href={s.url} target="_blank" rel="noopener noreferrer" className="hover:text-maroon-700">{s.label}</a>, value: `${num(s.count)} alamat`,
              }))} />
            </section>
          </div>
        )}

        {section === "organic" && (
          <div className="grid gap-x-12 gap-y-8 px-5 pt-3 pb-7 sm:px-6 lg:grid-cols-2">
            <section>
              <h2 className="text-[13.5px] font-semibold text-slate-900">Halaman pertama yang dibuka</h2>
              <p className="mt-0.5 text-[12.5px] text-slate-500">Dari mesin pencari dan AI, {days} hari terakhir</p>
              {data.organic.topLandingPages.length === 0 ? <Empty title="Belum ada kunjungan organik" /> : (
                <CountList className="mt-2" rows={data.organic.topLandingPages.map((p) => ({
                  key: p.path, label: <a href={p.path} target="_blank" rel="noopener noreferrer" className="hover:text-maroon-700">{p.path}</a>,
                  note: `${num(p.views)} tayangan`, value: `${num(p.uniqueVisitors)} orang`,
                }))} />
              )}
            </section>
            <section>
              <h2 className="text-[13.5px] font-semibold text-slate-900">Sumber</h2>
              <p className="mt-0.5 text-[12.5px] text-slate-500">Orang per mesin pencari atau AI</p>
              {data.organic.sources.length === 0 ? <Empty title="Belum ada sumber organik" /> : (
                <CountList className="mt-2" rows={data.organic.sources.map((s) => ({
                  key: s.source, label: <>{s.source}{s.kind === "ai" && <span className="text-slate-400"> · AI</span>}</>,
                  note: `${num(s.uniqueVisitors)} orang`, value: `${Math.round((s.uniqueVisitors / totalOrganicSrc) * 100)}%`,
                }))} />
              )}
            </section>
          </div>
        )}

        {section === "gsc" && (!data.gsc.configured ? (
          <div className="px-5 pt-3 pb-7 sm:px-6">
            <h2 className="text-[13.5px] font-semibold text-slate-900">Hubungkan Google Search Console</h2>
            <p className="mt-0.5 text-[12.5px] text-slate-500">Setelah terhubung, kueri yang tinggal sedikit lagi naik peringkat tampil di sini.</p>
            <ol className="mt-3 list-decimal space-y-2.5 pl-4 text-[12.5px] leading-5 text-slate-600">
              <li>Aktifkan Google Search Console API di Google Cloud Console, lalu buat satu service account JSON.</li>
              <li>Di Search Console, buka Pengaturan, Pengguna, lalu tambahkan email service account dengan akses baca saja.</li>
              <li>Isi GSC_SERVICE_ACCOUNT_JSON dan GSC_SITE_URL di server, lalu mulai ulang aplikasi.</li>
            </ol>
          </div>
        ) : data.gsc.error ? (
          <p className="mx-5 mt-2 mb-6 rounded-xl bg-amber-50 px-4 py-3 text-[13px] text-amber-950 sm:mx-6">{data.gsc.error}</p>
        ) : (
          <div className="space-y-6 px-5 pt-3 pb-6 sm:px-6">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
              {[["Klik", num(data.gsc.clicks)], ["Impresi", num(data.gsc.impressions)], ["Rata-rata CTR", `${data.gsc.ctr}%`], ["Rata-rata posisi", String(data.gsc.position)]].map(([k, v]) => (
                <div key={k}><dt className="text-[12.5px] text-slate-500">{k}</dt><dd className="mt-1 text-[18px] font-semibold tracking-[-0.02em] text-slate-900 tabular-nums">{v}</dd></div>
              ))}
            </dl>
            <div>
              <Select aria-label="Jenis kueri" value={gscTab} onChange={(e) => setGscTab(e.target.value as typeof gscTab)} className="sm:w-64">
                <option value="topQueries">Kueri teratas ({num(data.gsc.topQueries.length)})</option>
                <option value="quickWins">Hampir naik peringkat ({num(data.gsc.quickWins.length)})</option>
                <option value="majorQueries">Tentang jurusan ({num(data.gsc.majorQueries.length)})</option>
              </Select>
              <p className="mt-2 text-[12px] leading-[18px] text-slate-400">
                {data.gsc.siteUrl}, {data.gsc.startDate} – {data.gsc.endDate} (waktu Pasifik). Total mencakup seluruh properti; daftar diambil dari hingga 500 kueri dan 1.000 pasangan kueri dan halaman teratas menurut klik.
                {gscTab === "quickWins" && " Minimal 20 impresi, posisi 1–15, dan CTR di bawah 3%."}
                {gscTab === "majorQueries" && " Tinjau kueri pendidikan dengan minimal 20 impresi sebelum membuat halaman jurusan."}
              </p>
              {data.gsc[gscTab].length === 0 ? <Empty title="Belum ada kueri yang sesuai" /> : (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[560px] text-[12.5px] text-slate-500 tabular-nums">
                    <thead className="bg-surface text-[12px]">
                      <tr>{["Kueri", "Klik", "Impresi", "CTR", "Posisi"].map((h, k) => <th key={h} className={`px-3 py-2.5 font-normal first:rounded-l-lg last:rounded-r-lg ${k ? "text-right" : "text-left"}`}>{h}</th>)}</tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.gsc[gscTab].map((q) => (
                        <tr key={JSON.stringify([q.query, q.path])}>
                          <td className="px-3 py-3 text-[13px] text-slate-900">{q.query}{q.path && <a className="block text-[12px] text-slate-400 hover:text-maroon-700" href={q.path}>{q.path}</a>}</td>
                          <td className="px-3 py-3 text-right font-medium text-slate-900">{num(q.clicks)}</td>
                          <td className="px-3 py-3 text-right">{num(q.impressions)}</td>
                          <td className="px-3 py-3 text-right">{q.ctr}%</td>
                          <td className={`px-3 py-3 text-right ${q.position <= 3 ? "text-emerald-700" : ""}`}>{q.position}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ))}
      </Panel>
    </div>
  );
}
