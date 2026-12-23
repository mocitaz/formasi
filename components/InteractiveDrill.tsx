"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Brain, CheckCircle2, Flame, HeartHandshake, Landmark, Play, RotateCcw, X } from "lucide-react";
import { QuestionContent } from "./QuestionContent";
import type { BankQuestion, QuestionCategory } from "@/lib/tryout/taxonomy";

const STREAK_KEY_PREFIX = "formasi_daily_streak_v1";

export type DailyStreakData = {
  lastDate: string; // YYYY-MM-DD
  streakDays: number;
  todayAnswered: number;
  dailyGoal: number;
};

function wibDateKey(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(date);
}

export function recordDailyPractice(count = 1, storageScope = "guest"): DailyStreakData {
  const key = `${STREAK_KEY_PREFIX}:${storageScope}`;
  const today = wibDateKey(new Date());
  const yesterday = wibDateKey(new Date(Date.now() - 86400_000));
  let data: DailyStreakData = { lastDate: today, streakDays: 1, todayAnswered: 0, dailyGoal: 10 };
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const prev = JSON.parse(raw) as DailyStreakData;
      if (prev.lastDate === today) {
        data = { ...prev, todayAnswered: prev.todayAnswered + count };
      } else if (prev.lastDate === yesterday) {
        data = { ...prev, lastDate: today, streakDays: prev.streakDays + 1, todayAnswered: count };
      } else {
        data = { lastDate: today, streakDays: 1, todayAnswered: count, dailyGoal: prev.dailyGoal || 10 };
      }
    } else {
      data.todayAnswered = count;
    }
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    /* abaikan */
  }
  return data;
}

type DrillCategory = Extract<QuestionCategory, "TWK" | "TIU" | "TKP">;
type DrillFilter = { kategori?: DrillCategory; subTopic?: string };

