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
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-0.5">
        <div>
          <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-ink">Pilih Sesi Mini-Drill</h2>
          <p className="mt-0.5 text-[12.5px] text-muted">Pembahasan langsung muncul setelah menjawab tiap soal.</p>
        </div>
        <span className="text-[12.5px] text-muted tabular-nums">{totalCount} soal latihan</span>
      </div>
      {loadError && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-[#B91C1C]">
          {loadError}
        </p>
      )}

      {/* 3 Kartu Mini-Drill (Palet tonal selaras /tryout & /materi) */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {(
          [
            {
              code: "TWK" as const,
              title: "Mini-Drill TWK",
              focus: "Nasionalisme, Integritas, Bela Negara, Pilar Negara & EYD V.",
              icon: Landmark,
              iconClass: "bg-[#F5F5F7] text-ink",
            },
            {
              code: "TIU" as const,
              title: "Mini-Drill TIU",
              focus: "Silogisme, Deret, Perbandingan Kuantitatif (KaTeX) & Figural.",
              icon: Brain,
              iconClass: "bg-[#F5F5F7] text-[#475569]",
            },
            {
              code: "TKP" as const,
              title: "Mini-Drill TKP",
              focus: "Pelayanan Publik, Jejaring, TIK, Profesionalisme & Anti-Radikalisme.",
              icon: HeartHandshake,
              iconClass: "bg-red-50 text-[#DC2626]",
            },
          ] as const
        ).map((d) => {
          const Icon = d.icon;
          return (
            <div
              key={d.code}
              className="flex flex-col justify-between rounded-[24px] border border-[#EDEDF0] bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D8D8DF]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className={`inline-flex size-9 items-center justify-center rounded-xl ${d.iconClass}`}>
                      <Icon aria-hidden className="size-4" />
                    </span>
                    <span className="text-[14px] font-bold tracking-tight text-ink">{d.code}</span>
                  </div>
                  <span className="rounded-lg bg-[#F5F5F7] px-2.5 py-0.5 text-[11.5px] font-semibold text-muted tabular-nums">
                    {counts[d.code]} soal
                  </span>
                </div>
                <h3 className="mt-3.5 text-[16px] font-semibold tracking-[-0.02em] text-ink">{d.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{d.focus}</p>
              </div>
              <button
                type="button"
                disabled={loading || counts[d.code] === 0}
                onClick={() => void startDrill(d.title, { kategori: d.code })}
                className="mt-5 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-ink text-[12.5px] font-semibold text-white transition-colors hover:bg-ink/85 disabled:opacity-40"
              >
                <Play aria-hidden className="size-3.5 fill-current" /> Mulai Drill {d.code}
              </button>
            </div>
          );
        })}
      </div>

      {/* Strip Latihan Cepat Campuran (Clean neutral tray, tanpa banner pink) */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-[#EDEDF0] bg-[#FAFAFB] px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-[#DC2626]">
            <Flame aria-hidden className="size-4" />
          </span>
          <div>
            <p className="text-[14px] font-semibold text-ink">Latihan Campuran Harian (Daily Streak)</p>
            <p className="text-[12.5px] text-muted">10 soal acak TWK, TIU &amp; TKP dengan pembahasan instan.</p>
          </div>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => void startDrill("Latihan Campuran Harian", {})}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#B91C1C] disabled:opacity-60"
        >
          <Play aria-hidden className="size-3.5 fill-current" /> {loading ? "Memuat…" : "Mulai 10 Soal"}
        </button>
      </div>

      {/* Active Drill Modal / Card */}
      {activePool && (
        <div className="rounded-[28px] border-2 border-ink/15 bg-white p-6 shadow-md">
          <div className="flex items-center justify-between border-b border-[#F0F0F3] pb-3.5">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#DC2626]">Sesi Latihan Aktif</span>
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
                Skor kamu: <strong className="text-[#DC2626] tabular-nums">{score}</strong> / {activePool.length * 5} poin · Streak harian otomatis bertambah!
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

              <ul className="mt-4 space-y-2">
                {current.options.map((opt) => {
                  const isPicked = picked === opt.key;
                  const showResult = Boolean(picked);
                  const isBest = opt.score === 5;
                  return (
                    <li key={opt.key}>
                      <button
                        type="button"
                        disabled={showResult}
                        onClick={() => onPick(opt.key)}
                        className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3 text-left text-[13.5px] transition-all ${
                          showResult && isBest
                            ? "border-emerald-400 bg-emerald-50/70"
                            : showResult && isPicked && !isBest
                              ? "border-red-300 bg-red-50/60"
                              : "border-[#EDEDF0] bg-[#FAFAFB] hover:border-ink/30 hover:bg-white"
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-white text-[12px] font-bold text-ink ring-1 ring-line">
                            {opt.key}
                          </span>
                          <div>
                            <QuestionContent text={opt.text} />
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
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink px-5 text-[13px] font-semibold text-white hover:bg-ink/85"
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
