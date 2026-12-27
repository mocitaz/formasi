import { useState, type ReactNode } from "react";
import { Ellipsis } from "lucide-react";

const BASE = "inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[12.5px] font-semibold transition-colors disabled:opacity-60";
export const PRIMARY = `${BASE} bg-maroon-600 text-white hover:bg-maroon-700`;
export const SECONDARY = `${BASE} border border-slate-200 bg-white text-ink hover:bg-slate-50`;

export function FormasiActions({ children, more }: { children: ReactNode; more: ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto [&_button]:justify-center [&_a]:justify-center max-sm:[&_button]:min-h-11 max-sm:[&_a]:min-h-11 max-sm:[&_button]:px-2 max-sm:[&_a]:px-2 max-sm:[&_button]:text-xs max-sm:[&_a]:text-xs">
      <div className="flex flex-1 flex-wrap gap-2 sm:contents max-sm:[&>*]:flex-auto">{children}</div>
      <button type="button" aria-expanded={expanded} aria-label="Opsi lainnya" onClick={() => setExpanded(v => !v)}
        className="grid size-11 place-items-center rounded-full border border-slate-200 text-slate-600 sm:hidden">
        <Ellipsis size={20} />
      </button>
      <div className={`${expanded ? "flex" : "hidden"} w-full flex-wrap gap-2 border-t border-slate-100 pt-2 sm:contents max-sm:[&>*]:flex-auto`}>
        {more}
      </div>
    </div>
  );
}