export function InteractiveDrill({
  counts,
  storageScope = "guest",
}: {
  counts: Record<DrillCategory, number>;
  storageScope?: string;
}) {
  const sp = useSearchParams();
  const initialSubTopic = sp.get("subTopic") ?? sp.get("topik");

  const [activePool, setActivePool] = useState<BankQuestion[] | null>(null);
  const [drillTitle, setDrillTitle] = useState("");
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const totalCount = counts.TWK + counts.TIU + counts.TKP;

  const beginPool = (title: string, pool: BankQuestion[]) => {
    setDrillTitle(title);
    setActivePool(pool);
    setIdx(0);
    setPicked(null);
    setScore(0);
    setDone(false);
  };

  /** Ambil 10 soal acak dari server; bank soal lengkap tidak pernah dikirim ke browser. */
  const startDrill = useCallback(async (title: string, filter: DrillFilter) => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`/api/latihan?${new URLSearchParams(filter)}`, { cache: "no-store" });
      const data = (await res.json().catch(() => ({}))) as { questions?: BankQuestion[]; error?: string };
      if (!res.ok) setLoadError(data.error ?? "Gagal memuat soal. Coba lagi.");
      else if (!data.questions?.length) setLoadError("Belum ada soal latihan untuk topik ini. Pilih sesi lain di bawah.");
      else beginPool(title, data.questions);
    } catch {
      setLoadError("Koneksi terputus. Periksa internet lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialSubTopic) void startDrill(`Weakness Drill: ${initialSubTopic}`, { subTopic: initialSubTopic });
  }, [initialSubTopic, startDrill]);

  const current = activePool?.[idx];

  const onPick = (optKey: string) => {
    if (picked || !current) return;
    setPicked(optKey);
    const opt = current.options.find((o) => o.key === optKey);
    setScore((s) => s + (opt?.score ?? 0));
    recordDailyPractice(1, storageScope);
  };

  const onNext = () => {
    if (!activePool) return;
    if (idx + 1 >= activePool.length) setDone(true);
    else {
      setIdx((i) => i + 1);
      setPicked(null);
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-[22px] font-semibold tracking-[-0.025em] text-ink sm:text-[26px]">
            Pilih Sesi Mini-Drill
          </h2>
          <p className="mt-0.5 text-[13px] text-muted">
            Pembahasan langsung muncul begitu kamu memilih jawaban.
          </p>
        </div>
        <span className="font-mono text-[12px] font-medium text-muted tabular-nums">
          {totalCount} soal latihan
        </span>
      </div>
      {loadError && (
        <p role="alert" className="rounded-xl border border-maroon-200 bg-maroon-50 px-4 py-2.5 text-[13px] text-maroon-700">
          {loadError}
        </p>
      )}

      {/* 3 Kartu Mini-Drill (Selaras desain Tryout) */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {(
          [
            {
              code: "TWK" as const,
              title: "Mini-Drill TWK",
              focus: "Nasionalisme, Integritas, Bela Negara, Pilar Negara & EYD V.",
              icon: Landmark,
              codeClass: "text-ink/70",
            },
            {
              code: "TIU" as const,
              title: "Mini-Drill TIU",
              focus: "Silogisme, Deret, Perbandingan Kuantitatif & Figural.",
              icon: Brain,
              codeClass: "text-ink/70",
            },
            {
              code: "TKP" as const,
              title: "Mini-Drill TKP",
              focus: "Pelayanan Publik, Jejaring, TIK, Profesionalisme & Anti-Radikalisme.",
              icon: HeartHandshake,
              codeClass: "text-maroon-600",
            },
          ] as const
        ).map((d) => {
          const Icon = d.icon;
          return (
            <div
              key={d.code}
              className="group flex flex-col justify-between rounded-[24px] border border-slate-200/85 bg-white p-6 shadow-[0_2px_8px_-4px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_20px_44px_-28px_rgba(15,23,42,0.16)]"
              style={{
                background:
                  "radial-gradient(95% 75% at 100% 100%, rgba(241, 245, 249, 0.85) 0%, rgba(248, 250, 252, 0.4) 45%, #ffffff 78%)",
              }}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex size-10 items-center justify-center rounded-full border border-slate-200/80 bg-white text-ink shadow-2xs">
                    <Icon aria-hidden className="size-4" />
                  </span>
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-muted tabular-nums">
                    {counts[d.code]} soal
                  </span>
                </div>
                <p className={`mt-5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] ${d.codeClass}`}>
                  {d.code}
                </p>
                <h3 className="mt-1 text-[17.5px] font-semibold tracking-[-0.02em] text-ink transition-colors group-hover:text-maroon-600">
                  {d.title}
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{d.focus}</p>
              </div>
              <button
                type="button"
                disabled={loading || counts[d.code] === 0}
                onClick={() => void startDrill(d.title, { kategori: d.code })}
                className={`mt-6 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold text-white transition-colors disabled:opacity-40 ${
                  d.code === "TKP"
                    ? "bg-maroon-600 hover:bg-maroon-700"
                    : "bg-slate-900 hover:bg-slate-800"
                }`}
              >
                <Play aria-hidden className="size-3.5 fill-current" /> Mulai Drill {d.code}
              </button>
            </div>
          );
        })}
      </div>

      {/* Strip Latihan Cepat Campuran */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-slate-200/85 bg-slate-50 px-6 py-4">
        <div className="flex items-center gap-3.5">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-maroon-100 bg-white text-maroon-600 shadow-2xs">
            <Flame aria-hidden className="size-4" />
          </span>
          <div>
            <p className="text-[14.5px] font-semibold text-ink">Latihan Campuran Harian (Daily Streak)</p>
            <p className="text-[12.5px] text-muted">10 soal acak TWK, TIU &amp; TKP dengan pembahasan instan.</p>
          </div>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => void startDrill("Latihan Campuran Harian", {})}
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-maroon-600 px-5 text-[13px] font-semibold text-white transition-colors hover:bg-maroon-700 disabled:opacity-60"
        >
          <Play aria-hidden className="size-3.5 fill-current" /> {loading ? "Memuat…" : "Mulai 10 Soal"}
        </button>
      </div>

      {/* Active Drill Modal / Card */}
      {activePool && (
        <div className="rounded-[28px] border-2 border-ink/15 bg-white p-6 shadow-md">
          <div className="flex items-center justify-between border-b border-[#F0F0F3] pb-3.5">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-maroon-600">Sesi Latihan Aktif</span>
              <h3 className="text-[17px] font-semibold text-ink">{drillTitle}</h3>
            </div>
            <button
              type="button"
              onClick={() => setActivePool(null)}
              className="inline-flex size-8 items-center justify-center rounded-full bg-[#F5F5F7] text-ink"
              aria-label="Tutup sesi drill"
            >
              <X className="size-4" />
            </button>
          </div>

          {done ? (
            <div className="py-8 text-center">
              <CheckCircle2 aria-hidden className="mx-auto size-12 text-emerald-600" />
              <h4 className="mt-3 text-[20px] font-semibold text-ink">Drill Selesai!</h4>
              <p className="mt-1 text-[14px] text-muted">
                Skor kamu: <strong className="text-maroon-600 tabular-nums">{score}</strong> / {activePool.length * 5} poin · Streak harian otomatis bertambah!
              </p>
              <div className="mt-5 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => beginPool(drillTitle, activePool)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink px-5 text-[13px] font-semibold text-white"
                >
                  <RotateCcw className="size-3.5" /> Ulangi Drill
                </button>
                <button
                  type="button"
                  onClick={() => setActivePool(null)}
                  className="h-10 rounded-xl bg-[#F5F5F7] px-5 text-[13px] font-semibold text-ink"
                >
                  Selesai
                </button>
              </div>
            </div>
          ) : current ? (
            <div className="mt-4">
              <div className="flex items-center gap-2 text-[12px] font-semibold text-muted">
                <span>Soal {idx + 1} / {activePool.length}</span>
                <span>·</span>
                <span className="text-ink">{current.subTopic}</span>
              </div>
              <div className="mt-3 text-[15px] text-ink">
                <QuestionContent text={current.stem} imageUrl={current.imageUrl} />
              </div>

              <ul
                className={
                  current.options.some((o) => Boolean(o.imageUrl))
                    ? "mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5"
                    : "mt-4 space-y-2"
                }
              >
                {current.options.map((opt) => {
                  const isPicked = picked === opt.key;
                  const showResult = Boolean(picked);
                  const isBest = opt.score === 5;
                  const isImgGrid = current.options.some((o) => Boolean(o.imageUrl));
                  return (
                    <li key={opt.key}>
                      <button
                        type="button"
                        disabled={showResult}
                        onClick={() => onPick(opt.key)}
                        className={`flex h-full w-full rounded-xl border p-3 text-left text-[13.5px] transition-all ${
                          isImgGrid ? "flex-col items-stretch gap-2" : "items-start justify-between gap-3"
                        } ${
                          showResult && isBest
                            ? "border-emerald-400 bg-emerald-50/70"
                            : showResult && isPicked && !isBest
                              ? "border-maroon-300 bg-maroon-50/60"
                              : "border-[#EDEDF0] bg-[#FAFAFB] hover:border-ink/30 hover:bg-white"
                        }`}
                      >
                        {isImgGrid ? (
                          <>
                            <div className="flex items-center justify-between gap-1">
                              <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-white text-[12px] font-bold text-ink ring-1 ring-line">
                                {opt.key}
                              </span>
                              {showResult && (
                                <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-bold tabular-nums ring-1 ring-line">
                                  {isBest ? "Benar" : `Poin ${opt.score}`}
                                </span>
                              )}
                            </div>
                            <QuestionContent text={opt.text} imageUrl={opt.imageUrl} compact className="w-full" />
                          </>
                        ) : (
                          <>
                            <div className="flex items-start gap-2.5">
                              <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-white text-[12px] font-bold text-ink ring-1 ring-line">
                                {opt.key}
                              </span>
                              <div>
                                <QuestionContent text={opt.text} imageUrl={opt.imageUrl} compact />
                                {showResult && opt.rationale && (
                                  <p className="mt-1 text-[12px] text-muted">{opt.rationale}</p>
                                )}
                              </div>
                            </div>
                            {showResult && (
                              <span className="shrink-0 rounded bg-white px-2 py-0.5 text-[11px] font-bold tabular-nums ring-1 ring-line">
                                Poin {opt.score}
                              </span>
                            )}
                          </>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>

              {picked && (
                <div className="mt-4 space-y-3">
                  <div className="rounded-2xl bg-[#F5F5F7] p-4 text-[13px]">
                    <p className="font-semibold text-ink">Pembahasan</p>
                    <QuestionContent text={current.explanation} className="mt-1 text-ink/90" />
                    {current.quickTip && (
                      <div className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-[12.5px] text-amber-950">
                        <strong>Trik Cepat:</strong> <QuestionContent text={current.quickTip} className="inline" />
                      </div>
                    )}
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={onNext}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-maroon-600 px-5 text-[13px] font-semibold text-white hover:bg-maroon-700"
                    >
                      {idx + 1 >= activePool.length ? "Lihat Hasil Drill" : "Soal Berikutnya"}
                      <ArrowRight className="size-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
