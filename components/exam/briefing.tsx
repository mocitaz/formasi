/**
 * Bagian halaman sebelum ujian yang dipakai bersama oleh pengunjung (TryoutLanding),
 * peserta (ExamLobby), dan halaman paket terkunci, supaya ketiganya satu kerangka.
 */
import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Clock, Keyboard } from "lucide-react";
import { PACKAGE_COLOR, artOf } from "@/components/dashboard/PackageCard";

export const briefingPanel = "rounded-[20px] bg-white p-4 shadow-[0_3px_18px_#401a2008] sm:p-5";

export function PackageHero({ slug, title, description, isSkb, access, questionCount, minutes, children }: {
  slug: string;
  title: string;
  description?: string;
  isSkb: boolean;
  /** "Gratis", "Premium", atau "Nasional". */
  access: string;
  questionCount: number;
  minutes: number;
  children?: ReactNode;
}) {
  const type = isSkb ? "SKB" : "SKD";
  return (
    <section className={`relative overflow-hidden rounded-[22px] bg-linear-to-br p-4 text-white sm:p-6 ${PACKAGE_COLOR[type]}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/tryout/art/${artOf({ slug, examType: type })}.svg`} alt="" className="pointer-events-none absolute top-2 right-2 size-20 sm:top-4 sm:right-4 sm:size-36" />
      <div className="relative">
        <p className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-full bg-white px-2.5 py-0.5 text-slate-900">CAT {type} 2026</span>
          <span className="rounded-full bg-black/25 px-2.5 py-0.5">{access}</span>
        </p>
        <h1 className="mt-3 max-w-[78%] text-[21px] leading-tight font-bold tracking-tight sm:text-[28px]">{title.replace(/\s*\(Gratis\)$/, "")}</h1>
        {description && <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-white/80">{description}</p>}
        <dl className="mt-4 grid max-w-md grid-cols-3 divide-x divide-white/20 rounded-2xl bg-white/10 py-2.5 text-center tabular-nums">
          {([["Soal", questionCount], ["Menit", minutes], ["Skor maks", questionCount * 5]] as const).map(([label, value]) => (
            <div key={label}>
              <dd className="text-xl leading-tight font-bold sm:text-2xl">{value}</dd>
              <dt className="text-[11px] text-white/70">{label}</dt>
            </div>
          ))}
        </dl>
        {children}
      </div>
    </section>
  );
}

type Question = { category: string; subTopic?: string };
const SUBTESTS = [
  { code: "TWK", name: "Wawasan Kebangsaan", rule: "Benar +5 · salah 0" },
  { code: "TIU", name: "Intelegensia Umum", rule: "Benar +5 · salah 0" },
  { code: "TKP", name: "Karakteristik Pribadi", rule: "Skala 1–5 · kosong 0" },
] as const;

function topicsOf(questions: Question[]) {
  const map = new Map<string, number>();
  for (const q of questions) {
    const key = q.subTopic || q.category || "Umum";
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}

/** "Verbal — Analogi" dikelompokkan di bawah "Verbal" supaya awalannya tidak diulang-ulang. */
function grouped(topics: [string, number][]) {
  const groups = new Map<string, [string, number][]>();
  for (const [topic, count] of topics) {
    const [head, ...rest] = topic.split(" — ");
    const key = rest.length ? head! : "";
    groups.set(key, [...(groups.get(key) ?? []), [rest.length ? rest.join(" — ") : topic, count]]);
  }
  return [...groups.entries()];
}

function TopicChips({ topics }: { topics: [string, number][] }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {topics.map(([topic, count]) => (
        <li key={topic} className="inline-flex items-center gap-1.5 rounded-full bg-white py-1 pr-1 pl-2.5 text-[11.5px] font-medium text-slate-700 ring-1 ring-slate-200/80">
          {topic}
          <span className="grid min-w-5 place-items-center rounded-full bg-maroon-50 px-1 text-[10.5px] font-bold text-maroon-700 tabular-nums">{count}</span>
        </li>
      ))}
    </ul>
  );
}

const SUBTEST_TILE = { TWK: "bg-maroon-800", TIU: "bg-maroon-700", TKP: "bg-maroon-600" };

/** Komposisi soal: satu baris per subtes untuk SKD, daftar topik untuk SKB. */
export function Composition({ questions, isSkb, passing, note, withTopics = false }: {
  questions: Question[];
  isSkb: boolean;
  /** Ambang batas per subtes; kosongkan untuk paket yang tidak punya ambang. */
  passing?: Partial<Record<"TWK" | "TIU" | "TKP", string>>;
  note?: ReactNode;
  withTopics?: boolean;
}) {
  const rows = SUBTESTS.map((st) => ({ ...st, items: questions.filter((q) => q.category === st.code) })).filter((st) => st.items.length);
  return (
    <section className={briefingPanel}>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold tracking-tight">{isSkb ? "Topik yang diujikan" : "Komposisi soal"}</h2>
        <span className="text-xs text-slate-500 tabular-nums">{questions.length} soal</span>
      </div>
      {isSkb ? (
        <div className="mt-3 rounded-2xl bg-slate-50 p-3">
          <TopicChips topics={topicsOf(questions)} />
        </div>
      ) : (
        <>
          {/* Porsi tiap subtes */}
          <div aria-hidden className="mt-3 flex h-2 gap-0.5 overflow-hidden rounded-full">
            {rows.map((st) => <span key={st.code} className={SUBTEST_TILE[st.code]} style={{ flexGrow: st.items.length }} />)}
          </div>
          <ul className="mt-3 space-y-2">
            {rows.map((st) => (
              <li key={st.code} className="rounded-2xl bg-slate-50 p-2.5">
                <div className="flex items-center gap-3">
                  <span className={`grid size-14 shrink-0 place-content-center rounded-xl text-center text-white ${SUBTEST_TILE[st.code]}`}>
                    <span className="text-xl leading-none font-bold tabular-nums">{st.items.length}</span>
                    <span className="mt-1 text-[10px] text-white/80">soal</span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[13.5px] leading-snug font-semibold"><span className="text-maroon-700">{st.code}</span> · {st.name}</h3>
                    <p className="mt-0.5 text-[11.5px] text-slate-500">{st.rule}</p>
                  </div>
                  {passing?.[st.code] && (
                    <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[11.5px] font-bold text-maroon-700 ring-1 ring-maroon-100 tabular-nums">{passing[st.code]}</span>
                  )}
                </div>
                {withTopics && (
                  <div className="mt-2.5 space-y-1.5 border-t border-slate-200/70 pt-2.5">
                    {grouped(topicsOf(st.items)).map(([group, topics]) => (
                      <div key={group} className="sm:flex sm:items-baseline sm:gap-2">
                        {group && <p className="mb-1 w-16 shrink-0 text-[11.5px] font-semibold text-slate-500 sm:mb-0">{group}</p>}
                        <TopicChips topics={topics} />
                      </div>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      {note && <p className="mt-3 text-xs text-slate-500">{note}</p>}
    </section>
  );
}

export function ExamRules() {
  const rules = [
    [Clock, "Timer berjalan otomatis dan mengumpulkan jawaban saat waktu habis."],
    [CheckCircle2, "Jawaban disimpan di perangkat dan disinkronkan ke server saat terhubung."],
    [AlertTriangle, "Pindah tab pada Simulasi Ketat dicatat sebagai peringatan."],
    [Keyboard, "Pintasan: A–E pilih jawaban, ←/→ pindah soal, R tandai ragu."],
  ] as const;
  return (
    <section className={briefingPanel}>
      <h2 className="text-base font-semibold tracking-tight">Tata tertib</h2>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {rules.map(([Icon, text]) => (
          <li key={text} className="flex items-start gap-2.5 rounded-2xl bg-slate-50 p-3 text-[12.5px] leading-relaxed text-slate-600">
            <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-maroon-600" />
            {text}
          </li>
        ))}
      </ul>
    </section>
  );
}
