import { Strikethrough } from "lucide-react";
import { QuestionContent } from "@/components/QuestionContent";
import type { StudyCheckPayload } from "@/components/exam/types";
import type { SafeQuestion } from "@/lib/tryout/taxonomy";

type OptionKey = SafeQuestion["options"][number]["key"];

/** Pilihan jawaban: daftar untuk opsi teks, kisi untuk opsi gambar. Klik kanan atau tombol coret mengeliminasi opsi. */
export function ExamOptions({ question, selected, crossed, study, textSize, onPick, onCross }: {
  question: SafeQuestion;
  selected: string | null;
  crossed: string[];
  study?: StudyCheckPayload;
  textSize: string;
  onPick: (key: OptionKey) => void;
  onCross: (key: OptionKey) => void;
}) {
  const image = question.options.some((o) => Boolean(o.imageUrl));
  return (
    // Opsi gambar dan opsi teks tidak berbagi elemen, supaya lebarnya tidak ikut beranimasi saat pindah soal
    <ul key={image ? "gambar" : "teks"} className={image ? "mt-7 grid grid-cols-2 gap-3 sm:grid-cols-5" : "mt-7 space-y-2.5"}>
      {question.options.map((opt) => {
        const picked = selected === opt.key;
        const isCrossed = crossed.includes(opt.key);
        const result = study?.options.find((o) => o.key === opt.key);
        const letter = (
          <span className={`grid size-7 shrink-0 place-items-center rounded-full text-[12.5px] font-semibold transition-colors ${picked ? "bg-maroon-600 text-white" : "border border-slate-300 text-slate-600 group-hover:border-slate-400"}`}>
            {opt.key}
          </span>
        );
        return (
          <li key={opt.key}
            className={`group relative rounded-xl border transition-colors ${picked ? "border-maroon-600 bg-maroon-50/50 ring-1 ring-maroon-600" : "border-slate-200 bg-white hover:border-slate-400"}`}>
            <button type="button" aria-pressed={picked} onClick={() => onPick(opt.key)}
              onContextMenu={(e) => { e.preventDefault(); onCross(opt.key); }}
              className={`w-full rounded-xl text-left ${image ? "flex h-full flex-col p-3" : `flex items-start gap-3.5 py-3 pr-13 pl-3.5 ${textSize}`}`}>
              {letter}
              <div className={`min-w-0 ${image ? "mt-1 w-full flex-1" : "flex-1 self-center"} ${isCrossed ? (image ? "opacity-25 grayscale" : "line-through opacity-40") : ""}`}>
                <QuestionContent locked text={opt.text} imageUrl={opt.imageUrl} compact />
                {result && (
                  <span className={`mt-1.5 block text-[12px] font-medium ${result.score === 5 ? "text-emerald-700" : "text-slate-500"}`}>
                    Poin {result.score}{!image && result.rationale ? `. ${result.rationale}` : ""}
                  </span>
                )}
              </div>
            </button>
            {/* Di desktop tombol coret muncul saat opsi disorot, supaya daftar jawaban tetap bersih */}
            <button type="button" onClick={() => onCross(opt.key)} aria-pressed={isCrossed}
              title={isCrossed ? "Batalkan coretan" : "Coret pilihan ini"} aria-label={`Coret opsi ${opt.key}`}
              className={`absolute right-2 grid size-9 place-items-center rounded-full transition-opacity ${image ? "top-2" : "top-1/2 -translate-y-1/2"} ${
                isCrossed ? "text-maroon-700" : "text-slate-300 hover:bg-slate-100 hover:text-slate-700 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100"
              }`}>
              <Strikethrough aria-hidden className="size-4" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
