/**
 * Bagian halaman sebelum ujian yang dipakai bersama oleh pengunjung (TryoutLanding),
 * peserta (ExamLobby), dan halaman paket terkunci, supaya ketiganya satu kerangka.
 */
import type { ReactNode } from "react";
import { artOf } from "@/components/dashboard/PackageCard";

/** Satu-satunya kotak di halaman: panel tindakan di kanan. */
export const briefingPanel = "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6";
/** Bagian isi di kiri, dipisah garis tipis saja. */
export const briefingSection = "border-t border-slate-200 pt-6";
export const briefingHeading = "text-[14px] font-semibold tracking-tight";

const ART_TILE = { SKD: "bg-[#2f4f8f]", SKB: "bg-[#1f7a6b]" };

export function PackageIcon({ slug, isSkb }: { slug: string; isSkb: boolean }) {
  const type = isSkb ? "SKB" : "SKD";
  return (
    <span className={`grid size-14 shrink-0 place-items-center rounded-2xl ${ART_TILE[type]}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/tryout/art/${artOf({ slug, examType: type })}.svg`} alt="" className="size-11" />
    </span>
  );
}

export function PackageHero({ slug, title, description, isSkb, access, questionCount, minutes }: {
  slug: string;
  title: string;
  description?: string;
  isSkb: boolean;
  /** "Gratis", "Premium", atau "Nasional". */
  access: string;
  questionCount: number;
  minutes: number;
}) {
  return (
    <header>
      <div className="flex items-center gap-4">
        <PackageIcon slug={slug} isSkb={isSkb} />
        <div className="min-w-0">
          <h1 className="text-[19px] leading-snug font-semibold tracking-tight sm:text-[22px]">{title.replace(/\s*\(Gratis\)$/, "")}</h1>
          <p className="mt-1 text-[13px] text-slate-500 tabular-nums">{access} · {questionCount} soal · {minutes} menit</p>
        </div>
      </div>
      {description && <p className="mt-5 max-w-[60ch] text-[13.5px] leading-relaxed text-slate-600">{description}</p>}
    </header>
  );
}

type Question = { category: string; subTopic?: string };
const SUBTESTS = [
  { code: "TWK", name: "Wawasan Kebangsaan" },
  { code: "TIU", name: "Intelegensia Umum" },
  { code: "TKP", name: "Karakteristik Pribadi" },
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

const th = "pb-2 text-[12px] font-normal text-slate-500";
const td = "py-3 text-right align-middle text-[13.5px]";

/** Komposisi soal: tabel per subtes untuk SKD, daftar topik untuk SKB. */
export function Composition({ questions, isSkb, passing, note, withTopics = false }: {
  questions: Question[];
  isSkb: boolean;
  /** Ambang batas per subtes ("PG 65" atau "Bebas PG"); kosongkan untuk paket yang tidak punya ambang. */
  passing?: Partial<Record<"TWK" | "TIU" | "TKP", string>>;
  note?: ReactNode;
  withTopics?: boolean;
}) {
  if (isSkb) {
    const topics = topicsOf(questions);
    // Paket SKB dengan satu topik: isinya sama dengan judul paket
    if (topics.length < 2) return null;
    return (
      <section className={briefingSection}>
        <h2 className={briefingHeading}>Topik yang diujikan</h2>
        <ul className="mt-3 gap-x-10 sm:columns-2">
          {topics.map(([topic, count]) => (
            <li key={topic} className="flex break-inside-avoid items-baseline justify-between gap-4 py-1.5 text-[13.5px] text-slate-700">
              {topic}
              <span className="shrink-0 text-slate-500 tabular-nums">{count}</span>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  const rows = SUBTESTS.map((st) => ({ ...st, items: questions.filter((q) => q.category === st.code) })).filter((st) => st.items.length);
  return (
    <>
      <section className={briefingSection}>
        <h2 className={briefingHeading}>Komposisi soal</h2>
        <table className="mt-4 w-full tabular-nums">
          <thead>
            <tr>
              <th scope="col" className={`${th} text-left`}>Subtes</th>
              <th scope="col" className={`${th} w-14 text-right sm:w-24`}>Soal</th>
              <th scope="col" className={`${th} w-18 text-right sm:w-28`}>Skor maks</th>
              {passing && <th scope="col" className={`${th} w-20 text-right sm:w-32`}>Ambang<span className="max-sm:hidden"> batas</span></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 border-y border-slate-100">
            {rows.map((st) => (
              <tr key={st.code}>
                <th scope="row" className="py-3 text-left font-normal">
                  <span className="block text-[13.5px] leading-snug font-semibold">{st.code}</span>
                  <span className="block text-[12.5px] leading-snug text-slate-500">{st.name}</span>
                </th>
                <td className={td}>{st.items.length}</td>
                <td className={td}>{st.items.length * 5}</td>
                {passing && <td className={`${td} font-semibold text-maroon-700`}>{passing[st.code]?.replace(/^PG /, "").replace("Bebas PG", "Bebas")}</td>}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="pt-3 text-left text-[13.5px] font-semibold">Total</th>
              <td className="pt-3 text-right text-[13.5px] font-semibold">{questions.length}</td>
              <td className="pt-3 text-right text-[13.5px] font-semibold">{questions.length * 5}</td>
              {passing && <td />}
            </tr>
          </tfoot>
        </table>
        {note && <p className="mt-4 text-[12.5px] leading-relaxed text-slate-500">{note}</p>}
      </section>

      {withTopics && (
        <section className={briefingSection}>
          <h2 className={briefingHeading}>Materi</h2>
          <dl className="mt-3 space-y-3 text-[13.5px] leading-relaxed">
            {rows.map((st) => (
              <div key={st.code} className="flex gap-4">
                <dt className="w-10 shrink-0 font-semibold">{st.code}</dt>
                <dd className="min-w-0 text-slate-600">
                  {grouped(topicsOf(st.items)).map(([group, topics]) => (
                    <span key={group} className="block">{group && `${group}: `}{topics.map(([topic]) => topic).join(", ")}</span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </>
  );
}

export function ExamRules({ isSkb }: { isSkb: boolean }) {
  return (
    <section className={briefingSection}>
      <h2 className={briefingHeading}>Tata tertib</h2>
      <ul className="mt-3 list-disc space-y-2 pl-4 text-[13.5px] leading-relaxed text-slate-600 marker:text-slate-300">
        <li>{isSkb ? "Jawaban benar bernilai 5, salah atau kosong 0." : "TWK dan TIU: benar 5, salah 0. TKP: 1 sampai 5."}</li>
        <li>Jawaban tersimpan otomatis dan terkumpul saat waktu habis.</li>
        <li>Di Simulasi Ketat, pindah tab atau aplikasi, menyalin, dan tangkapan layar dicatat sebagai pelanggaran.</li>
        <li className="max-lg:hidden">Pintasan: A–E pilih jawaban, ←/→ pindah soal, R tandai ragu.</li>
      </ul>
    </section>
  );
}
