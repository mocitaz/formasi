import Link from "next/link";
import { useState } from "react";
import { ArrowRight, BookOpen, Check, ChevronRight, CreditCard } from "lucide-react";
import { TIMELINE_STAGES } from "@/data/timeline-cpns-2026";
import type { AttemptSummary } from "@/lib/tryout/attempt-summary";
import { fmtDateCompact } from "../format";

const card = "min-w-0 rounded-[20px] bg-white p-4 shadow-[0_3px_18px_#401a2008]";
const title = "text-[15px] font-semibold tracking-tight";
// Area sentuh 36px tanpa menambah tinggi baris judul
const more = "-my-1.5 -mr-2 inline-flex min-h-9 items-center px-2 text-xs font-medium text-slate-500 hover:text-maroon-600";
/** Tahapan yang perlu diingat peserta: daftar, hasil administrasi, SKD, hasil SKD, SKB. */
const KEY_STAGES = [2, 4, 11, 13, 18];
const SHORT: Record<number, string> = { 2: "Pendaftaran", 4: "Hasil administrasi", 11: "Ujian SKD", 13: "Hasil SKD", 18: "Ujian SKB" };
const TAB: Record<number, string> = { 2: "Daftar", 4: "Administrasi", 11: "SKD", 13: "Hasil SKD", 18: "SKB" };

const DAY_MS = 86_400_000;

/** Hitung mundur satu tahap, dengan tahapan lain sebagai pilihan di bawahnya. */
export function HomeSchedule({ now, className = "" }: { now: number | null; className?: string }) {
  const [picked, setPicked] = useState<number | null>(null);
  const today = now ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(now) : null;
  const stages = today ? TIMELINE_STAGES.filter(s => KEY_STAGES.includes(s.no) && s.endDate >= today).slice(0, 3) : [];
  if (!today || !stages.length) return null;
  const current = stages.find(s => s.no === picked) ?? stages[0];
  // Tahap yang sedang berjalan dihitung ke tenggatnya, yang akan datang ke tanggal mulainya
  const running = today >= current.startDate;
  const target = running ? current.endDate : current.startDate;
  const days = Math.round((Date.parse(target) - Date.parse(today)) / DAY_MS);
  return (
    <section className={`${card} flex flex-col justify-between gap-3 ${className}`}>
      <div className="flex items-center justify-between"><h2 className={title}>Jadwal terdekat</h2><Link href="/informasi" className={more}>Semua</Link></div>
      <div aria-live="polite" className="flex items-center gap-4">
        <p className="min-w-[2ch] text-center text-[44px] leading-none font-bold tracking-[-0.05em] text-maroon-700 tabular-nums">{days}</p>
        <div className="min-w-0 border-l border-line pl-4">
          <p className="text-[13px] leading-5 font-semibold">{days === 0 ? "Hari ini" : "Hari lagi"}</p>
          <p className="text-[13px] leading-5 text-slate-600">{SHORT[current.no]} {running ? "berakhir" : "dimulai"}</p>
          <p className="text-xs text-slate-500">{fmtDateCompact(target + "T12:00:00+07:00")}</p>
        </div>
      </div>
      <div className="relative grid" style={{ gridTemplateColumns: `repeat(${stages.length}, minmax(0, 1fr))` }}>
        <span aria-hidden className="absolute top-[7px] h-0.5 bg-slate-200" style={{ left: `${50 / stages.length}%`, right: `${50 / stages.length}%` }} />
        {stages.map(s => {
          const on = s.no === current.no;
          return (
            <button key={s.no} type="button" onClick={() => setPicked(s.no)} aria-pressed={on} className="group relative flex min-h-11 lg:min-h-9 min-w-0 flex-col items-center gap-1.5">
              <span className={`size-4 rounded-full border-[3px] motion-safe:transition-colors ${on ? "border-maroon-600 bg-white" : "border-white bg-slate-300 group-hover:bg-maroon-300"}`} />
              <span className={`max-w-full truncate px-1 text-[11px] leading-3 ${on ? "font-semibold text-maroon-700" : "text-slate-500"}`}>{TAB[s.no]}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function HomeRail({ attempts, titles }: { attempts: AttemptSummary[]; titles: Record<string, string> }) {
  return (
    <aside className="grid h-full min-w-0 grid-cols-1 items-start gap-5 md:grid-cols-2 sm:gap-6 min-[80rem]:flex min-[80rem]:flex-col min-[80rem]:items-stretch">
      <section className={`${card} min-[80rem]:flex-1`}>
        <div className="flex items-center justify-between"><h2 className={title}>Riwayat</h2>{attempts.length > 0 && <Link href="/dashboard?tab=riwayat" className={more}>Semua</Link>}</div>
        {!attempts.length && <p className="mt-3 text-sm leading-6 text-slate-600">Rapor muncul di sini setelah tryout pertama.</p>}
        <ul className="mt-2">
          {attempts.slice(0, 3).map(a => (
            <li key={a.id}>
              <Link href={"/dashboard/riwayat/" + a.id} className="group -mx-2 flex items-center gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-surface">
                <span className={`grid size-9 shrink-0 place-items-center rounded-full ${a.passedPg ? "bg-emerald-100 text-emerald-700" : "bg-maroon-50 text-maroon-700"}`}>
                  {a.passedPg ? <Check aria-label="Lolos" size={17} /> : <strong className="text-xs tabular-nums">{a.scoreTotal}</strong>}
                </span>
                <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-medium">{a.packageTitle || titles[a.packageSlug] || a.packageSlug}</span>
                  <span className="text-xs text-slate-500">{fmtDateCompact(a.submittedAt)} · {a.scoreTotal} poin</span></span>
                <ChevronRight aria-hidden size={15} className="shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <nav aria-label="Pintasan belajar" className="grid grid-cols-2 gap-3">
        {[
          { href: "/dashboard?tab=tryout&section=buku-salah", label: "Buku Salah", note: "Ulang soal keliru", Icon: BookOpen, tone: "bg-[#e2f5ef] text-[#17614f]" },
          { href: "/paket", label: "Paket belajar", note: "Buka premium", Icon: CreditCard, tone: "bg-[#fff1da] text-[#8a4a0f]" },
        ].map(({ href, label, note, Icon, tone }) => (
          <Link key={href} href={href} className={`group flex min-h-24 flex-col justify-between rounded-[20px] p-4 motion-safe:transition-transform hover:-translate-y-1 ${tone}`}>
            <Icon aria-hidden size={22} />
            <span><span className="block text-[13px] font-bold">{label}</span><span className="flex items-center gap-1 text-[11px]">{note}<ArrowRight aria-hidden size={11} className="transition-transform group-hover:translate-x-0.5" /></span></span>
          </Link>
        ))}
      </nav>
    </aside>
  );
}
