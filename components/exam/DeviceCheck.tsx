import { useCallback, useEffect, useRef, useState } from "react";
import { Check, TriangleAlert, X } from "lucide-react";
import { briefingHeading, briefingSection } from "@/components/exam/briefing";
import { CHECKS, type CheckResult } from "@/components/exam/device-check";

/** Tiap pengecekan tampil paling sebentar selama ini, supaya hasilnya sempat terbaca. */
const MIN_STEP_MS = 1200;

/** Memeriksa koneksi dan perangkat satu per satu, dan mengulang sendiri saat koneksi putus atau kembali. */
export function useDeviceCheck() {
  const [results, setResults] = useState<CheckResult[]>([]);
  const turn = useRef(0);
  const run = useCallback(async () => {
    const mine = ++turn.current;
    setResults([]);
    const done: CheckResult[] = [];
    for (const check of CHECKS) {
      const [result] = await Promise.all([check.run(), new Promise((r) => setTimeout(r, MIN_STEP_MS))]);
      if (turn.current !== mine) return;
      done.push(result);
      setResults([...done]);
    }
  }, []);
  const cancel = useCallback(() => { turn.current++; }, []);
  useEffect(() => {
    void run();
    const again = () => void run();
    window.addEventListener("online", again);
    window.addEventListener("offline", again);
    return () => {
      cancel();
      window.removeEventListener("online", again);
      window.removeEventListener("offline", again);
    };
  }, [run, cancel]);
  const checking = results.length < CHECKS.length;
  return { results, checking, blocked: !checking && results.some((r) => r.state === "fail"), run };
}

const MARK = {
  ok: { icon: Check, badge: "bg-emerald-600 text-white" },
  warn: { icon: TriangleAlert, badge: "bg-amber-300 text-amber-950" },
  fail: { icon: X, badge: "bg-red-600 text-white" },
};

/** Empat centang. Keterangan hanya muncul kalau ada yang perlu diperhatikan. */
export function DeviceCheck({ results, checking, run }: ReturnType<typeof useDeviceCheck>) {
  const issues = results.flatMap((r, i) => (r.state === "ok" ? [] : [`${CHECKS[i].label}: ${r.value.toLowerCase()}.`]));
  return (
    <section className={briefingSection}>
      <h2 className={briefingHeading}>Cek kesiapan</h2>
      <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
        {CHECKS.map(({ label }, i) => {
          const mark = results[i] && MARK[results[i].state];
          const active = i === results.length;
          return (
            <li key={label} className={`flex items-center gap-2.5 text-[13.5px] transition-colors duration-300 ${mark || active ? "text-ink" : "text-slate-400"}`}>
              <span className="grid size-5 shrink-0 place-items-center">
                {mark ? (
                  <span className={`grid size-5 place-items-center rounded-full motion-safe:animate-[exam-pop_.3s_ease-out] ${mark.badge}`}><mark.icon aria-hidden className="size-3" strokeWidth={3} /></span>
                ) : active ? (
                  <span className="size-4.5 rounded-full border-2 border-slate-200 border-t-maroon-600 motion-safe:animate-spin" />
                ) : (
                  <span className="size-1.5 rounded-full bg-slate-300" />
                )}
              </span>
              {label}
            </li>
          );
        })}
      </ul>
      <p role="status" className="sr-only">{checking ? "Memeriksa koneksi dan perangkat" : issues.length ? "" : "Semua siap"}</p>
      {!checking && issues.length > 0 && (
        <p role="alert" className="mt-5 text-[13px] leading-relaxed text-slate-600">
          {issues.join(" ")}{" "}
          <button type="button" onClick={() => void run()} className="min-h-8 font-semibold text-maroon-700 underline-offset-2 hover:underline">Cek ulang</button>
        </p>
      )}
    </section>
  );
}
