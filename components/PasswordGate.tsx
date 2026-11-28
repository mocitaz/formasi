"use client";

import { useEffect, useRef, useState } from "react";

const ANSWER = "INA"; // Huruf pertama "C" sudah terisi -> "CINA"

export function PasswordGate() {
  const [unlocked, setUnlocked] = useState(false);
  const [chars, setChars] = useState<[string, string, string]>(["", "", ""]);
  const [error, setError] = useState(false);
  const refs = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)];

  useEffect(() => {
    if (unlocked) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    refs[0].current?.focus();
    return () => {
      document.body.style.overflow = prev;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unlocked]);

  const check = (next: [string, string, string]) => {
    const joined = next.join("").toUpperCase();
    if (joined.length < 3) return;
    if (joined === ANSWER) {
      setError(false);
      setUnlocked(true);
    } else {
      setError(true);
      setTimeout(() => {
        setChars(["", "", ""]);
        refs[0].current?.focus();
      }, 450);
    }
  };

  const onChange = (idx: number, raw: string) => {
    const clean = raw.replace(/[^a-zA-Z]/g, "").toUpperCase();
    if (!clean) {
      const next: [string, string, string] = [...chars];
      next[idx] = "";
      setChars(next);
      setError(false);
      return;
    }
    // Dukung paste "CINA" atau "INA"
    if (clean.length > 1) {
      const trimmed = clean.startsWith("C") && clean.length >= 4 ? clean.slice(1, 4) : clean.slice(0, 3);
      const next: [string, string, string] = [trimmed[0] ?? "", trimmed[1] ?? "", trimmed[2] ?? ""];
      setChars(next);
      setError(false);
      check(next);
      return;
    }
    const next: [string, string, string] = [...chars];
    next[idx] = clean[0];
    setChars(next);
    setError(false);
    if (idx < 2) refs[idx + 1].current?.focus();
    else check(next);
  };

  const onKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !chars[idx] && idx > 0) {
      refs[idx - 1].current?.focus();
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    check(chars);
  };

  if (unlocked) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gate-question"
    >
      <form
        onSubmit={onSubmit}
        className="w-full max-w-sm overflow-hidden rounded-2xl border border-white/15 bg-white shadow-2xl"
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-900">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/gate/fakhri.jpg" alt="Fakhri" className="h-full w-full object-cover object-[50%_58%]" />
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 to-transparent" />
          <span className="absolute bottom-3 left-4 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
            Verifikasi dulu bro
          </span>
        </div>

        <div className="p-6 text-center">
          <h2 id="gate-question" className="text-lg font-semibold tracking-[-0.015em] text-ink">
            Apa nama kecil Fakhri?
          </h2>
          <p className="mt-1 text-xs text-muted">Isi 3 huruf sisanya untuk masuk ke situs.</p>

          <div className="mt-5 flex items-center justify-center gap-2.5">
            <div
              aria-label="Huruf pertama: C"
              className="num flex size-12 items-center justify-center rounded-xl border-2 border-ink bg-surface text-xl font-bold text-ink select-none"
            >
              C
            </div>
            {[0, 1, 2].map((i) => (
              <input
                key={i}
                ref={refs[i]}
                type="text"
                inputMode="text"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={4}
                value={chars[i]}
                placeholder="·"
                aria-label={`Huruf ke-${i + 2}`}
                onChange={(e) => onChange(i, e.target.value)}
                onKeyDown={(e) => onKeyDown(i, e)}
                className={`num size-12 rounded-xl border-2 text-center text-xl font-bold uppercase transition-colors focus:outline-none ${
                  error
                    ? "border-[#DC2626] bg-red-50 text-[#DC2626]"
                    : "border-line bg-white text-ink focus:border-[#B91C1C]"
                }`}
              />
            ))}
          </div>

          {error && <p className="mt-3 text-xs font-medium text-[#DC2626]">Salah! Coba tebak lagi.</p>}

          <button
            type="submit"
            className="mt-5 h-10 w-full rounded-xl bg-ink text-sm font-medium text-white transition-colors hover:bg-[#B91C1C]"
          >
            Masuk
          </button>
        </div>
      </form>
    </div>
  );
}
